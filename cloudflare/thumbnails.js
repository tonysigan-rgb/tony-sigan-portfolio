// Thumbnail generation is restricted to authenticated Studio automation.
// Public readers can only fetch final JPEGs of released episodes.
import { seriesList, seriesKey, episodeNumber, episodeStorageKey, episodePrefix, purchaseCatalog } from "./studio-cms.js";
import { streamObject, releaseAt } from "./payments.js";
const NO_STORE={"Cache-Control":"private, no-store","X-Content-Type-Options":"nosniff"};
const empty=status=>new Response(null,{status,headers:NO_STORE});
export const thumbKey=(key,n)=>"thumbnail/"+key+"/ep"+String(n).padStart(2,"0")+".jpg";
export const customThumbKey=(key,n)=>"thumbnail/custom/"+key+"/ep"+String(n).padStart(2,"0")+".jpg";
const version=(kind,o)=>kind+":"+o.etag+":"+o.size;
export async function thumbnailState(env,key,n){
 const [custom,auto]=await Promise.all([env.PAID_VIDEOS.head(customThumbKey(key,n)),env.PAID_VIDEOS.head(thumbKey(key,n))]);
 return custom?"custom":auto?"automatic":"pending";
}
const isJpeg=(bytes)=>bytes.length>=4&&bytes[0]===255&&bytes[1]===216&&bytes[2]===255&&bytes.at(-2)===255&&bytes.at(-1)===217;
async function readJpeg(req){
 const maximum=350000,declared=Number(req.headers.get("Content-Length")||0);
 if(declared>maximum||!req.body)return null;
 const reader=req.body.getReader(),parts=[];let total=0;
 try{while(true){const {done,value}=await reader.read();if(done)break;total+=value.byteLength;if(total>maximum){await reader.cancel();return null;}parts.push(value);}}finally{reader.releaseLock();}
 if(declared&&declared!==total)return null;
 const bytes=new Uint8Array(total);let offset=0;for(const part of parts){bytes.set(part,offset);offset+=part.length;}
 return isJpeg(bytes)?bytes:null;
}
async function list(bucket,prefix,include=[]){
 const objects=[];let cursor;
 do{const page=await bucket.list({prefix,limit:1000,include,...(cursor?{cursor}:{})});objects.push(...page.objects);const next=page.truncated?page.cursor:undefined;if(page.truncated&&(!next||next===cursor))throw Error("Incomplete thumbnail inventory");cursor=next;}while(cursor);
 return objects;
}
function valid(settings,key,n){return seriesKey(key)&&episodeNumber(key,n)&&Object.hasOwn(settings,key)&&n<=settings[key].count;}
async function source(env,key,n){
 const path=episodeStorageKey(key,n);
 const privateObject=await env.PAID_VIDEOS.head(path);
 if(privateObject)return {bucket:env.PAID_VIDEOS,path,version:version("private",privateObject),size:privateObject.size};
 if(key==="ps"){const publicObject=await env.VIDEOS.head(path);if(publicObject)return {bucket:env.VIDEOS,path,version:version("public",publicObject),size:publicObject.size};}
 return null;
}
export async function thumbnailJobs(env){
 const settings=await seriesList(env),jobs=[];
 for(const [key,cfg] of Object.entries(settings)){
  if(!seriesKey(key)||!cfg.count)continue;
  const [priv,pub,thumbs]=await Promise.all([list(env.PAID_VIDEOS,episodePrefix(key)),key==="ps"?list(env.VIDEOS,episodePrefix(key)):[],list(env.PAID_VIDEOS,"thumbnail/"+key+"/",["customMetadata"])]);
  const preferred=new Map(pub.map(o=>[o.key,{object:o,kind:"public"}]));for(const o of priv)preferred.set(o.key,{object:o,kind:"private"});
  const generated=new Map(thumbs.map(o=>[o.key,o.customMetadata?.source]));
  for(let n=1;n<=cfg.count;n++){
   if(!episodeNumber(key,n))continue;
   const item=preferred.get(episodeStorageKey(key,n));if(!item)continue;
   const v=version(item.kind,item.object);
   if(generated.get(thumbKey(key,n))!==v)jobs.push({series:key,ep:n,source:v,size:item.object.size});
  }
 }
 // Newest uploads are first, so EP08 and later episodes need not wait for old files.
 jobs.sort((a,b)=>b.ep-a.ep);
 return jobs;
}
export async function studioThumbnail(req,env,{writeAuthorized=false}={}){
 const u=new URL(req.url),key=u.searchParams.get("series"),n=Number(u.searchParams.get("ep"));
 try{
  if(u.pathname==="/studio/thumbnail-jobs")return req.method==="GET"?Response.json(await thumbnailJobs(env),{headers:NO_STORE}):empty(405);
  const settings=await seriesList(env);if(!valid(settings,key,n))return empty(404);
  if(u.pathname==="/studio/custom-thumbnail"){
   if(req.method!=="POST")return empty(405);
   if(!writeAuthorized)return empty(403);
   if(u.searchParams.get("action")==="auto"){
    await env.PAID_VIDEOS.delete(customThumbKey(key,n));return empty(204);
   }
   if(req.headers.get("Content-Type")!=="image/jpeg")return empty(415);
   const bytes=await readJpeg(req);if(!bytes)return empty(400);
   await env.PAID_VIDEOS.put(customThumbKey(key,n),bytes,{httpMetadata:{contentType:"image/jpeg"}});
   return empty(204);
  }
  if(u.pathname==="/studio/thumbnail"&&req.method==="GET"){
   const thumb=await env.PAID_VIDEOS.get(customThumbKey(key,n))||await env.PAID_VIDEOS.get(thumbKey(key,n));
   if(!thumb)return empty(404);
   return new Response(thumb.body,{headers:{...NO_STORE,"Content-Type":"image/jpeg"}});
  }
  const src=await source(env,key,n);if(!src)return empty(404);
  if(u.pathname==="/studio/thumbnail-source"){
   if(!["GET","HEAD"].includes(req.method))return empty(405);
   if(u.searchParams.get("source")!==src.version)return empty(409);
   return streamObject(req,src.bucket,src.path);
  }
  if(u.pathname!=="/studio/thumbnail")return empty(404);
  if(req.method!=="POST")return empty(405);
  if(!writeAuthorized)return empty(403);
  if(u.searchParams.get("source")!==src.version)return empty(409);
  if(req.headers.get("Content-Type")!=="image/jpeg")return empty(415);
  const size=Number(req.headers.get("Content-Length")||0);if(!size||size>350000)return empty(413);
  const bytes=new Uint8Array(await req.arrayBuffer());
  if(bytes.length!==size||bytes.length<4||bytes[0]!==255||bytes[1]!==216||bytes[2]!==255||bytes.at(-2)!==255||bytes.at(-1)!==217)return empty(400);
  // Reject an upload if the source was replaced while it was being sampled.
  if((await source(env,key,n))?.version!==src.version)return empty(409);
  await env.PAID_VIDEOS.put(thumbKey(key,n),bytes,{httpMetadata:{contentType:"image/jpeg"},customMetadata:{source:src.version}});
  return empty(204);
 }catch{return empty(503);}
}
export async function publicThumbnail(req,env){
 const u=new URL(req.url),key=u.searchParams.get("series"),n=Number(u.searchParams.get("ep"));
 if(!["GET","HEAD"].includes(req.method))return empty(405);
 if(!seriesKey(key)||!episodeNumber(key,n))return empty(404);
 try{
  const catalog=await purchaseCatalog(env);if(!valid(catalog,key,n)||!(releaseAt(catalog[key].episodeInfo||{},n,key)<=Date.now()))return empty(404);
  const src=await source(env,key,n);if(!src)return empty(404);
  const read=req.method==="HEAD"?"head":"get";
  const custom=await env.PAID_VIDEOS[read](customThumbKey(key,n));
  const auto=custom?null:await env.PAID_VIDEOS[read](thumbKey(key,n));
  const thumb=custom||(auto?.customMetadata?.source===src.version?auto:null);
  if(!thumb)return empty(404);
  return new Response(req.method==="HEAD"?null:thumb.body,{headers:{"Content-Type":"image/jpeg","Content-Length":String(thumb.size),"Cache-Control":"public, max-age=60","X-Content-Type-Options":"nosniff"}});
 }catch{return empty(503);}
}

export function thumbnailPanel(key,n,state){
 const mode=state==="custom"?"Custom image":state==="automatic"||state==="legacy"?"Automatic thumbnail":"Pending automatic thumbnail";
 const src=state==="legacy"?"https://tonysigan-rgb.github.io/tony-sigan-portfolio/assets/thumbs/ps-ep"+String(n).padStart(2,"0")+".jpg":"/studio/thumbnail?series="+encodeURIComponent(key)+"&amp;ep="+n;
 return '<section id="thumbnail-editor" class="thumbnail-editor"><div class="section-head"><h3>Episode '+n+' thumbnail</h3><span class="status '+(state==="pending"?"missing":"ok")+'">'+mode+'</span></div><div class="thumbnail-edit-layout"><img id="thumbnail-preview" alt="Thumbnail preview" '+(state==="pending"?"hidden":'src="'+src+'"')+'><div><p class="muted">Automatically selected unless you save your own image. Your custom thumbnail stays selected even if the video is replaced. Public thumbnails appear when the episode is released.</p><label for="thumbnail-file">Choose your own thumbnail</label><input id="thumbnail-file" type="file" accept="image/jpeg,image/png,image/webp"><div class="actions"><button type="button" id="thumbnail-save" disabled>Save custom thumbnail</button>'+(state==="custom"?'<button type="button" id="thumbnail-auto">Use automatic thumbnail</button>':'')+'</div><p id="thumbnail-note" role="status" class="muted"></p></div></div><span id="thumbnail-config" data-series="'+key+'" data-episode="'+n+'" hidden></span><script src="/studio-thumbnail.js" defer></script></section>';
}
export const thumbnailScript=`(()=>{
 const cfg=document.getElementById("thumbnail-config");if(!cfg)return;
 const file=document.getElementById("thumbnail-file"),preview=document.getElementById("thumbnail-preview"),save=document.getElementById("thumbnail-save"),reset=document.getElementById("thumbnail-auto"),note=document.getElementById("thumbnail-note");
 const base="/studio/custom-thumbnail?series="+encodeURIComponent(cfg.dataset.series)+"&ep="+encodeURIComponent(cfg.dataset.episode);
 let blob=null,previewURL="",generation=0,busy=false;
 file.addEventListener("change",async()=>{
  const seq=++generation;blob=null;save.disabled=true;
  const f=file.files[0];if(!f)return;
  note.textContent="Preparing thumbnail…";
  try{
   if(!["image/jpeg","image/png","image/webp"].includes(f.type)||f.size>20*1024*1024)throw Error("Choose a JPEG, PNG or WebP under 20 MB.");
   const bitmap=await createImageBitmap(f);let resized;
   try{
    const scale=Math.min(1,1000/Math.max(bitmap.width,bitmap.height)),canvas=document.createElement("canvas");
    canvas.width=Math.max(1,Math.round(bitmap.width*scale));canvas.height=Math.max(1,Math.round(bitmap.height*scale));
    const ctx=canvas.getContext("2d");ctx.fillStyle="#000";ctx.fillRect(0,0,canvas.width,canvas.height);ctx.drawImage(bitmap,0,0,canvas.width,canvas.height);
    for(const q of [.88,.75,.6,.45,.3]){resized=await new Promise(ok=>canvas.toBlob(ok,"image/jpeg",q));if(resized&&resized.size<=350000)break;}
   }finally{bitmap.close();}
   if(!resized||resized.size>350000)throw Error("Choose a smaller image.");
   if(seq!==generation)return;blob=resized;if(previewURL)URL.revokeObjectURL(previewURL);previewURL=URL.createObjectURL(blob);preview.src=previewURL;preview.hidden=false;save.disabled=false;note.textContent="Preview ready. Save to use this image.";
  }catch(e){if(seq===generation)note.textContent=e.message||"Unable to read image.";}
 });
 async function update(automatic){
  if(busy||(!automatic&&!blob))return;busy=true;save.disabled=true;file.disabled=true;if(reset)reset.disabled=true;note.textContent=automatic?"Switching to automatic…":"Saving thumbnail…";
  try{
   const token=await fetch("/csrf",{credentials:"same-origin",cache:"no-store"});if(!token.ok)throw Error("Sign in to Studio again, then retry.");
   const {csrf}=await token.json();
   const r=await fetch(base+(automatic?"&action=auto":""),{method:"POST",credentials:"same-origin",cache:"no-store",headers:{"X-CSRF-Token":csrf,...(!automatic?{"Content-Type":"image/jpeg"}:{})},...(!automatic?{body:blob}:{})});
   if(r.status!==204)throw Error("Thumbnail could not be saved. Please retry.");
   const u=new URL(location.href);u.searchParams.set("thumbnailSaved",automatic?"auto":"custom");u.hash="thumbnail-editor";location.assign(u.href);
  }catch(e){note.textContent=e.message||"Thumbnail update failed.";busy=false;save.disabled=!blob;file.disabled=false;if(reset)reset.disabled=false;}
 }
 save.onclick=()=>update(false);if(reset)reset.onclick=()=>update(true);
 const done=new URLSearchParams(location.search).get("thumbnailSaved");if(done)note.textContent=done==="custom"?"Custom thumbnail saved.":"Automatic thumbnail selected.";
})();`;
