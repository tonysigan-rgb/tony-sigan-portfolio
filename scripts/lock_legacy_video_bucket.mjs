// Explicitly authorized one-time public URL shutdown. All object operations are read-only.
// The caller may enable LEGACY_VIDEO_BUCKET_PRIVATE only after this script succeeds.
const oldHost="pub-defd093bf93442e4b37f513a47e645b2.r2.dev";
const bucket="pluffy-minis",worker="https://pluffy-studio.tonysigan.workers.dev";
const account=process.env.CLOUDFLARE_ACCOUNT_ID,token=process.env.CLOUDFLARE_API_TOKEN;
if(!account||!token)throw Error("Cloudflare deployment credentials unavailable");
const api="https://api.cloudflare.com/client/v4/accounts/"+encodeURIComponent(account)+"/r2/buckets/"+bucket;
const delay=ms=>new Promise(ok=>setTimeout(ok,ms));
async function cf(path,write=false){
 const r=await fetch(api+path,{method:write?"PUT":"GET",headers:{Authorization:"Bearer "+token,"Content-Type":"application/json"},...(write?{body:'{"enabled":false}'}:{}),signal:AbortSignal.timeout(20000)});
 const b=await r.json().catch(()=>null);
 if(!r.ok||b?.success!==true)throw Error("Cloudflare "+(write?"disable":"read")+" request failed: HTTP "+r.status+" ("+path.split("?")[0]+")");
 return b;
}
async function inventory(){
 let cursor="",records=[];
 for(let i=0;i<20;i++){
  const b=await cf("/objects?limit=1000"+(cursor?"&cursor="+encodeURIComponent(cursor):""));
  if(!Array.isArray(b.result))throw Error("Legacy object inventory unavailable");
  records.push(...b.result.map(o=>({key:o.key,size:o.size,etag:o.etag})));
  if(!b.result_info?.is_truncated)return records.sort((a,b)=>a.key.localeCompare(b.key));
  const next=b.result_info.cursor;if(!next||cursor===next)throw Error("Legacy object list incomplete");cursor=next;
 }
 throw Error("Legacy object list too large");
}
async function verifyDomains(){
 const managed=(await cf("/domains/managed")).result,custom=(await cf("/domains/custom")).result;
 if(managed?.domain!==oldHost||typeof managed.enabled!=="boolean")throw Error("The legacy public domain did not match the expected domain");
 if(!Array.isArray(custom?.domains)||custom.domains.length)throw Error("Other attached bucket domains require separate review; no public URL change made");
 return managed.enabled;
}
async function frontendsReady(){
 const sites=["https://pluffyminis.tonysiganlapok.com/","https://tonysigan-rgb.github.io/tony-sigan-portfolio/"];
 for(let i=0;i<24;i++){
  try{
   const checks=await Promise.all(sites.map(async site=>{
     const init={cache:"no-store",signal:AbortSignal.timeout(12000)};
     const html=await fetch(site+"app.html?gateway=20261221-v4",init);
     const js=await fetch(site+"pluffy-data.js?v=20261221-gateway-v4",init);
     return html.ok&&(await html.text()).includes("pluffy-data.js?v=20261221-gateway-v4")&&js.ok&&(await js.text()).includes('videoBase: "'+worker+'/api/free-video?ep="');
   }));
   if(checks.every(Boolean)){console.log("Both Pluffyminis frontends use the access-controlled gateway.");return;}
  }catch{}
  await delay(5000);
 }
 throw Error("Updated official and GitHub frontends not yet verified; no public URL change made");
}
const sourceRE=/^P\.S\. I Think, I Like You\/ps-ep(\d{2})\.mp4$/;
const knownObject=k=>sourceRE.test(k)||/^watermarked-v1\/P\.S\. I Think, I Like You\/ps-ep\d{2}\.mp4(?:\.watermark\.json)?$/.test(k)||/^(?:watermarked-v1\/)?P\.S\. I Think, I Like You\/$/.test(k);
async function playbackCheck(records){
 const r=await fetch(worker+"/api/paid-availability",{cache:"no-store",signal:AbortSignal.timeout(15000)});
 if(!r.ok)throw Error("Worker video inventory unavailable");
 const data=await r.json(),cfg=data.catalog?.ps;
 if(!cfg||!data.legacyEpisodes||!data.privateEpisodes)throw Error("New storage-aware Worker not yet verified");
 const checks=[];
 for(const obj of records){
  const found=sourceRE.exec(obj.key);if(!found)continue;
  const ep=Number(found[1]),item=data.legacyEpisodes[ep];
  if(!item?.uploaded||!data.publicEpisodes?.[ep])throw Error("Legacy episode missing from gateway inventory");
  if(!item.released||cfg.premiumEpisodes.includes(ep)||cfg.loginEpisodes.includes(ep)){
   const denied=await fetch(worker+"/api/free-video?ep="+ep,{method:"HEAD",signal:AbortSignal.timeout(15000)});
   if(denied.status!==403)throw Error("Restricted episode gateway policy not verified");
  }else{
   const response=await fetch(worker+"/api/free-video?ep="+ep,{headers:{Range:"bytes=0-31"},signal:AbortSignal.timeout(15000)});
   if(response.status!==206||!response.headers.get("Content-Range")?.startsWith("bytes 0-31/")){await response.body?.cancel();throw Error("Guest playback range request not verified");}
   const bytes=await response.arrayBuffer();if(bytes.byteLength!==32)throw Error("Guest playback bytes not verified");
  }
  checks.push(ep);
 }
 console.log("Verified access policy for legacy episode numbers:",JSON.stringify(checks));
 return checks;
}
const enabled=await verifyDomains(),before=await inventory();
const unknown=before.filter(o=>!knownObject(o.key));
if(unknown.length)throw Error("Legacy bucket contains "+unknown.length+" unrecognized object(s). Review them before disabling all direct links.");
await frontendsReady();
const checked=await playbackCheck(before);
if(enabled){await cf("/domains/managed",true);console.log("Disabled only the managed legacy R2 public URL.");}
if(await verifyDomains())throw Error("Legacy public URL still enabled");
let blocked=false;
for(let attempt=0;attempt<12;attempt++){
 try{
  const statuses=await Promise.all(checked.map(ep=>fetch("https://"+oldHost+"/"+encodeURIComponent("P.S. I Think, I Like You")+"/ps-ep"+String(ep).padStart(2,"0")+".mp4?check="+Date.now(),{method:"HEAD",redirect:"manual",signal:AbortSignal.timeout(10000)}).then(r=>r.status)));
  if(statuses.every(n=>[401,403,404,410].includes(n))){blocked=true;console.log("Old direct URL checks:",JSON.stringify(statuses));break;}
 }catch{}
 await delay(3000);
}
if(!blocked)throw Error("Managed URL disabled, but direct requests have not been confirmed blocked. Keep the access flag off.");
await playbackCheck(before);
const after=await inventory();
if(JSON.stringify(before)!==JSON.stringify(after))throw Error("Legacy inventory changed during verification; do not enable flag yet");
console.log("Legacy video bucket verified private. Objects unchanged:",before.length);
