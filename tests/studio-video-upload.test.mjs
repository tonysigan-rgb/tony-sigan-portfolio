import {test} from "node:test";
import assert from "node:assert/strict";
import {registerHooks} from "node:module";
import {DatabaseSync} from "node:sqlite";
registerHooks({resolve(specifier,context,next){if(specifier==="cloudflare:workers")return {url:"data:text/javascript,export class DurableObject {}",shortCircuit:true};return next(specifier,context);}});
const {default:worker}=await import("../cloudflare/studio-worker.js");
const {PluffyCMS,episodeStorageKey}=await import("../cloudflare/studio-cms.js");
const {videoUploadScript}=await import("../cloudflare/studio-video-upload.js");
const ctx=()=>{const db=new DatabaseSync(":memory:");return {storage:{sql:{exec(sql,...args){const st=db.prepare(sql);if(st.columns().length)return {toArray:()=>st.all(...args)};st.run(...args);return {toArray:()=>[]};}}}};};
const fakeBucket=()=>{
 const objects=new Map(),uploads=new Map();
 const b={objects,uploads,list:async()=>({objects:Array.from(objects,([key,v])=>({key,...v})),truncated:false}),head:async key=>objects.get(key)||null,
  async createMultipartUpload(key,opts){const uploadId=crypto.randomUUID();uploads.set(uploadId,{key,opts,parts:new Map()});return {uploadId,abort:async()=>uploads.delete(uploadId)};},
  resumeMultipartUpload(key,id){const u=uploads.get(id);return {async uploadPart(part,b){assert.equal(key,u.key);u.parts.set(part,{size:b.byteLength,etag:"part-"+part});return {partNumber:part,etag:"part-"+part};},
    async complete(parts){assert.equal(key,u.key);assert.equal(parts.length,u.parts.size);for(const p of parts)assert.equal(u.parts.get(p.partNumber).etag,p.etag);await b.beforeComplete?.(key);const size=Array.from(u.parts.values()).reduce((s,v)=>s+v.size,0);const result={size,customMetadata:u.opts.customMetadata,httpMetadata:u.opts.httpMetadata};objects.set(key,result);uploads.delete(id);return result;},
    async abort(){uploads.delete(id);}
  };}};
 return b;
};
const origin="https://studio.test",request=(path,options)=>new Request(origin+path,options);
async function fixture(){
 const VIDEOS=fakeBucket(),PAID_VIDEOS=fakeBucket(),env={ADMIN_USER:"creator",ADMIN_PASSWORD:"long-fake-test-password",LOGIN_LIMITER:{limit:async()=>({success:true})},VIDEOS,PAID_VIDEOS};
 const cms=new PluffyCMS(ctx(),env);
 env.CMS={idFromName:()=>1,get:()=>({fetch:(url,init)=>cms.fetch(new Request(url,init))})};
 const login=await worker.fetch(request("/"),env),csrfCookie=login.headers.get("Set-Cookie").split(";")[0];
 const signIn=await worker.fetch(request("/login",{method:"POST",headers:{"Content-Type":"application/x-www-form-urlencoded",Cookie:csrfCookie},body:new URLSearchParams({csrf:csrfCookie.split("=")[1],username:env.ADMIN_USER,password:env.ADMIN_PASSWORD})}),env);
 assert.equal(signIn.status,303);const cookie=signIn.headers.get("Set-Cookie").split(";")[0];
 const token=await (await worker.fetch(request("/csrf",{headers:{Cookie:cookie}}),env)).json();
 const api=(action,ep,body,extra={},auth=true,series="ps")=>{
  const q=new URLSearchParams({series,ep,...extra});return worker.fetch(request("/studio/video-upload/"+action+"?"+q,{method:"POST",headers:auth?{Cookie:cookie,Origin:origin,"X-CSRF-Token":token.csrf}:{} ,body}),env);
 };
 return {env,cms,cookie,token:token.csrf,api,VIDEOS,PAID_VIDEOS};
}
const video=(size=16)=>{const b=new Uint8Array(size);b.set([0,0,0,12,102,116,121,112,105,115,111,109]);return b;};
const startBody=(size,access="paid")=>JSON.stringify({name:"episode.mp4",size,access});
test("video upload requires authenticated same-origin CSRF; scripts and episode upload panel are present",async()=>{
 const {env,cookie,token,api}=await fixture();
 assert.equal((await api("start",9,startBody(16),{},false)).status,401);
 const bad=await worker.fetch(request("/studio/video-upload/start?series=ps&ep=9",{method:"POST",headers:{Cookie:cookie,Origin:"https://evil.test","X-CSRF-Token":token},body:startBody(16)}),env);
 assert.equal(bad.status,403);
 const missing=await worker.fetch(request("/studio/video-upload/start?series=ps&ep=9",{method:"POST",headers:{Cookie:cookie,Origin:origin},body:startBody(16)}),env);assert.equal(missing.status,403);
 const script=await worker.fetch(request("/studio-video-upload.js"),env);assert.equal(await script.text(),videoUploadScript);assert.doesNotThrow(()=>new Function(videoUploadScript));assert.match(videoUploadScript,/Uploading .*?%/);assert.match(videoUploadScript,/updateProgress\(video.size,video.size,"complete"\)/);
 const real=globalThis.fetch;globalThis.fetch=async()=>Response.json({tree:[],truncated:false});
 try{const html=await (await worker.fetch(request("/?series=ps&edit=9",{headers:{Cookie:cookie}}),env)).text();assert.match(html,/id="video-upload-form"/);assert.match(html,/id="upload-access"/);assert.match(html,/Upload to Cloudflare/);assert.match(html,/id="video-upload-progress-wrap"/);assert.match(html,/id="video-upload-percent"/);assert.match(html,/id="video-upload-detail"/);assert.match(html,/option value="paid" selected/);}finally{globalThis.fetch=real;}
});
test("multipart upload saves selected paid policy before private media becomes visible; never overwrites",async()=>{
 const {api,cms,VIDEOS,PAID_VIDEOS}=await fixture();
 const ep=2,key=episodeStorageKey("ps",ep),n=8*1024*1024+15;
 const start=await api("start",ep,startBody(n));assert.equal(start.status,200);const j=await start.json();assert.equal(j.parts,2);
 assert.equal(cms.episodes("ps")[ep],undefined);assert.equal(await PAID_VIDEOS.head(key),null);
 assert.equal((await api("part",ep,video(15),{id:j.id,part:2})).status,409);
 assert.equal((await api("part",ep,video(16),{id:j.id,part:1})).status,400);
 assert.equal((await api("part",ep,video(j.chunkSize),{id:j.id,part:1})).status,200);
 assert.equal((await api("part",ep,video(j.chunkSize),{id:j.id,part:1})).status,200);
 assert.equal((await api("finish",ep,null,{id:j.id})).status,409);
 assert.equal((await api("part",ep,video(15),{id:j.id,part:2})).status,200);
 PAID_VIDEOS.beforeComplete=async()=>{assert.equal(cms.episodes("ps")[ep].access,"paid");assert.ok(cms.purchaseCatalog().ps.premiumEpisodes.includes(ep));assert.equal(await PAID_VIDEOS.head(key),null);};
 assert.equal((await api("finish",ep,null,{id:j.id})).status,200);
 assert.equal((await api("finish",ep,null,{id:j.id})).status,200);
 assert.equal((await PAID_VIDEOS.head(key)).size,n);assert.equal(await VIDEOS.head(key),null);
 assert.equal((await api("start",ep,startBody(16,"free"))).status,409);
 assert.equal(cms.episodes("ps")[ep].access,"paid");
});
test("free uploads preserve existing episode metadata, release date, and private storage",async()=>{
 const {api,cms,PAID_VIDEOS,VIDEOS}=await fixture();
 const ep=9,key=episodeStorageKey("ps",ep);
 await cms.fetch(new Request("https://cms.internal/save",{method:"POST",body:JSON.stringify({series:"ps",n:ep,name:"My episode",plot:"Plot",release:"2027-01-01",tracks:[],status:"upcoming",access:"paid"})}));
 const j=await (await api("start",ep,startBody(16,"free"))).json();
 assert.equal((await api("part",ep,video(),{id:j.id,part:1})).status,200);
 assert.equal((await api("finish",ep,null,{id:j.id})).status,200);
 const d=cms.episodes("ps")[ep];assert.equal(d.name,"My episode");assert.equal(d.release,"2027-01-01");assert.equal(d.status,"upcoming");assert.equal(d.access,"free");
 assert.ok(!cms.purchaseCatalog().ps.premiumEpisodes.includes(ep));assert.ok(await PAID_VIDEOS.head(key));assert.equal(await VIDEOS.head(key),null);
});
test("invalid files, out-of-plan episodes, public copies, and aborted uploads cannot create playable videos",async()=>{
 const {api,cms,PAID_VIDEOS,VIDEOS}=await fixture(),key=episodeStorageKey("ps",10);
 assert.equal((await api("start",41,startBody(16))).status,400);
 assert.equal((await api("start",1,startBody(16),{},true,"i-dont-want-to-live-yet")).status,400);
 assert.equal((await api("start",10,startBody(2147483649))).status,400);
 VIDEOS.objects.set(key,{size:123});assert.equal((await api("start",10,startBody(16))).status,409);VIDEOS.objects.delete(key);
 const j=await (await api("start",10,startBody(16))).json();
 assert.equal((await api("start",10,startBody(16))).status,409);
 assert.equal((await api("part",10,new Uint8Array(16),{id:j.id,part:1})).status,400);
 assert.equal((await api("abort",10,null,{id:j.id})).status,200);
 assert.equal(await PAID_VIDEOS.head(key),null);assert.equal(PAID_VIDEOS.uploads.size,0);assert.equal(cms.episodes("ps")[10],undefined);
 assert.equal((await api("finish",10,null,{id:j.id})).status,404);
});
test("other series use the series-specific private R2 key and preserve planned access",async()=>{
 const {api,cms,PAID_VIDEOS}=await fixture(),series="i-dont-want-to-live-yet",ep=1,key=episodeStorageKey(series,ep);
 await cms.fetch(new Request("https://cms.internal/series/save",{method:"POST",body:JSON.stringify({series,count:2,status:"upcoming"})}));
 const r=await api("start",ep,startBody(16,"paid"),{},true,series);assert.equal(r.status,200);const j=await r.json();
 assert.equal((await api("part",ep,video(),{id:j.id,part:1},true,series)).status,200);
 assert.equal((await api("finish",ep,null,{id:j.id},true,series)).status,200);
 assert.equal(cms.episodes(series)[ep].access,"paid");assert.ok(await PAID_VIDEOS.head(key));assert.equal(await PAID_VIDEOS.head(episodeStorageKey("ps",ep)),null);
});
test("upload selector supports explicit guest and login access independently of the episode number",async()=>{
 const {api,cms,PAID_VIDEOS}=await fixture();
 for(const [ep,mode] of [[11,"guest"],[1,"login"]]){
 const j=await (await api("start",ep,startBody(16,mode))).json();
 assert.equal((await api("part",ep,video(),{id:j.id,part:1})).status,200);
 assert.equal((await api("finish",ep,null,{id:j.id})).status,200);
 assert.equal(cms.episodes("ps")[ep].access,mode);
 assert.ok(await PAID_VIDEOS.head(episodeStorageKey("ps",ep)));
 }
 const cfg=cms.purchaseCatalog().ps;assert.ok(!cfg.premiumEpisodes.includes(11));assert.ok(!cfg.loginEpisodes.includes(11));assert.ok(cfg.loginEpisodes.includes(1));
});
