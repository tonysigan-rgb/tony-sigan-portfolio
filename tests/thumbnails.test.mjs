import test from "node:test";
import assert from "node:assert/strict";
import { registerHooks } from "node:module";
registerHooks({resolve(specifier,context,next){if(specifier==="cloudflare:workers")return {url:"data:text/javascript,export class DurableObject {}",shortCircuit:true};return next(specifier,context);}});
const {default:worker}=await import("../cloudflare/studio-worker.js");
const {thumbnailJobs,studioThumbnail,publicThumbnail,thumbKey}=await import("../cloudflare/thumbnails.js");
const {episodeStorageKey}=await import("../cloudflare/studio-cms.js");
const jpg=Uint8Array.of(255,216,255,224,0,255,217);
class Bucket{
 constructor(){this.map=new Map()}
 async head(k){const v=this.map.get(k);return v?{...v,body:undefined}:null}
 async get(k,opt){const v=this.map.get(k);if(!v)return null;const range=opt?.range;return {...v,body:range?v.body.slice(range.offset,range.offset+range.length):v.body}}
 async list({prefix}){return {objects:[...this.map.values()].filter(o=>o.key.startsWith(prefix)),truncated:false}}
 async put(key,body,opt={}){this.map.set(key,{key,size:body.length,etag:"v"+(this.map.get(key)?.etag||"0"),body,customMetadata:opt.customMetadata||{}})}
}
function setup(){
 const catalog={ps:{count:40,episodeInfo:{8:{release:"2020-01-01"},9:{release:"2099-01-01"}}},"i-dont-want-to-live-yet":{count:2,episodeInfo:{}}};
 const env={VIDEOS:new Bucket(),PAID_VIDEOS:new Bucket(),ADMIN_USER:"creator",ADMIN_PASSWORD:"long-test-password",LOGIN_LIMITER:{limit:async()=>({success:true})},CMS:{idFromName:()=>1,get:()=>({fetch:async url=>Response.json(catalog)})}};
 return {env,catalog};
}
test("detects uploads in all series; private copy wins and replacements are reprocessed",async()=>{
 const {env}=setup(),ps=episodeStorageKey("ps",8),other=episodeStorageKey("i-dont-want-to-live-yet",1);
 await env.VIDEOS.put(ps,new Uint8Array(9));await env.PAID_VIDEOS.put(ps,new Uint8Array(10));await env.PAID_VIDEOS.put(other,new Uint8Array(4));
 let jobs=await thumbnailJobs(env);assert.equal(jobs.length,2);assert.equal(jobs[0].ep,8);assert.match(jobs[0].source,/^private:/);
 await env.PAID_VIDEOS.put(thumbKey("ps",8),jpg,{customMetadata:{source:jobs[0].source}});
 assert.equal((await thumbnailJobs(env)).length,1);await env.PAID_VIDEOS.put(ps,new Uint8Array(11));assert.equal((await thumbnailJobs(env)).length,2);
});
test("anonymous requests cannot read source videos or write images; released thumbnail only",async()=>{
 const {env}=setup();await env.PAID_VIDEOS.put(episodeStorageKey("ps",8),new Uint8Array(10));await env.PAID_VIDEOS.put(episodeStorageKey("ps",9),new Uint8Array(10));
 let r=await worker.fetch(new Request("https://studio.test/studio/thumbnail-jobs"),env);assert.equal(r.status,401);
 const jobs=await thumbnailJobs(env),job=jobs.find(j=>j.ep===8);
 const req=new Request("https://studio.test/studio/thumbnail?series=ps&ep=8&source="+encodeURIComponent(job.source),{method:"POST",headers:{"Content-Length":String(jpg.length),"Content-Type":"image/jpeg"},body:jpg});
 assert.equal((await studioThumbnail(req.clone(),env)).status,403);
 assert.equal((await studioThumbnail(req,env,{writeAuthorized:true})).status,204);
 r=await publicThumbnail(new Request("https://studio.test/api/thumbnail?series=ps&ep=8"),env);assert.equal(r.status,200);assert.equal(r.headers.get("Content-Type"),"image/jpeg");
 const future=jobs.find(j=>j.ep===9);await env.PAID_VIDEOS.put(thumbKey("ps",9),jpg,{customMetadata:{source:future.source}});
 assert.equal((await publicThumbnail(new Request("https://studio.test/api/thumbnail?series=ps&ep=9"),env)).status,404);
 assert.equal((await worker.fetch(new Request("https://studio.test/studio/thumbnail-source?series=ps&ep=8&source="+encodeURIComponent(job.source)),env)).status,401);
});
