import { test } from "node:test";
import assert from "node:assert/strict";
import { registerHooks } from "node:module";
import { DatabaseSync } from "node:sqlite";
registerHooks({resolve(specifier,context,next){if(specifier==="cloudflare:workers")return {url:"data:text/javascript,export class DurableObject {}",shortCircuit:true};return next(specifier,context);}});
const {default:worker}=await import("../cloudflare/studio-worker.js");
const {PluffyCMS}=await import("../cloudflare/studio-cms.js");
const {studioOverview,studioLayoutScript}=await import("../cloudflare/studio-layout.js");
const ctx=()=>{const db=new DatabaseSync(":memory:");return {storage:{sql:{exec(sql,...args){const st=db.prepare(sql);if(st.columns().length)return {toArray:()=>st.all(...args)};st.run(...args);return {toArray:()=>[]};}}}};};
const data={from:"2026-12-15",to:"2026-12-21",visits:12,players:10,viewers:8,views:15,episodes:[{ep:1,views:15}],sources:[],daily:[{day:"2026-12-21",visits:12,viewers:8}]};
const bucket={list:async()=>({objects:[],truncated:false}),head:async()=>null};
const env={ADMIN_USER:"creator",ADMIN_PASSWORD:"long-fake-test-password",LOGIN_LIMITER:{limit:async()=>({success:true})},VIDEOS:bucket,PAID_VIDEOS:bucket,AUDIENCE:{idFromName:()=>1,get:()=>({fetch:async()=>Response.json(data)})}};
const cms=new PluffyCMS(ctx(),{});
env.CMS={idFromName:()=>1,get:()=>({fetch:(url,init)=>cms.fetch(new Request(url,init))})};
const request=(path,options)=>new Request("https://studio.test"+path,options);
let cookie;
test("private layout keeps Studio login, CMS routes, and complete controls",async()=>{
 const login=await worker.fetch(request("/"),env),loginText=await login.text();
 assert.match(loginText,/Sign in to manage your series/);
 assert.doesNotMatch(loginText,/data-studio-mode/);
 const csrf=login.headers.get("Set-Cookie").split(";")[0],token=csrf.split("=")[1];
 const signIn=await worker.fetch(request("/login",{method:"POST",headers:{"Content-Type":"application/x-www-form-urlencoded","Cookie":csrf},body:new URLSearchParams({csrf:token,username:env.ADMIN_USER,password:env.ADMIN_PASSWORD})}),env);
 assert.equal(signIn.status,303);cookie=signIn.headers.get("Set-Cookie").split(";")[0];
 const get=async path=>worker.fetch(request(path,{headers:{Cookie:cookie}}),env);
 const home=await get("/?days=7"),html=await home.text();
 assert.match(home.headers.get("Content-Security-Policy"),/script-src 'self'/);
 for(const view of ["overview","series","audience","reactions","monetisation","site-status","tools"])assert.ok(html.includes('data-studio-view="'+view+'"'),view);
 assert.match(html,/data-studio-mode="home"/);
 assert.match(html,/action="\/logout"/);
 assert.match(html,/name="csrf" value="[a-f0-9]{64}"/);
 assert.match(html,/href="\/#overview"/);
 const realFetch=globalThis.fetch;globalThis.fetch=async()=>Response.json({tree:[],truncated:false});
 try{
  const detail=await (await get("/?series=ps&edit=8")).text();
  for(const view of ["series-settings","cms","teasers","inventory"])assert.ok(detail.includes('data-studio-view="'+view+'"'),view);
  for(const action of ["/cms/profile","/cms/profile/publish","/cms/save","/cms/teaser"])assert.ok(detail.includes('action="'+action+'"'),action);
  assert.match(detail,/name="episode" value="8"/);
  assert.match(detail,/name="episode_access"/);
  assert.match(detail,/name="release"/);
 }finally{globalThis.fetch=realFetch;}
 const albums=await (await get("/?albums=1")).text();
 assert.match(albums,/data-studio-mode="albums"/);
 assert.match(albums,/data-studio-view="albums"/);
 const source=await worker.fetch(request("/studio-layout.js"),env);assert.equal(source.status,200);
 assert.match(source.headers.get("Content-Type"),/application\/javascript/);
 assert.doesNotThrow(()=>new Function(studioLayoutScript));assert.equal(await source.text(),studioLayoutScript);
});
test("overview data uses actual counts and treats unavailable metrics as unknown",()=>{
 const overview=studioOverview({ps:{count:40,published:true}},data,7,true);
 assert.match(overview,/>12<\/strong>/);assert.match(overview,/>15<\/strong>/);assert.match(overview,/>40<\/strong>/);
 assert.match(overview,/2026-12-21: 12 arrivals, 8 watched/);
 const unknown=studioOverview(null,null,7,false);
 assert.match(unknown,/>—<\/strong>/);assert.match(unknown,/Audience data is currently unavailable/);
});

test("site status is admin-only, durable, and does not take Studio or read-only operations offline",async()=>{
 const headers={Cookie:cookie,"Content-Type":"application/x-www-form-urlencoded",Origin:"https://studio.test"};
 const status=async()=>worker.fetch(request("/api/site-status",{headers:{Origin:"https://pluffyminis.tonysiganlapok.com"}}),env);
 const change=(live,csrf,opts={})=>worker.fetch(request("/cms/site-status",{method:"POST",headers:{...headers,...opts},body:new URLSearchParams({live,csrf})}),env);
 assert.equal((await (await status()).json()).live,true);
 const noAdmin=await change("0","not-a-token",{Cookie:""});
 assert.equal(noAdmin.status,401);assert.equal((await (await status()).json()).live,true);
 const token=(await (await worker.fetch(request("/csrf",{headers:{Cookie:cookie}}),env)).json()).csrf;
 assert.equal((await change("0","bad")).status,403);
 assert.equal((await change("0",token,{Origin:"https://other.test"})).status,403);
 assert.equal((await change("invalid",token)).status,400);
 const paused=await change("0",token);assert.equal(paused.status,303);assert.match(paused.headers.get("Location"),/#site-status$/);
 assert.equal((await (await status()).json()).live,false);
 assert.match((await status()).headers.get("Cache-Control"),/no-store/);
 for(const route of ["/api/free-video?ep=1","/api/premium-video","/api/free-watch","/api/test-video"]){
  const response=await worker.fetch(request(route,{headers:{Origin:"https://pluffyminis.tonysiganlapok.com"}}),env);
  assert.equal(response.status,503,route);assert.equal((await response.json()).maintenance,true);
 }
 const home=await worker.fetch(request("/",{headers:{Cookie:cookie}}),env);assert.equal(home.status,200);
 const markup=await home.text();assert.match(markup,/role="switch" aria-label="Website live" aria-checked="false"/);
 assert.equal((await worker.fetch(request("/api/paid-availability"),env)).status,200);
 assert.equal((await change("1",token)).status,303);
 assert.equal((await (await status()).json()).live,true);
 const on=await worker.fetch(request("/",{headers:{Cookie:cookie}}),env);
 assert.match(await on.text(),/role="switch" aria-label="Website live" aria-checked="true"/);
});
