import { seriesKey,episodeNumber,episodeStorageKey,seriesList,legacyBucketPrivate } from "./studio-cms.js";
import { freeVideo,episodeVideoBucket } from "./payments.js";
import { premiumVideo } from "./live-payments.js";
export const SUB_LANGS=["en","ms","zh","ko","tl","th","vi","ja"];
const LABELS={en:"English",ms:"Malay",zh:"Mandarin Chinese",ko:"Korean",tl:"Tagalog",th:"Thai",vi:"Vietnamese",ja:"Japanese"};
const PREFIX="captions/v1/",MAX_BYTES=2000000;
const pad=n=>String(n).padStart(2,"0");
const cleanETag=v=>String(v||"").replace(/^"|"$/g,"").toLowerCase();
const validETag=v=>/^[a-f0-9]{32}(?:-\d+)?$/.test(v);
const base=(key,ep)=>PREFIX+key+"/ep"+pad(ep)+"/";
const recordKey=(key,ep,etag)=>base(key,ep)+etag+".json";
const headers={"Cache-Control":"private, no-store","X-Content-Type-Options":"nosniff","Referrer-Policy":"no-referrer"};
const result=(body,status=200,extra={})=>new Response(body,{status,headers:{...headers,...extra}});
function validateRecord(record,key,ep,head){
 if(!record||record.version!==1||record.series!==key||record.episode!==ep||record.etag!==cleanETag(head.etag)||record.size!==head.size||!Array.isArray(record.cues)||!Array.isArray(record.languages)||!SUB_LANGS.every(lang=>record.languages.includes(lang)))return false;
 if(!["ready","no-dialogue"].includes(record.status)||record.status==="no-dialogue"&&record.cues.length||record.status==="ready"&&!record.cues.length)return false;
 let prev=0;
 for(const c of record.cues){
  if(!c||!Number.isFinite(c.s)||!Number.isFinite(c.e)||c.s<0||c.e<=c.s||c.e>86400||c.s<prev-.001||!SUB_LANGS.every(l=>typeof c[l]==="string"&&c[l].trim()&&c[l].length<=4000))return false;
  prev=c.e;
 }
 return true;
}
export async function captionRecord(env,key,ep,{studio=false}={}){
 if(!seriesKey(key)||!episodeNumber(key,ep))return {state:"invalid"};
 const name=episodeStorageKey(key,ep);
 const bucket=await episodeVideoBucket(env,name,{allowLegacy:studio||key==="ps"||legacyBucketPrivate(env)});
 if(!bucket)return {state:"missing-video"};
 const head=await bucket.head(name),etag=cleanETag(head?.etag);
 if(!head||!validETag(etag))return {state:"pending"};
 const object=await env.PAID_VIDEOS.get(recordKey(key,ep,etag));
 if(!object){
  // A replaced video must never receive captions for an earlier cut.
  const previous=await env.PAID_VIDEOS.list({prefix:base(key,ep),limit:1});
  return {state:previous.objects.length?"stale":"pending"};
 }
 if(object.size>MAX_BYTES)return {state:"invalid"};
 let data;try{data=await object.json();}catch{return {state:"invalid"};}
 return validateRecord(data,key,ep,head)?{state:data.status,record:data}:{state:"invalid"};
}
function timestamp(seconds,srt){
 const ms=Math.max(0,Math.round(seconds*1000)),h=Math.floor(ms/3600000),m=Math.floor(ms/60000)%60,s=Math.floor(ms/1000)%60;
 return [h,m,s].map(x=>String(x).padStart(2,"0")).join(":")+(srt?",":".")+String(ms%1000).padStart(3,"0");
}
export function renderCaptions(record,lang,format){
 if(!SUB_LANGS.includes(lang)||!["srt","vtt"].includes(format))throw Error("Invalid subtitle format.");
 const isSRT=format==="srt",lines=isSRT?[]:["WEBVTT",""];
 for(let i=0;i<record.cues.length;i++){
  const c=record.cues[i],text=c[lang].replace(/[\r\n\t]+/g," ").replace(/\s+/g," ").trim().replace(/-->/g,"→").replace(/</g,"‹").replace(/>/g,"›");
  lines.push(String(i+1),timestamp(c.s,isSRT)+" --> "+timestamp(c.e,isSRT),text,"");
 }
 return lines.join("\n")+(lines.length?"\n":"");
}
function input(req){
 const u=new URL(req.url),key=u.searchParams.get("series")||"ps",ep=Number(u.searchParams.get("ep")),lang=u.searchParams.get("lang"),ticket=u.searchParams.get("ticket")||"";
 return {key,ep,lang,ticket};
}
export async function publicSubtitle(req,env){
 if(!["GET","HEAD"].includes(req.method))return result(null,405);
 const {key,ep,lang,ticket}=input(req);if(!seriesKey(key)||!episodeNumber(key,ep)||!SUB_LANGS.includes(lang))return result(null,404);
 try{
  // Reuse exactly the playback access gate with a HEAD request, never stream
  // the episode here. Premium tickets are bound to this requested episode.
  const p=new URL("https://pluffy-studio.tonysigan.workers.dev/api/free-video");
  p.searchParams.set("series",key);p.searchParams.set("ep",String(ep));if(ticket)p.searchParams.set("ticket",ticket);
  const premium=/^[a-f0-9]{64}\.([1-9][0-9]{0,2})\.\d{10}\.[a-f0-9-]{36}\.[a-f0-9]{64}$/.exec(ticket);
  if(premium&&Number(premium[1])!==ep)return result(null,403);
  if(premium)p.pathname="/api/premium-video";
  const access=await (premium?premiumVideo:freeVideo)(new Request(p,{method:"HEAD"}),env);
  if(access.status!==200)return result(null,access.status);
  const found=await captionRecord(env,key,ep);
  if(!found.record)return result(null,found.state==="pending"?404:409);
  const vtt=renderCaptions(found.record,lang,"vtt");
  return result(req.method==="HEAD"?null:vtt,200,{"Content-Type":"text/vtt; charset=utf-8"});
 }catch{return result(null,503);}
}
export async function studioSubtitle(req,env){
 if(req.method!=="GET")return result("Method not allowed.",405);
 const {key,ep,lang}=input(req);if(!seriesKey(key)||!episodeNumber(key,ep)||!SUB_LANGS.includes(lang))return result("Unknown subtitle.",404);
 try{
  const settings=await seriesList(env);if(!settings[key]||ep>settings[key].count)return result("Unknown episode.",404);
  const found=await captionRecord(env,key,ep,{studio:true});
  if(!found.record)return result("Subtitles are still pending. Return to the episode in Studio and refresh after the next automatic check.",404,{"Content-Type":"text/plain; charset=utf-8"});
  const file=(key==="ps"?"ps":key)+"-ep"+pad(ep)+"."+lang+".srt";
  return result(renderCaptions(found.record,lang,"srt"),200,{"Content-Type":"application/x-subrip; charset=utf-8","Content-Disposition":'attachment; filename="'+file+'"'});
 }catch{return result("Subtitle service temporarily unavailable.",503);}
}
export function subtitlePanel(key,ep,state){
 const ready=state==="ready";
 const done=ready||state==="no-dialogue";
 const heading=ready?"✓ Subtitles generated and ready in all 8 languages":"Automatic subtitles (8 languages)";
 const message=ready?"All eight subtitle tracks match this episode's current video. Viewers can select them when the episode is available to them. Download any SRT file below.":state==="no-dialogue"?"No spoken dialogue detected. Verify this episode before release.":state==="missing-video"?"Upload the episode to start automatic subtitles.":state==="stale"?"New video version detected. Subtitles are being regenerated.":state==="invalid"?"Subtitle files could not be validated. Check again after processing.":"Waiting for automatic subtitle generation. Checks run every 15 minutes; processing may take longer.";
 const links=done?'<div class="actions">'+SUB_LANGS.map(lang=>'<a href="/studio/subtitles?series='+encodeURIComponent(key)+'&amp;ep='+ep+'&amp;lang='+lang+'" download>'+LABELS[lang]+' · SRT</a>').join("")+'</div>':'';
 return '<section class="video-upload-panel'+(ready?' video-upload-confirmed':'')+'" role="status"><h3>'+heading+'</h3><p class="muted">'+message+'</p>'+links+'<p class="muted">English, Malay, Mandarin, Korean, Tagalog, Thai, Vietnamese and Japanese. Draft captions are private; automatic translations may need review. Refresh Studio to check progress.</p></section>';
}
export async function studioCaptionInventory(env,key){
 const output={};if(!seriesKey(key))return output;
 const [privateFiles,legacyFiles,captions]=await Promise.all([env.PAID_VIDEOS.list({prefix:key==="ps"?"P.S. I Think, I Like You/":"series/"+key+"/",limit:1000}),env.VIDEOS.list({prefix:key==="ps"?"P.S. I Think, I Like You/":"series/"+key+"/",limit:1000}),env.PAID_VIDEOS.list({prefix:PREFIX+key+"/",limit:1000})]);
 const files=new Map([...legacyFiles.objects,...privateFiles.objects].map(o=>[o.key,o]));
 const available=new Set(captions.objects.map(o=>o.key));
 for(let n=1;n<=(key==="ps"?40:999);n++){const head=files.get(episodeStorageKey(key,n));if(head&&available.has(recordKey(key,n,cleanETag(head.etag))))output[n]=SUB_LANGS;}
 return output;
}
