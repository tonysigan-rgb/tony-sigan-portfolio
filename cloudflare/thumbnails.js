// Thumbnail generation is restricted to authenticated Studio automation.
// Public readers can only fetch final JPEGs of released episodes.
import { seriesList, seriesKey, episodeNumber, episodeStorageKey, episodePrefix, purchaseCatalog } from "./studio-cms.js";
import { streamObject, releaseAt } from "./payments.js";
const NO_STORE={"Cache-Control":"private, no-store","X-Content-Type-Options":"nosniff"};
const empty=status=>new Response(null,{status,headers:NO_STORE});
export const thumbKey=(key,n)=>"thumbnail/"+key+"/ep"+String(n).padStart(2,"0")+".jpg";
const version=(kind,o)=>kind+":"+o.etag+":"+o.size;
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
  const src=await source(env,key,n);if(!src)return empty(404);
  if(u.pathname==="/studio/thumbnail-source"){
   if(!["GET","HEAD"].includes(req.method))return empty(405);
   if(u.searchParams.get("source")!==src.version)return empty(409);
   return streamObject(req,src.bucket,src.path);
  }
  if(u.pathname!=="/studio/thumbnail")return empty(404);
  if(req.method==="GET"){
   const thumb=await env.PAID_VIDEOS.get(thumbKey(key,n));if(!thumb)return empty(404);
   return new Response(thumb.body,{headers:{...NO_STORE,"Content-Type":"image/jpeg"}});
  }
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
  const thumb=req.method==="HEAD"?await env.PAID_VIDEOS.head(thumbKey(key,n)):await env.PAID_VIDEOS.get(thumbKey(key,n));
  if(!thumb||thumb.customMetadata?.source!==src.version)return empty(404);
  return new Response(req.method==="HEAD"?null:thumb.body,{headers:{"Content-Type":"image/jpeg","Content-Length":String(thumb.size),"Cache-Control":"public, max-age=60","X-Content-Type-Options":"nosniff"}});
 }catch{return empty(503);}
}
