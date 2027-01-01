import {test} from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {onRequest,MAINTENANCE_HTML} from "../functions/_middleware.js";
test("streaming Pages middleware returns HTTP 503 if off, passes through when on, and excludes policy pages, assets and personal portfolio",async()=>{
 const originalFetch=globalThis.fetch;
 let live=false,passed=0,read=0;
 globalThis.fetch=async url=>{read++;assert.equal(new URL(url).searchParams.get("site"),"primary");return Response.json({live});};
 const ctx=(path,host="pluffyminis.tonysiganlapok.com",method="GET")=>({
   request:new Request("https://"+host+path,{method}),
   env:{ASSETS:{fetch:async()=>new Response("<h1>Pluffyminis maintenance</h1>",{headers:{"Content-Type":"text/html"}})}},
   next:async()=>{passed++;return new Response("website");}
 });
 try{
  const paused=await onRequest(ctx("/app.html"));assert.equal(paused.status,503);assert.equal(paused.headers.get("Retry-After"),"30");assert.match(await paused.text(),/We're making a few updates/);assert.equal(passed,0);
  const head=await onRequest(ctx("/drama",undefined,"HEAD"));assert.equal(head.status,503);assert.equal(await head.text(),"");
  for(const [path,host] of [["/privacy.html"],["/terms"],["/assets/logo.png"],["/","tonysiganlapok.com"]]){
   assert.equal((await onRequest(ctx(path,host))).status,200);
  }
  const direct=await onRequest(ctx("/maintenance.html"));assert.equal(direct.status,200);assert.equal(direct.headers.get("X-Pluffy-Site-Gate"),"maintenance-document");assert.equal(await direct.text(),MAINTENANCE_HTML);
  assert.equal(MAINTENANCE_HTML,readFileSync(new URL("../maintenance.html",import.meta.url),"utf8"));
  live=true;
  const open=await onRequest(ctx("/app.html"));assert.equal(open.status,200);assert.equal(open.headers.get("X-Pluffy-Site-Gate"),"live");assert.match(open.headers.get("Cache-Control"),/no-store/);
  assert.equal(passed,5);assert.equal(read,3);
  globalThis.fetch=async()=>{throw new Error("temporary unavailable");};
  assert.equal((await onRequest(ctx("/app.html"))).status,503);
 }finally{globalThis.fetch=originalFetch;}
});
test("all streaming entry pages load the maintenance guard and the maintenance screen auto-checks",()=>{
 const pages=["app.html","drama.html","pluffy-account.html","pluffy-albums.html","pluffy-explore.html","pluffy-login.html","pluffy-notifications.html","pluffy-unlock.html","pluffy-watch.html","pluffyminis.html","teaser.html"];
 for(const page of pages)assert.match(readFileSync(new URL("../"+page,import.meta.url),"utf8"),/<head><script src="pluffy-maintenance\.js\?v=/,page);
 const guard=readFileSync(new URL("../pluffy-maintenance.js",import.meta.url),"utf8");
 assert.doesNotThrow(()=>new Function(guard));assert.match(guard,/setInterval\(check,15000\)/);assert.match(guard,/media\.pause\(\)/);
 const maintenance=readFileSync(new URL("../maintenance.html",import.meta.url),"utf8");
 assert.match(maintenance,/setInterval\(check,15000\)/);assert.match(maintenance,/Your account and purchases are safe/);assert.match(maintenance,/id="alternate"/);assert.match(maintenance,/details=1/);
});
