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
 assert.match(html,/href="https:\/\/pluffyminis\.tonysiganlapok\.com\/"/);
 assert.deepEqual([...html.matchAll(/href="(https:\/\/tonysigan-rgb\.github\.io\/[^"]+)"/g)].map(m=>m[1]),["https://tonysigan-rgb.github.io/tony-sigan-portfolio/app.html#/"]); // The explicit backup switch is the only legacy website destination.
 const realFetch=globalThis.fetch;globalThis.fetch=async()=>Response.json({tree:[],truncated:false});
 try{
  const detail=await (await get("/?series=ps&edit=8")).text();
  for(const view of ["series-settings","cms","teasers","inventory"])assert.ok(detail.includes('data-studio-view="'+view+'"'),view);
  for(const action of ["/cms/profile","/cms/profile/publish","/cms/save","/cms/teaser"])assert.ok(detail.includes('action="'+action+'"'),action);
  assert.match(detail,/name="episode" value="8"/);
  assert.match(detail,/name="episode_access"/);
  assert.match(detail,/name="release"/);
  assert.doesNotMatch(detail,/href="https:\/\/tonysigan-rgb\.github\.io\//);
  assert.match(detail,/href="https:\/\/pluffyminis\.tonysiganlapok\.com\//);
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
 const markup=await home.text();assert.match(markup,/role="switch" aria-label="Primary website live" aria-checked="false"/);
 assert.equal((await worker.fetch(request("/api/paid-availability"),env)).status,200);
 assert.equal((await change("1",token)).status,303);
 assert.equal((await (await status()).json()).live,true);
 const on=await worker.fetch(request("/",{headers:{Cookie:cookie}}),env);
 assert.match(await on.text(),/role="switch" aria-label="Primary website live" aria-checked="true"/);
});

test("primary and GitHub backup switches are independent; active fallback remains usable",async()=>{
 const primary="https://pluffyminis.tonysiganlapok.com",backup="https://tonysigan-rgb.github.io";
 const headers={Cookie:cookie,"Content-Type":"application/x-www-form-urlencoded",Origin:"https://studio.test"};
 const token=(await (await worker.fetch(request("/csrf",{headers:{Cookie:cookie}}),env)).json()).csrf;
 const change=(site,live)=>worker.fetch(request("/cms/site-status",{method:"POST",headers,body:new URLSearchParams({site,live,csrf:token})}),env);
 const status=async(origin,query="")=>(await (await worker.fetch(request("/api/site-status"+query,{headers:origin?{Origin:origin}:{}}),env)).json());
 const media=async(origin,query="")=>worker.fetch(request("/api/free-video?ep=1"+query,{headers:origin?{Origin:origin}:{}}),env);
 try{
  assert.equal((await change("backup","0")).status,303);assert.equal((await status(primary)).live,true);assert.equal((await status(backup)).live,false);
  assert.equal((await status(backup,"?details=1")).alternateUrl,primary+"/");
  assert.equal((await media(backup)).status,503);assert.notEqual((await media(primary)).status,503);
  assert.equal((await change("backup","1")).status,303);assert.equal((await change("primary","0")).status,303);
  assert.equal((await status(primary)).live,false);assert.equal((await status(backup)).live,true);
  assert.equal((await status(undefined,"?site=primary")).live,false);assert.equal((await status(undefined,"?site=backup")).live,true);
  assert.match((await status(primary,"?details=1")).alternateUrl,/github\.io/);
  assert.equal((await media(primary,"&site=backup")).status,503);
  assert.equal((await media(undefined,"&site=primary")).status,503);assert.notEqual((await media(undefined,"&site=backup")).status,503);
  const home=await (await worker.fetch(request("/",{headers:{Cookie:cookie}}),env)).text();
  assert.match(home,/aria-label="Primary website live" aria-checked="false"/);assert.match(home,/aria-label="GitHub backup live" aria-checked="true"/);
 }finally{await change("primary","1");await change("backup","1");}
});

test("festive theme is durable, defaults to New Year, and is exclusive of the maintenance controls",async()=>{
 const original="https://pluffyminis.tonysiganlapok.com";
 const get=async(origin=original)=>worker.fetch(request("/api/festive-theme",{headers:{Origin:origin}}),env);
 const check=async(expected)=>{
   const response=await get();
   assert.equal(response.status,200);assert.equal(response.headers.get("Access-Control-Allow-Origin"),original);
   assert.match(response.headers.get("Cache-Control"),/no-store/);
   assert.deepEqual(await response.json(),{theme:expected});
 };
 const headers={Cookie:cookie,"Content-Type":"application/x-www-form-urlencoded",Origin:"https://studio.test"};
 const change=(theme,csrf,opts={})=>worker.fetch(request("/cms/festive-theme",{method:"POST",headers:{...headers,...opts},body:new URLSearchParams({theme,csrf})}),env);
 const token=(await (await worker.fetch(request("/csrf",{headers:{Cookie:cookie}}),env)).json()).csrf;
 await check("new-year");
 assert.equal((await change("off",token,{Cookie:""})).status,401);
 assert.equal((await change("off","invalid")).status,403);
 assert.equal((await change("off",token,{Origin:"https://other.test"})).status,403);
 assert.equal((await change("other",token)).status,400);
 assert.equal((await worker.fetch(request("/api/festive-theme",{method:"POST"}),env)).status,405);
 await check("new-year");
 for(const theme of ["christmas","off","new-year"]){
  const result=await change(theme,token);assert.equal(result.status,303);assert.match(result.headers.get("Location"),/#festive-theme$/);
  await check(theme);
  const home=await (await worker.fetch(request("/?theme=saved",{headers:{Cookie:cookie}}),env)).text();
  assert.match(home,/data-studio-view="festive-theme"/);
  assert.match(home,/Festive theme saved/);
  assert.ok(home.includes('name="theme" value="'+theme+'" aria-pressed="true"'));
  assert.deepEqual(await (await worker.fetch(request("/api/site-status"),env)).json(),{live:true});
 }
 assert.equal((await get("https://tonysigan-rgb.github.io")).headers.get("Access-Control-Allow-Origin"),"https://tonysigan-rgb.github.io");
 assert.equal((await get("https://pluffyminis.pages.dev")).headers.get("Access-Control-Allow-Origin"),"https://pluffyminis.pages.dev");
 assert.equal((await get("https://other.test")).headers.get("Access-Control-Allow-Origin"),null);
});

test("public seasonal script switches cleanly, honors reduced motion and does not decorate videos", async()=>{
 const {readFileSync}=await import("node:fs"),{runInNewContext}=await import("node:vm");
 const src=readFileSync(new URL("../pluffy-christmas.js",import.meta.url),"utf8");
 for(const page of ["app","drama","pluffyminis","pluffy-watch","pluffy-explore","pluffy-albums","pluffy-account","pluffy-notifications","pluffy-login","pluffy-unlock","teaser"]){
  const html=readFileSync(new URL("../"+page+".html",import.meta.url),"utf8");
  assert.match(html,/pluffy-christmas\.js\?v=20261228-fireworks/);assert.match(html,/data-pluffy-holiday="(browse|player)"/);
 }
 function setup(mode,initial,page="viewer",now=Date.parse("2026-12-28T08:00:00+08:00")){
  const classes=new Set(),children=[],listeners={},reduce={matches:false,addEventListener(_,callback){listeners.reduce=callback}};
  let next=initial,fetchResult=true,clock=now,cleared=0;
  function elm(){return {className:"",children:[],style:{setProperty(){}},setAttribute(){},toggleAttribute(){},appendChild(x){this.children.push(x)},remove(){const i=children.indexOf(this);if(i>=0)children.splice(i,1)}}}
  const body={dataset:{pluffyHoliday:mode},appendChild(x){children.push(x)}};
  const anchor={before(x){children.push(x)}};
  const document={body,getElementById(id){return (page==="app"&&id==="app"||page==="web"&&id==="top")?anchor:null},documentElement:{dataset:{pluffyPage:page},classList:{toggle(c,v){if(v)classes.add(c);else classes.delete(c)}}},hidden:false,createElement:elm,addEventListener(n,f){listeners[n]=f}};
  const window={matchMedia:()=>reduce,addEventListener(n,f){listeners[n]=f}};
  const flush=()=>new Promise(resolve=>setImmediate(resolve));
  runInNewContext(src,{document,window,fetch:async()=>({ok:fetchResult,json:async()=>({theme:next})}),AbortController,Date:{parse:Date.parse,now:()=>clock},setTimeout:()=>1,clearTimeout(){},setInterval(f,ms){listeners[ms===1000?"tick":"poll"]=f;return ms},clearInterval(){cleared++}});
  return {classes,children,reduce,listeners,flush,get cleared(){return cleared},advance(t){clock=t;listeners.tick?.()},setTheme(t){next=t;listeners.poll()},fail(){fetchResult=false;listeners.poll()}};
 }
 const browse=setup("browse","new-year");await browse.flush();
 assert.deepEqual([...browse.classes],["pluffy-new-year"]);assert.equal(browse.children.length,1);
 assert.equal(browse.children[0].className,"pluffy-fireworks");assert.equal(browse.children[0].children.length,6);assert.equal(browse.children[0].children[0].children.length,16);
 browse.setTheme("christmas");await browse.flush();
 assert.deepEqual([...browse.classes],["pluffy-christmas"]);assert.equal(browse.children.length,1);
 assert.equal(browse.children[0].className,"pluffy-snow");
 browse.reduce.matches=true;browse.listeners.reduce();assert.equal(browse.children.length,0);
 browse.reduce.matches=false;browse.listeners.reduce();assert.equal(browse.children.length,1);
 browse.setTheme("off");await browse.flush();assert.equal(browse.classes.size,0);assert.equal(browse.children.length,0);
 browse.fail();await browse.flush();assert.equal(browse.children.length,0);
 const player=setup("player","new-year");await player.flush();
 assert.ok(player.classes.has("pluffy-new-year"));assert.equal(player.children.length,0);
 const app=setup("browse","new-year","app",Date.parse("2026-12-28T08:00:00+08:00"));await app.flush();
 const counter=app.children.find(x=>x.className==="pluffy-new-year-countdown");
 assert.ok(counter);assert.equal(counter.children[0].children[0].textContent,"Countdown to 2027");
 const values=()=>counter.children[1].children.map(u=>u.children[0].textContent);
 assert.deepEqual(values(),["03","16","00","00"]);
 app.advance(Date.parse("2026-12-31T23:59:59+08:00"));assert.deepEqual(values(),["00","00","00","01"]);
 app.advance(Date.parse("2027-01-01T00:00:00+08:00"));assert.deepEqual(values(),["00","00","00","00"]);
 assert.equal(counter.children[0].children[0].textContent,"Happy New Year 2027!");
 app.reduce.matches=true;app.listeners.reduce();assert.equal(app.children.length,1);assert.equal(app.children[0],counter);
 app.setTheme("off");await app.flush();assert.equal(app.children.length,0);assert.equal(app.cleared,1);
});
