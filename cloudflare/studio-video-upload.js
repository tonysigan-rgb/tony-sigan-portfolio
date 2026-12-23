// Creator-only multipart uploads. All video bytes go to the existing PRIVATE R2 bucket.
// The CMS Durable Object owns the upload record and serializes changes to it.
const CHUNK = 8 * 1024 * 1024;
const MAX_VIDEO = 2 * 1024 * 1024 * 1024;
const json=(body,status=200)=>Response.json(body,{status,headers:{"Cache-Control":"no-store"}});
const fail=(message,status=400)=>json({error:message},status);
const jobId=()=>crypto.randomUUID();
const validId=id=>typeof id==="string"&&/^[0-9a-f-]{36}$/.test(id);
const esc=value=>String(value??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
async function bytes(req,limit){
  if(!req.body)throw Error("Missing request body.");
  let length=0;const chunks=[],reader=req.body.getReader();
  try{
    while(true){const {done,value}=await reader.read();if(done)break;length+=value.byteLength;if(length>limit){await reader.cancel();throw Error("Request exceeds upload limit.");}chunks.push(value);}
  }finally{reader.releaseLock();}
  const b=new Uint8Array(length);let offset=0;for(const chunk of chunks){b.set(chunk,offset);offset+=chunk.byteLength;}return b;
}
async function readJSON(req){return JSON.parse(new TextDecoder().decode(await bytes(req,4096)));}
const mp4Header=b=>b.length>=12&&b[4]===102&&b[5]===116&&b[6]===121&&b[7]===112;
export function initVideoUploads(cms){
  cms.sql.exec("CREATE TABLE IF NOT EXISTS studio_video_uploads (series TEXT NOT NULL, ep INTEGER NOT NULL, value TEXT NOT NULL, PRIMARY KEY(series,ep))");
}
export async function videoUploadRoute(cms,req,env,helpers){
  const url=new URL(req.url),action=url.pathname.split("/").pop(),series=url.searchParams.get("series"),ep=Number(url.searchParams.get("ep"));
  if(req.method!=="POST"||!["start","part","finish","abort"].includes(action))return fail("Unknown upload action.",405);
  if(!helpers.episodeNumber(series,ep))return fail("Invalid episode.");
  if(!env.PAID_VIDEOS||!env.VIDEOS)return fail("Video storage is not configured.",503);
  if(cms.videoUploadBusy)return fail("Another Studio upload operation is in progress. Please retry.",409);
  cms.videoUploadBusy=true;
  const bucket=env.PAID_VIDEOS,key=helpers.episodeStorageKey(series,ep);
  const get=()=>{const row=cms.sql.exec("SELECT value FROM studio_video_uploads WHERE series=? AND ep=?",series,ep).toArray()[0];return row?JSON.parse(row.value):null;};
  const put=job=>cms.sql.exec("INSERT INTO studio_video_uploads VALUES(?,?,?) ON CONFLICT(series,ep) DO UPDATE SET value=excluded.value",series,ep,JSON.stringify(job));
  const remove=()=>cms.sql.exec("DELETE FROM studio_video_uploads WHERE series=? AND ep=?",series,ep);
  const target=()=>{const settings=cms.settings();return Object.hasOwn(settings,series)&&ep<=settings[series].count;};
  const partCount=job=>Math.ceil(job.size/CHUNK);
  const completed=(object,id)=>object&&object.customMetadata?.studioUpload===id;
  try{
    let job=get();
    if(action==="abort"){
      if(!job)return json({ok:true});
      const id=url.searchParams.get("id");
      if(id&&id!==job.id)return fail("This upload has changed. Refresh Studio.",409);
      // Abort a multipart upload only; never delete a completed video.
      const existing=await bucket.head(key);
      if(!completed(existing,job.id)){try{await bucket.resumeMultipartUpload(key,job.uploadId).abort();}catch(e){if(!/not found|does not exist|NoSuchUpload|10024/i.test(String(e.message)))throw e;}}
      remove();return json({ok:true});
    }
    if(!target())return fail("Set the planned episode count in Series details first.");
    if(action==="start"){
      const b=await readJSON(req);
      if(!Number.isSafeInteger(b.size)||b.size<12||b.size>MAX_VIDEO||!["free","guest","login","paid"].includes(b.access)||typeof b.name!=="string"||b.name.length>255||!/\.mp4$/i.test(b.name))return fail("Choose an MP4 no larger than 2 GiB and select Free, Login required, or Paid.");
      if(await bucket.head(key)||await env.VIDEOS.head(key))return fail("A video already exists for this episode. This uploader will not overwrite it. Use the existing video management tools to replace it intentionally.",409);
      if(job)return fail("An unfinished upload exists. Use Discard unfinished upload before starting again.",409);
      const id=jobId(),upload=await bucket.createMultipartUpload(key,{httpMetadata:{contentType:"video/mp4"},customMetadata:{studioUpload:id}});
      job={id,uploadId:upload.uploadId,size:b.size,access:b.access,parts:[],state:"uploading"};
      try{put(job);}catch(e){await upload.abort().catch(()=>{});throw e;}
      return json({id,chunkSize:CHUNK,parts:partCount(job)});
    }
    const id=url.searchParams.get("id");
    if(!validId(id))return fail("Invalid upload ID.");
    if(action==="finish"&&!job){
      const existing=await bucket.head(key);
      return completed(existing,id)?json({ok:true,alreadyComplete:true}):fail("Upload not found. Refresh Studio.",404);
    }
    if(!job||job.id!==id)return fail("Upload not found. Refresh Studio.",404);
    if(action==="part"){
      if(job.state!=="uploading")return fail("Upload is already finalizing.",409);
      const part=Number(url.searchParams.get("part")),total=partCount(job);
      if(!Number.isInteger(part)||part<1||part>total||part>job.parts.length+1)return fail("Upload parts must arrive in order.",409);
      if(part<=job.parts.length)return json({ok:true,part});
      const expected=Math.min(CHUNK,job.size-(part-1)*CHUNK);
      const b=await bytes(req,expected);if(b.byteLength!==expected)return fail("Incomplete upload part; retry.");
      if(part===1&&!mp4Header(b))return fail("This file is not a supported MP4 export.");
      const result=await bucket.resumeMultipartUpload(key,job.uploadId).uploadPart(part,b);
      job.parts.push({partNumber:result.partNumber,etag:result.etag});put(job);
      return json({ok:true,part});
    }
    if(job.parts.length!==partCount(job))return fail("Upload all video parts before finishing.",409);
    const [privateObject,publicObject]=await Promise.all([bucket.head(key),env.VIDEOS.head(key)]);
    if(publicObject)return fail("A public video now exists. No uploaded video was published. Remove the public copy only after verifying its safe backup.",409);
    if(completed(privateObject,id)){remove();return json({ok:true,alreadyComplete:true});}
    if(privateObject)return fail("An existing private video was detected. No file was overwritten.",409);
    // Access policy must be persisted BEFORE the canonical video becomes available.
    // Retain the selected access if R2 completion is uncertain; never expose paid media as free.
    helpers.setAccess(series,ep,job.access);
    job.state="finalizing";put(job);
    const object=await bucket.resumeMultipartUpload(key,job.uploadId).complete(job.parts);
    if(!object||object.size!==job.size)throw Error("Cloudflare did not confirm the complete expected file. Refresh Studio before retrying.");
    remove();return json({ok:true});
  }catch(e){
    // Storage error messages may contain implementation details; don't disclose them.
    console.error("Studio video upload failed",action,String(e?.message||e).slice(0,160));
    return fail(action==="part"?"Could not save this upload part. Retry or discard the unfinished upload.":"Video upload operation was not confirmed. Retry, or discard the unfinished upload.",503);
  }finally{cms.videoUploadBusy=false;}
}
export function videoUploadPanel(series,ep,access,available){
  if(available!==false)return available?'<div class="video-upload-panel video-upload-confirmed" role="status"><h3>✓ Video uploaded and detected in private Cloudflare R2</h3><p class="muted">This episode has a stored video. You can change Free, Login required or Paid access below. Existing files are protected from accidental replacement.</p></div>':'<div class="video-upload-panel"><h3>Episode video</h3><p class="muted">Video inventory is unavailable. Refresh Studio before uploading.</p></div>';
  return '<section class="video-upload-panel" aria-labelledby="video-upload-title"><h3 id="video-upload-title">Upload episode video</h3><p class="muted">Upload an MP4 directly to private Cloudflare storage. Existing release date and series publishing settings still apply.</p><form id="video-upload-form" data-series="'+esc(series)+'" data-ep="'+ep+'"><label for="episode-video">Video file (MP4, up to 2 GiB)</label><input id="episode-video" type="file" accept="video/mp4,.mp4" required><label for="upload-access">Viewer access</label><select id="upload-access"><option value="guest"'+(access==="free"?' selected':'')+'>Free (everyone)</option><option value="login"'+(access==="login"?' selected':'')+'>Login required (signed-in viewers)</option><option value="paid"'+(access==="paid"?' selected':'')+'>Paid (purchase required)</option></select><p class="muted">After upload, access is saved automatically. A published series with a due release date can become watchable immediately.</p><div class="video-upload-actions"><button type="submit" id="video-upload-start">Upload to Cloudflare</button><button type="button" id="video-upload-abort">Discard unfinished upload</button></div><div id="video-upload-progress-wrap" class="video-upload-progress-wrap" hidden><div class="video-upload-progress-head"><strong id="video-upload-percent">0%</strong><span id="video-upload-detail">0 MB uploaded</span></div><progress id="video-upload-progress" max="100" value="0" aria-label="Confirmed video upload progress"></progress><small class="muted">Progress increases as Cloudflare confirms each uploaded part. 100% appears only after final verification.</small></div><p id="video-upload-status" role="status" aria-live="polite"></p></form><script src="/studio-video-upload.js" defer></script></section>';
}
export const videoUploadCSS=`.video-upload-panel{border:1px solid var(--studio-line,#493c5c);background:#201b2b;border-radius:12px;padding:18px;margin:18px 0}.video-upload-panel h3{margin:0 0 8px}.video-upload-panel input[type=file]{width:100%}.video-upload-panel .video-upload-actions{display:flex;gap:10px;flex-wrap:wrap;margin-top:14px}.video-upload-progress-wrap{margin-top:20px;padding:14px;border:1px solid #65557a;border-radius:12px;background:#12101a}.video-upload-progress-wrap[hidden]{display:none}.video-upload-progress-head{display:flex;align-items:baseline;justify-content:space-between;gap:12px;flex-wrap:wrap;margin-bottom:8px}.video-upload-progress-head strong{font-size:24px;font-variant-numeric:tabular-nums;color:#ffdf42}.video-upload-progress-head span{font-size:13px;color:#ded5ec}.video-upload-panel progress{display:block;width:100%;height:18px;margin:10px 0;accent-color:#ffdf42}.video-upload-progress-wrap small{display:block;line-height:1.5}.video-upload-confirmed{border-color:#42886c;background:#162a24}.video-upload-confirmed h3{color:#a6f0c8}.video-upload-panel [role=status]{overflow-wrap:anywhere;min-height:1.3em}.video-upload-panel [role=status]:empty{display:none}`;
export const videoUploadScript=`(()=>{
 const form=document.getElementById("video-upload-form");if(!form)return;
 const file=document.getElementById("episode-video"),access=document.getElementById("upload-access"),start=document.getElementById("video-upload-start"),abort=document.getElementById("video-upload-abort"),status=document.getElementById("video-upload-status"),progress=document.getElementById("video-upload-progress"),progressWrap=document.getElementById("video-upload-progress-wrap"),percent=document.getElementById("video-upload-percent"),detail=document.getElementById("video-upload-detail");
 let job=null,busy=false,cancel=false;
 const base="/studio/video-upload/",params=new URLSearchParams({series:form.dataset.series,ep:form.dataset.ep});
 function show(message){status.textContent=message;}
 const mb=bytes=>(bytes/1000000).toFixed(1).replace(/\\.0$/,"");
 function updateProgress(uploaded,total,phase="uploading"){
  const value=phase==="complete"?100:Math.min(99,Math.floor(uploaded/total*100));
  progress.value=value;percent.textContent=value+"%";
  detail.textContent=phase==="verifying"?"Transfer complete · Cloudflare verification in progress":phase==="complete"?"Verified and stored in private Cloudflare R2":mb(uploaded)+" MB / "+mb(total)+" MB confirmed";
 }
 file.addEventListener("change",()=>{if(!busy&&file.files[0])show("Selected "+file.files[0].name+" · "+mb(file.files[0].size)+" MB. Ready to upload.");});
 async function token(){const r=await fetch("/csrf",{cache:"no-store"});if(!r.ok)throw Error("Sign in again before uploading.");return (await r.json()).csrf;}
 async function request(action,csrf,body,extra={}){
  const q=new URLSearchParams(params);for(const [k,v] of Object.entries(extra))q.set(k,v);
  const r=await fetch(base+action+"?"+q,{method:"POST",credentials:"same-origin",headers:{"X-CSRF-Token":csrf,"Content-Type":action==="part"?"application/octet-stream":"application/json"},body});
  let result;try{result=await r.json();}catch{throw Error("The server did not confirm the upload. Check your connection and try again.");}
  if(!r.ok)throw Error(result.error||"Upload request failed.");return result;
 }
 function lock(active){busy=active;file.disabled=access.disabled=start.disabled=active;abort.textContent=active?"Cancel upload":"Discard unfinished upload";}
 abort.addEventListener("click",async()=>{
  if(busy){cancel=true;show("Cancelling after the current part…");return;}
  if(!confirm("Discard the unfinished upload? An already uploaded episode will not be deleted."))return;
  abort.disabled=true;try{await request("abort",await token(),null,job?{id:job.id}:{});job=null;progressWrap.hidden=true;show("Unfinished upload discarded. You can start again.");}catch(e){show(e.message);}finally{abort.disabled=false;}
 });
 form.addEventListener("submit",async event=>{
  event.preventDefault();if(busy)return;const video=file.files[0];
  if(!video||!(/\\.mp4$/i.test(video.name))||video.size>2147483648||video.size<12){show("Choose an MP4 file up to 2 GiB.");return;}
  if(!confirm("Upload this episode with "+(access.value==="guest"?"FREE":access.value==="login"?"LOGIN REQUIRED":"PAID")+" access? A published episode may become watchable immediately if its release date is due."))return;
  cancel=false;lock(true);progressWrap.hidden=false;updateProgress(0,video.size);let csrf;
  try{
   csrf=await token();show("Preparing private upload…");job=await request("start",csrf,JSON.stringify({name:video.name,size:video.size,access:access.value}));
   for(let part=1;part<=job.parts;part++){
    if(cancel)break;
    const offset=(part-1)*job.chunkSize,chunk=video.slice(offset,Math.min(video.size,offset+job.chunkSize));
    show("Uploading part "+part+" of "+job.parts+"…");
    for(let attempt=0;;attempt++){try{await request("part",csrf,chunk,{id:job.id,part});break;}catch(e){if(attempt>=2||cancel)throw e;await new Promise(resolve=>setTimeout(resolve,900*(attempt+1)));}}
    updateProgress(Math.min(video.size,offset+chunk.size),video.size);
    show("Uploading "+progress.value+"% · part "+part+" of "+job.parts+" confirmed in Cloudflare.");
   }
   if(cancel){await request("abort",csrf,null,{id:job.id});job=null;show("Upload cancelled. No video was published.");progressWrap.hidden=true;return;}
   abort.disabled=true;updateProgress(video.size,video.size,"verifying");show("All video parts uploaded. Verifying in Cloudflare and saving viewer access…");
   let result;for(let attempt=0;;attempt++){try{result=await request("finish",csrf,null,{id:job.id});break;}catch(e){if(attempt>=1)throw e;await new Promise(resolve=>setTimeout(resolve,1000));}}
   job=null;updateProgress(video.size,video.size,"complete");show("✓ Upload complete! Cloudflare confirmed your private video and saved viewer access. Opening episode…");
   const next=new URL(location.href);next.searchParams.set("uploaded","1");next.hash="cms";location.assign(next.href);
  }catch(e){show("Upload interrupted at "+progress.value+"%. "+e.message+" If an upload is unfinished, discard it before starting again.");}
  finally{abort.disabled=false;lock(false);}
 });
})();`;
