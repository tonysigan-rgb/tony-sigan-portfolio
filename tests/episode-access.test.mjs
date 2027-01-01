import assert from 'node:assert/strict';
import { test } from 'node:test';
import { registerHooks } from 'node:module';
import { DatabaseSync } from 'node:sqlite';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';

registerHooks({resolve(specifier, context, next) {
  if(specifier==='cloudflare:workers')return {url:'data:text/javascript,export class DurableObject {}',shortCircuit:true};
  return next(specifier,context);
}});
const {PluffyCMS,episodeAccess,premiumEpisodeNumbers,saveCMS,cmsPanel,soundtrackPanel,soundtrackSeriesPanel,seriesSettingsPanel}=await import('../cloudflare/studio-cms.js');
const {isPremium,verifiedSession,freeVideo,freeWatch,signFreeTicket,validFreeTicket,paidAvailability,protectFreeEpisode}=await import('../cloudflare/payments.js');
const {PluffyViewerData}=await import('../cloudflare/viewer-features.js');

// Cloudflare SQL writes execute eagerly, including for calls without toArray().
function context(){
  const db=new DatabaseSync(':memory:');
  return {storage:{sql:{exec(sql,...args){
    const st=db.prepare(sql);
    if(st.columns().length)return {toArray:()=>st.all(...args)};
    st.run(...args);return {toArray:()=>[]};
  }}}};
}
const stub=object=>({idFromName:k=>k,get:()=>({fetch:(url,init)=>object.fetch(new Request(url,init))})});
const send=(object,path,body)=>object.fetch(new Request('https://internal'+path,{method:'POST',body:JSON.stringify(body)}));
const epKey=n=>'P.S. I Think, I Like You/ps-ep'+String(n).padStart(2,'0')+'.mp4';
const r2=(keys=[])=>({list:async()=>({objects:keys.map(key=>({key}))}),head:async key=>keys.includes(key)?{size:10}:null,get:async key=>keys.includes(key)?{body:'0123456789'}:null});
const form=(n,access)=>{const f=new FormData();for(const [k,v] of Object.entries({series:'ps',episode:String(n),episode_access:access,song_form:'1',release:'',action:'save'}))f.set(k,v);return f;};

test('defaults and noncontiguous changes are reflected in the catalog',async()=>{
  const cms=new PluffyCMS(context(),{});
  assert.deepEqual(cms.purchaseCatalog().ps.premiumEpisodes,Array.from({length:32},(_,i)=>i+9));
  assert.equal(episodeAccess('ps',5,null),'login');
  assert.equal(episodeAccess('ps',5,{access:'free'}),'login');
  assert.equal(episodeAccess('ps',5,{access:'guest'}),'free');
  assert.deepEqual(premiumEpisodeNumbers('i-dont-want-to-live-yet',5,{1:{access:'paid'},4:{access:'free'}},{free:2}),[1]);
  const env={CMS:stub(cms),VIDEOS:r2()};
  await saveCMS(form(3,'paid'),env);
  await saveCMS(form(9,'free'),env);
  const cfg=cms.purchaseCatalog().ps;
  assert.equal(isPremium(cfg,3),true);assert.equal(isPremium(cfg,9),false);
  assert.equal(cfg.premiumEpisodes.length,32);
  assert.match(cmsPanel('ps',cms.settings(),cms.episodes('ps'),3,'token'),/name="episode_access"/);
  const reset=form(3,'default');reset.set('action','reset');await saveCMS(reset,env);
  assert.equal(isPremium(cms.purchaseCatalog().ps,3),false);
});
test('public file cannot silently be converted to paid',async()=>{
  const cms=new PluffyCMS(context(),{});
  await assert.rejects(saveCMS(form(2,'paid'),{CMS:stub(cms),VIDEOS:r2([epKey(2)])}),/public video bucket/);
  assert.equal(isPremium(cms.purchaseCatalog().ps,2),false);
});
test('private video free delivery is release- and access-gated',async()=>{
  const cms=new PluffyCMS(context(),{});
  const env={CMS:stub(cms),VIDEOS:r2([epKey(1)]),PAID_VIDEOS:r2([epKey(9),epKey(10)]),PREMIUM_VIDEO_SECRET:"test-only-free-ticket-secret-0123456789"};
  await saveCMS(form(9,'free'),env);
  const ticket=await signFreeTicket(env,9,Math.floor(Date.now()/1000)+1200);
  const req=(n,t)=>new Request('https://public/api/free-video?ep='+n+(t?"&ticket="+t:""),{method:'HEAD'});
  assert.equal((await freeVideo(req(9),env)).status,403);
  assert.equal((await freeVideo(req(9,ticket),env)).status,200);
  assert.equal((await freeVideo(req(10,ticket),env)).status,403);
  assert.equal((await freeVideo(req(9,ticket.slice(0,-1)+(ticket.endsWith("a")?"b":"a")),env)).status,403);
  assert.equal((await freeVideo(req(10),env)).status,403);
  await saveCMS(form(9,'paid'),env);
  assert.equal((await freeVideo(req(9,ticket),env)).status,403);
  const f=form(10,'free');f.set('release','2099-01-01');await saveCMS(f,env);
  assert.equal((await freeVideo(req(10),env)).status,403);
  const a=await (await paidAvailability(new Request('https://public/api/paid-availability'),env)).json();
  assert.equal(a.publicEpisodes[1],true);assert.equal(a.episodes[10].released,false);
});
test('legacy Stripe grants remain valid; new version permits any valid premium episode',()=>{
  const uid='a'.repeat(64);
  const s={id:'cs_test_12345678901234567890',object:'checkout.session',livemode:false,mode:'payment',status:'complete',payment_status:'paid',currency:'usd',customer:'cus_123456789',client_reference_id:uid,amount_total:99,metadata:{app:'pluffyminis-sandbox-v3',uid,series:'ps',plan:'episode',ep:'19'}};
  assert.equal(verifiedSession(s,uid).ep,19);
  s.metadata.ep='3';assert.equal(verifiedSession(s,uid),null);
  s.metadata.app='pluffyminis-sandbox-v4';assert.equal(verifiedSession(s,uid).ep,3);
  s.livemode=true;assert.equal(verifiedSession(s,uid),null);
});

test('purchase records remain independent across series and prevent duplicate payment',async()=>{
  const account=new PluffyViewerData(context(),{}),customer='cus_123456789';
  const call=async body=>{const r=await send(account,'/purchases',body);assert.equal(r.status,200);return r.json();};
  const c=await call({action:'customer',email:'viewer@example.test'});
  await call({action:'customer_record',order:c.order,id:customer});
  const buy=async (seriesKey,plan,ep,suffix)=>{
    const data={seriesKey,plan,ep,customer},id='cs_test_1234567890'+suffix;
    const o=await call({action:'reserve',...data});
    await call({action:'record',...data,order:o.order,id});
    return call({action:'fulfill',...data,id,amount:plan==='series'?699:99});
  };
  await buy('ps','episode',3,'01');
  await buy('i-dont-want-to-live-yet','series',0,'02');
  const s=await call({action:'status'});
  assert.deepEqual(s.purchases.ps,{series:false,episodes:[3]});
  assert.deepEqual(s.purchases['i-dont-want-to-live-yet'],{series:true,episodes:[]});
  assert.equal((await call({action:'reserve',seriesKey:'ps',plan:'episode',ep:3,customer})).owned,true);
});
test('public player uses dynamic policy, not the old eight-episode boundary',async()=>{
  const mockData={catalog:{ps:{count:40,free:8,enabled:true,premiumEpisodes:[3,10]}},episodes:{9:{uploaded:true,released:true},10:{uploaded:true,released:true}},publicEpisodes:{1:true,3:true}};
  const memory={getItem:()=>null,setItem:()=>{}};
  const context={window:{},localStorage:memory,sessionStorage:memory,location:{pathname:'/app.html'},fetch:async url=>url.includes('paid-availability')?Response.json(mockData):url.includes('/api/cms')?Response.json({}):new Response(null,{status:404}),AbortController,AbortSignal,setTimeout,clearTimeout,Date,URL,URLSearchParams,console};
  runInNewContext(readFileSync(new URL('../pluffy-data.js',import.meta.url),'utf8'),context);
  const P=context.window.PLUFFY;
  await new Promise(ok=>P.whenReady(ok));
  assert.equal(P.episodes[2].paid,true);assert.equal(P.fileUrl(2),'');
  assert.equal(P.episodes[8].paid,false);assert.equal(P.fileUrl(8),"");assert.equal(P.requiresLogin("ps",9),true);assert.equal(P.episodes[8].uploaded,true);
  assert.equal(P.episodes[9].paid,true);assert.equal(P.fileUrl(9),'');
  assert.match(P.fileUrl(0),/free-video\?ep=1$/);
});

test('free playback tickets require active verified viewer session, and cannot unlock paid or unreleased episodes',async()=>{
 const cms=new PluffyCMS(context(),{}),account=new PluffyViewerData(context(),{}),uid="a".repeat(64),token="b".repeat(64);
 const hash=Buffer.from(await crypto.subtle.digest("SHA-256",new TextEncoder().encode("pluffy-session-v1:"+token))).toString("hex");
 await send(account,"/session",{action:"create",hash,email:"viewer@example.test"});
 const env={CMS:stub(cms),VIEWER_DATA:stub(account),VIDEOS:r2([epKey(1),epKey(4)]),PAID_VIDEOS:r2([epKey(5),epKey(9)]),PREMIUM_VIDEO_SECRET:"test-only-free-ticket-secret-0123456789"};
 const f=form(5,"free");f.set("release","2099-01-01");await saveCMS(f,env);
 const request=(token,origin="https://pluffyminis.tonysiganlapok.com")=>new Request("https://worker/api/free-watch",{method:"POST",headers:{"Origin":origin,...(token?{"Authorization":"Bearer "+token}:{})},body:"{}"});
 const playback=ep=>new Request("https://worker/api/free-video?ep="+ep,{method:"HEAD"});
 assert.equal((await freeVideo(playback(1),env)).status,200);
 assert.equal((await freeVideo(playback(4),env)).status,403);
 assert.equal((await freeWatch(request(null),env)).status,401);
 assert.equal((await freeWatch(request("pv1."+uid+"."+token,"https://wrong.example"),env)).status,403);
 const res=await freeWatch(request("pv1."+uid+"."+token),env);assert.equal(res.status,200);
 const data=await res.json();assert.deepEqual(Object.keys(data.urls),["4"]);
 assert.equal((await freeVideo(new Request(data.urls[4],{method:"HEAD"}),env)).status,200);
 const expired=await signFreeTicket(env,4,Math.floor(Date.now()/1000)-2);
 assert.equal(await validFreeTicket(env,4,expired),false);
 await send(account,"/session",{action:"revoke",hash});
 assert.equal((await freeWatch(request("pv1."+uid+"."+token),env)).status,401);
});
test('migration deletes public video only after matching verified private bytes',async()=>{
 // Test the private-copy verification branch without needing the Workers FixedLengthStream.
 const descriptor=Object.getOwnPropertyDescriptor(crypto,"DigestStream");
 Object.defineProperty(crypto,"DigestStream",{configurable:true,value:class extends WritableStream{
  constructor(){let chunks=[],done;const digest=new Promise(resolve=>done=resolve);super({write(chunk){chunks.push(Buffer.from(chunk));},async close(){done(await crypto.subtle.digest("SHA-256",Buffer.concat(chunks)));}});this.digest=digest;}
 }});
 try{
  let deleted=false;const name=epKey(4),bytes="video bytes";
  const object=(body,text=bytes)=>({size:Buffer.byteLength(text),etag:"a",version:"1",body:body?new Response(text).body:undefined});
  const env={VIDEOS:{get:async()=>deleted?null:object(true),head:async()=>deleted?null:object(false),delete:async key=>{assert.equal(key,name);deleted=true;}},PAID_VIDEOS:{head:async()=>object(false,"wrong bytes"),get:async()=>object(true,"wrong bytes")}};
  await assert.rejects(protectFreeEpisode(env,4),/does not match/);
  assert.equal(deleted,false);
  env.PAID_VIDEOS={head:async()=>object(false),get:async()=>object(true)};
  assert.equal(await protectFreeEpisode(env,4),"Verified private copy; public file removed.");
  assert.equal(deleted,true);
 }finally{if(descriptor)Object.defineProperty(crypto,"DigestStream",descriptor);else delete crypto.DigestStream;}
});

test('login page and player use existing Google account session, with no forced YouTube subscription',()=>{
 const player=readFileSync(new URL('../drama.html',import.meta.url),'utf8');
 const login=readFileSync(new URL('../pluffy-login.html',import.meta.url),'utf8');
 const script=readFileSync(new URL('../pluffy-login.js',import.meta.url),'utf8');
 assert.match(player,/AUTH.request\("free-watch"/);
 assert.match(player,/location.replace\(loginURL\(current\)\)/);
 assert.doesNotMatch(player,/youtube\.force-ssl|subscriptions\?part|pluffy-sub-until|subscribeAndWatch/);
 assert.match(login,/Subscribe on YouTube<\/a> \(optional\)/);
 assert.match(login,/pluffy-auth.js/);
 assert.match(script,/A.mount/);
 assert.match(script,/A.restore/);
 assert.doesNotThrow(()=>new Function(script));
});

test('availability retries after a failed request; live policy controls playback',async()=>{
  const data={catalog:{ps:{count:40,free:8,premiumEpisodes:Array.from({length:32},(_,i)=>i+9)}},episodes:{},publicEpisodes:Object.fromEntries(Array.from({length:7},(_,i)=>[i+1,true]))};
  const memory=new Map(),storage={getItem:k=>memory.get(k)||null,setItem:(k,v)=>memory.set(k,v)};
  const script=readFileSync(new URL('../pluffy-data.js',import.meta.url),'utf8');
  const init=async fetch=>{
    const context={window:{},localStorage:storage,sessionStorage:storage,location:{pathname:'/app.html'},fetch,AbortController,setTimeout,clearTimeout,Date,URL,URLSearchParams,console};
    runInNewContext(script,context);
    const P=context.window.PLUFFY;await new Promise(ok=>P.whenReady(ok));return P;
  };
  let attempts=0;
  const live=await init(async url=>{
    if(url.includes('paid-availability'))return ++attempts===1?new Response(null,{status:503}):Response.json(data);
    if(url.includes('/api/cms'))return Response.json({});
    assert.fail('Current availability includes public files; no separate HEAD needed');
  });
  assert.equal(attempts,2);assert.equal(live.accessReady,true);
  assert.equal(live.displayAvailability.filter(e=>e.out).length,7);
  assert.equal(live.episodeDisplayStatus(7).out,false);
  assert.match(live.fileUrl(0),/free-video\?ep=1$/);
  assert.equal(live.fileUrl(3),'');
  const unavailable=async url=>url.includes('/api/cms')?Response.json({}):new Response(null,{status:503});
  const cached=await init(unavailable);
  assert.equal(cached.accessReady,false);
  assert.equal(cached.displayAvailability.filter(e=>e.out).length,7);
  assert.equal(cached.episodes.filter(e=>e.uploaded).length,0);
  assert.equal(cached.fileUrl(0),'');
  assert.equal(cached.fileUrl(3),'');
  memory.clear();
  const noSnapshot=await init(unavailable);
  assert.equal(noSnapshot.accessReady,false);
  assert.equal(noSnapshot.displayAvailability,null);
  assert.equal(noSnapshot.episodeDisplayStatus(0),null);
});

test("shared episode entry routes all series and future keys through the correct account gate",()=>{
 const source=readFileSync(new URL("../pluffy-access.js",import.meta.url),"utf8");assert.ok(readFileSync(new URL("../pluffy-auth.js",import.meta.url),"utf8").endsWith(source));
 let signed=false;
 const window={PLUFFY_AUTH:{hasSession:()=>signed}};
 runInNewContext(source,{window,URLSearchParams,Number});
 const A=window.PLUFFY_ACCESS;
 for(const key of ["ps","i-dont-want-to-live-yet","s-"+"a".repeat(32)]){
  signed=false;
  for(let n=1;n<=3;n++)assert.match(A.episodeURL(key,n),key==="ps"?/^drama\.html\?/:/^pluffy-watch\.html\?/);
  for(let n=4;n<=8;n++)assert.match(A.episodeURL(key,n),/^pluffy-watch\.html\?/);
  const url=A.episodeURL(key,9,{paid:true,play:true});assert.match(url,/^pluffy-watch\.html\?/);
  assert.equal(new URL(url,"https://site/").searchParams.get("series"),key);
  signed=true;
  for(let n=1;n<=8;n++)assert.match(A.episodeURL(key,n),key==="ps"?/^drama\.html\?/:/^pluffy-watch\.html\?/);
  assert.match(A.episodeURL(key,9,{paid:true}),/^pluffy-watch\.html\?/);
  signed=false;assert.match(A.episodeURL(key,2,{paid:true}),/^pluffy-watch\.html\?/);
 }
 assert.equal(A.episodeURL("invalid",4),"app.html#/");
});

test("legacy watch deep links route to the unified viewer and retain the episode identity",()=>{
 const script=readFileSync(new URL("../pluffy-unlock.js",import.meta.url),"utf8");
 for(const key of ["ps","i-dont-want-to-live-yet","s-"+"b".repeat(32)]){
  let redirect="";
  const query="?watch=1&login=1&series="+key+"&ep=9&app=1&at=42&play=1";
  runInNewContext(script,{window:{PLUFFY_AUTH:{}},location:{search:query,href:"https://site/pluffy-unlock.html"+query,replace:url=>{redirect=url;}},URL,URLSearchParams});
  const url=new URL(redirect);
  assert.equal(url.pathname,"/pluffy-watch.html");
  assert.equal(url.searchParams.get("series"),key);
  assert.equal(url.searchParams.get("ep"),"9");
  assert.equal(url.searchParams.get("at"),"42");
  assert.equal(url.searchParams.get("play"),"1");
  assert.equal(url.searchParams.get("watch"),null);
  assert.equal(url.searchParams.get("login"),null);
 }
});

test("any episode can be Free, Login required or Paid; changing access does not remove purchase entitlements",async()=>{
 const cms=new PluffyCMS(context(),{}),env={CMS:stub(cms),VIDEOS:r2(),PAID_VIDEOS:r2([epKey(2),epKey(9)]),PREMIUM_VIDEO_SECRET:"test-only-free-ticket-secret-0123456789"};
 await saveCMS(form(2,"login"),env);
 await saveCMS(form(9,"guest"),env);
 let cfg=cms.purchaseCatalog().ps;
 assert.ok(cfg.loginEpisodes.includes(2));assert.ok(!cfg.loginEpisodes.includes(9));assert.ok(!cfg.premiumEpisodes.includes(9));
 const req=(n,t)=>new Request('https://public/api/free-video?ep='+n+(t?"&ticket="+t:""),{method:"HEAD"});
 assert.equal((await freeVideo(req(2),env)).status,403);
 const ticket=await signFreeTicket(env,2,Math.floor(Date.now()/1000)+1200);
 assert.equal(await validFreeTicket(env,2,ticket),true);
 assert.equal((await freeVideo(req(2,ticket),env)).status,200);
 assert.equal((await freeVideo(req(9),env)).status,200);
 await saveCMS(form(2,"paid"),env);
 assert.equal((await freeVideo(req(2,ticket),env)).status,403);
 assert.ok(cms.purchaseCatalog().ps.premiumEpisodes.includes(2));
 await saveCMS(form(2,"guest"),env);
 assert.equal((await freeVideo(req(2),env)).status,200);
 const html=cmsPanel("ps",cms.settings(),cms.episodes("ps"),2,"token", "", new Set([epKey(2)]));
 assert.match(html,/value="guest" selected/);assert.match(html,/value="login"/);assert.match(html,/value="paid"/);
});

test("switch legacy episode access repeatedly without copying, deleting, or overwriting a video",async()=>{
 const cms=new PluffyCMS(context(),{}),keys=[epKey(1),epKey(3)];
 const forbidden=()=>assert.fail("Access settings must not write any R2 object");
 const VIDEOS={...r2(keys),put:forbidden,delete:forbidden},PAID_VIDEOS={...r2([]),put:forbidden,delete:forbidden};
 const env={CMS:stub(cms),VIDEOS,PAID_VIDEOS,PREMIUM_VIDEO_SECRET:"test-only-free-ticket-secret-0123456789"};
 await assert.rejects(saveCMS(form(1,"paid"),env),/Direct public access must be disabled/);
 env.LEGACY_VIDEO_BUCKET_PRIVATE="1";
 const req=(n,t)=>new Request("https://example/api/free-video?ep="+n+(t?"&ticket="+t:""),{method:"HEAD"});
 for(const n of [1,3]){
  await saveCMS(form(n,"guest"),env);assert.equal((await freeVideo(req(n),env)).status,200);
  await saveCMS(form(n,"login"),env);assert.equal((await freeVideo(req(n),env)).status,403);
  const ticket=await signFreeTicket(env,n,Math.floor(Date.now()/1000)+1200);
  assert.equal((await freeVideo(req(n,ticket),env)).status,200);
  await saveCMS(form(n,"paid"),env);assert.equal((await freeVideo(req(n,ticket),env)).status,403);
  await saveCMS(form(n,"guest"),env);assert.equal((await freeVideo(req(n),env)).status,200);
 }
 assert.deepEqual((await VIDEOS.list()).objects.map(o=>o.key),keys);
 assert.equal((await PAID_VIDEOS.list()).objects.length,0);
 const result=await (await paidAvailability(new Request("https://example/api/paid-availability"),env)).json();
 assert.equal(result.episodes[1].uploaded,true);assert.equal(result.episodes[3].released,true);
});

test("viewer UI honors login on early episodes and guest playback on later episodes",async()=>{
 const mockData={catalog:{ps:{count:40,free:8,premiumEpisodes:[3,10],loginEpisodes:[2]}},episodes:{2:{uploaded:true,released:true},9:{uploaded:true,released:true}},publicEpisodes:{1:true}};
 const memory={getItem:()=>null,setItem:()=>{}},scope={window:{PLUFFY_AUTH:{hasSession:()=>false}},localStorage:memory,sessionStorage:memory,location:{pathname:"/app.html"},fetch:async url=>url.includes("paid-availability")?Response.json(mockData):url.includes("/api/cms")?Response.json({}):new Response(null,{status:404}),AbortController,AbortSignal,setTimeout,clearTimeout,Date,URL,URLSearchParams,console};
 runInNewContext(readFileSync(new URL("../pluffy-data.js",import.meta.url),"utf8"),scope);
 await new Promise(ok=>scope.window.PLUFFY.whenReady(ok));
 runInNewContext(readFileSync(new URL("../pluffy-access.js",import.meta.url),"utf8"),scope);
 const P=scope.window.PLUFFY,A=scope.window.PLUFFY_ACCESS;
 assert.equal(P.requiresLogin("ps",2),true);assert.equal(P.fileUrl(1),"");assert.equal(P.requiresLogin("ps",9),false);assert.match(P.fileUrl(8),/free-video\?ep=9/);
 assert.match(A.episodeURL("ps",2),/^pluffy-watch\.html\?/);assert.match(A.episodeURL("ps",9),/^drama\.html\?/);assert.match(A.episodeURL("ps",3),/premium=1/);
});

test('creator-edited series categories are draft-safe and flow through the public catalogue',async()=>{
 const cms=new PluffyCMS(context(),{});
 const defaults=cms.settings();
 assert.match(seriesSettingsPanel("ps",defaults,"token"),/name="category" maxlength="160" value="BL ROMCOM · SLOW-BURN"/);
 assert.match(seriesSettingsPanel("i-dont-want-to-live-yet",defaults,"token"),/value="BL · SLICE OF LIFE"/);
 const f=new FormData();
 for(const [k,v] of Object.entries({title:"Test series",synopsis:"A story",episode_count:"0",production_status:"upcoming",category:"BL · Romance · Fantasy"}))f.set(k,v);
 const {series}=await cms.saveProfile(f);
 assert.equal(cms.settings()[series].category,"BL · Romance · Fantasy");
 assert.equal(cms.publicProfiles()[series],undefined);
 assert.equal((await send(cms,"/profile/publish",{series})).status,200);
 assert.equal(cms.publicProfiles()[series].category,"BL · Romance · Fantasy");
 f.set("series",series);f.set("category",'<b>Drama</b>');
 await cms.saveProfile(f);
 assert.match(seriesSettingsPanel(series,cms.settings(),"token"),/value="&lt;b&gt;Drama&lt;\/b&gt;"/);
 assert.equal(cms.publicProfiles()[series].category,"BL · Romance · Fantasy");
 f.set("category","x".repeat(161));await assert.rejects(cms.saveProfile(f),/Text is too long/);
 f.delete("category");await cms.saveProfile(f);assert.equal(cms.settings()[series].category,"<b>Drama</b>");
 f.set("category","");await cms.saveProfile(f);
 assert.equal((await send(cms,"/profile/publish",{series})).status,200);
 assert.equal(cms.publicProfiles()[series].category,"");
 const memory={getItem:()=>null,setItem:()=>{}};
 const mock={series:{ps:{title:"PS",synopsis:"",category:"BL · Romance · Fantasy"},[series]:cms.publicProfiles()[series]}};
 const scope={window:{},localStorage:memory,sessionStorage:memory,location:{pathname:"/app.html"},fetch:async url=>url.includes('/api/cms')?Response.json(mock):Response.json({}),AbortController,AbortSignal,setTimeout,clearTimeout,Date,URL,URLSearchParams,console};
 runInNewContext(readFileSync(new URL('../pluffy-data.js',import.meta.url),'utf8'),scope);
 const P=scope.window.PLUFFY;await new Promise(ok=>P.whenReady(ok));
 const cards=P.applyCatalogue([{key:"ps",title:"Old",tags:["BL ROMCOM","SLOW-BURN"]},{key:"i-dont-want-to-live-yet",tags:["BL","SLICE OF LIFE"]}]);
 assert.equal(cards[0].category,"BL · Romance · Fantasy");
 assert.equal(cards[0].tags.join("|"),"BL|Romance|Fantasy");
 assert.deepEqual(cards[1].tags,["BL","SLICE OF LIFE"]);
 assert.equal(cards[2].category,"");assert.equal(cards[2].tags.length,0);
 for(const file of ["app.html","pluffyminis.html"])assert.match(readFileSync(new URL("../"+file,import.meta.url),"utf8"),/esc\(s\.category\?\?s\.tags/);
});

test('shared universes connect only other published series, allow new names and allow unlinking without changing categories',async()=>{
 const cms=new PluffyCMS(context(),{}),known="s-ecb0111b042e4126b5abc063a31a9cda";
 const old={title:"Nice to Meet You (Again)",synopsis:"A story",poster:"",characters:[],category:"BL · Fantasy"};
 const oldJson=JSON.stringify(old);
 cms.sql.exec("INSERT INTO series_profiles VALUES(?,?,?,?)",known,oldJson,oldJson,new Date().toISOString());
 const defaults=cms.settings();
 assert.match(seriesSettingsPanel("ps",defaults,"token"),/name="universe" list="universe-options" maxlength="100" value="P.S. Universe"/);
 assert.match(seriesSettingsPanel("i-dont-want-to-live-yet",defaults,"token"),/name="universe"[^>]*value="P.S. Universe"/);
 assert.match(seriesSettingsPanel(known,defaults,"token"),/name="universe"[^>]*value="P.S. Universe"/);
 assert.match(seriesSettingsPanel("",defaults,"token","",true),/name="universe"[^>]*value=""/);
 assert.match(seriesSettingsPanel("",defaults,"token","",true),/<option value="P.S. Universe"><\/option>/);
 assert.equal(cms.publicProfiles()[known].universe,"P.S. Universe");
 const form=new FormData();
 for(const [k,v] of Object.entries({title:"New story",synopsis:"A story",episode_count:"0",production_status:"upcoming",category:"Drama",universe:"  p.s.   universe "}))form.set(k,v);
 const {series}=await cms.saveProfile(form);
 assert.equal(cms.settings()[series].universe,"p.s. universe");
 assert.equal(cms.publicProfiles()[series],undefined);
 await send(cms,"/profile/publish",{series});
 const memory={getItem:()=>null,setItem:()=>{}};
 const mock={series:cms.publicProfiles()};
 const scope={window:{},localStorage:memory,sessionStorage:memory,location:{pathname:"/app.html"},fetch:async url=>url.includes('/api/cms')?Response.json(mock):Response.json({}),AbortController,AbortSignal,setTimeout,clearTimeout,Date,URL,URLSearchParams,console};
 runInNewContext(readFileSync(new URL('../pluffy-data.js',import.meta.url),'utf8'),scope);
 const P=scope.window.PLUFFY;await new Promise(ok=>P.whenReady(ok));
 const cards=P.applyCatalogue([{key:"ps",tags:["BL"]},{key:"i-dont-want-to-live-yet",tags:["BL"]},{key:"standalone",tags:[]}]);
 assert.equal(P.relatedSeries(cards,cards[0]).map(s=>s.key).join("|"),["i-dont-want-to-live-yet",known,series].join("|"));
 assert.equal(P.relatedSeries(cards,cards[2]).length,0);
 form.set("series",series);form.set("universe","A different universe");await cms.saveProfile(form);
 assert.equal(cms.publicProfiles()[series].universe,"p.s. universe");
 assert.match(seriesSettingsPanel("",cms.settings(),"token","",true),/<option value="A different universe"><\/option>/);
 form.set("universe","x".repeat(101));await assert.rejects(cms.saveProfile(form),/Text is too long/);
 form.set("universe",'<new "world">');await cms.saveProfile(form);
 assert.match(seriesSettingsPanel(series,cms.settings(),"token"),/value="&lt;new &quot;world&quot;&gt;"/);
 form.delete("universe");await cms.saveProfile(form);assert.equal(cms.settings()[series].universe,'<new "world">');
 form.set("universe","");await cms.saveProfile(form);await send(cms,"/profile/publish",{series});
 assert.equal(cms.publicProfiles()[series].universe,"");assert.equal(cms.publicProfiles()[series].category,"Drama");
 mock.series=cms.publicProfiles();await P.loadCMS();
 const after=P.applyCatalogue([{key:"ps",tags:[]},{key:"i-dont-want-to-live-yet",tags:[]}]);
 assert.equal(P.relatedSeries(after,after[0]).map(s=>s.key).join("|"),["i-dont-want-to-live-yet",known].join("|"));
 assert.equal(P.relatedSeries(after,after.find(s=>s.key===series)).length,0);
 const app=readFileSync(new URL("../app.html",import.meta.url),"utf8");
 assert.match(app,/More from this universe/);
 assert.match(app,/relatedSeries\(SERIES,s\)/);
 assert.equal((app.match(/\$\{related\}/g)||[]).length,3);
});

test('non-PS episodes saved in Series settings are offered to the player without republishing the profile',async()=>{
 const cms=new PluffyCMS(context(),{}),key="i-dont-want-to-live-yet";
 assert.equal(cms.purchaseCatalog()[key].count,0);
 assert.equal((await send(cms,"/series/save",{series:key,count:1,status:"ongoing"})).status,200);
 const cfg=cms.purchaseCatalog()[key];
 assert.equal(cfg.count,1,"Series settings must drive playable episode count");
 assert.equal(cfg.guestEpisodes,1);
 const object="series/i-dont-want-to-live-yet/ep01.mp4";
 const env={CMS:stub(cms),VIDEOS:r2(),PAID_VIDEOS:r2([object])};
 const response=await paidAvailability(new Request("https://example/api/paid-availability"),env);
 assert.equal(response.status,200);
 const data=await response.json();
 assert.equal(data.catalog[key].count,1);
 assert.equal(data.seriesEpisodes[key][1].uploaded,true);
 assert.equal(data.seriesEpisodes[key][1].released,true);
 assert.equal((await freeVideo(new Request("https://example/api/free-video?series="+key+"&ep=1",{method:"HEAD"}),env)).status,200);
});

test("player title logo is per-series, transparent-image-safe and published-only",async()=>{
 const cms=new PluffyCMS(context(),{});
 assert.match(cms.purchaseCatalog().ps.playerLogo,/assets\/ps-logo-white\.png$/);
 assert.equal(cms.purchaseCatalog()["i-dont-want-to-live-yet"].playerLogo,"");
 const f=new FormData();
 for(const [k,v] of Object.entries({series:"ps",title:"P.S. I Think, I Like You",synopsis:"Test",episode_count:"40",production_status:"ongoing"}))f.set(k,v);
 const png=Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAACklEQVR4nGNgAAAAAgABSK+kcQAAAABJRU5ErkJggg==","base64");
 f.set("player_logo_file",new File([png],"title.png",{type:"image/png"}));
 await cms.saveProfile(f);
 const id=cms.settings().ps.playerLogo;assert.match(id,/^m-[a-f0-9]{32}$/);
 assert.match(cms.purchaseCatalog().ps.playerLogo,/assets\/ps-logo-white\.png$/);
 const media=url=>cms.fetch(new Request("https://internal/"+url+"?id="+id));
 assert.equal((await media("public-media")).status,404);
 assert.equal((await media("media")).headers.get("content-type"),"image/png");
 assert.equal((await send(cms,"/profile/publish",{series:"ps"})).status,200);
 assert.equal(cms.purchaseCatalog().ps.playerLogo,"https://pluffy-studio.tonysigan.workers.dev/api/media/"+id);
 const served=await media("public-media");
 assert.equal(served.headers.get("content-type"),"image/png");assert.deepEqual(Buffer.from(await served.arrayBuffer()),png);
 assert.equal(cms.purchaseCatalog()["i-dont-want-to-live-yet"].playerLogo,"");
 assert.match(seriesSettingsPanel("ps",cms.settings(),"token"),/name="player_logo_file"/);
 f.delete("player_logo_file");await cms.saveProfile(f);assert.equal(cms.settings().ps.playerLogo,id);
 f.set("remove_player_logo","1");await cms.saveProfile(f);assert.equal(cms.settings().ps.playerLogo,"");
 assert.match(cms.purchaseCatalog().ps.playerLogo,/\/api\/media\/m-/);
 await send(cms,"/profile/publish",{series:"ps"});assert.equal(cms.purchaseCatalog().ps.playerLogo,"");
 assert.equal((await media("public-media")).status,404);
});
test("player title logo helper accepts only published Studio media or existing P.S. artwork",()=>{
 const scope={window:{},URL};runInNewContext(readFileSync(new URL("../pluffy-player-logo.js",import.meta.url),"utf8"),scope);
 const {logoURL}=scope.window.PLUFFY_PLAYER_LOGO;
 assert.equal(logoURL(undefined,"ps"),"assets/ps-logo-white.png");assert.equal(logoURL("","ps"),"");
 assert.equal(logoURL(undefined,"i-dont-want-to-live-yet"),"");
 const allowed="https://pluffy-studio.tonysigan.workers.dev/api/media/m-"+"a".repeat(32);
 assert.equal(logoURL(allowed,"ps"),allowed);
 assert.equal(logoURL(allowed+"?x=1","ps"),"");assert.equal(logoURL("https://example.com/logo.png","ps"),"");
});

test("series release badges only turn red for confirmed released episodes in the public catalogue",()=>{
 const scope={window:{},localStorage:{getItem:()=>null,setItem:()=>{}},sessionStorage:{getItem:()=>null,setItem:()=>{}},location:{pathname:"/app.html"},URL,URLSearchParams,Date,console};
 runInNewContext(readFileSync(new URL("../pluffy-data.js",import.meta.url),"utf8"),scope);
 const P=scope.window.PLUFFY;
 P.displayAvailability=[{out:true},{out:true},{out:false,early:true}];
 P.accessReady=true;P.catalog={ps:{},published:{},upcoming:{}};
 P.seriesEpisodes={published:{1:{released:true},2:{uploaded:true,released:false}},upcoming:{1:{uploaded:true,released:false}},unpublished:{1:{released:true}}};
 const b=k=>JSON.parse(JSON.stringify(P.seriesReleaseBadge(k)));
 assert.deepEqual(b("ps"),{count:2,live:true,label:"2 EPISODES OUT NOW"});
 assert.deepEqual(b("published"),{count:1,live:true,label:"1 EPISODE OUT NOW"});
 assert.deepEqual(b("upcoming"),{count:0,live:false,label:"UPCOMING"});
 assert.deepEqual(b("unpublished"),{count:null,live:false,label:"CHECK AVAILABILITY"});
 P.seriesEpisodes.upcoming[1].released=true;
 assert.equal(b("upcoming").live,true);
 P.accessReady=false;assert.equal(b("published").live,false);
});

test("series soundtrack links stay draft-safe and update the public catalogue per series",async()=>{
 const cms=new PluffyCMS(context(),{});
 const psDefault="https://www.epidemicsound.com/playlist/73t08f4w20qjr9vem29r618nku6jr8bw/";
 assert.equal(cms.purchaseCatalog().ps.soundtrackPlaylist,psDefault);
 assert.equal(cms.purchaseCatalog()["i-dont-want-to-live-yet"].soundtrackPlaylist,"");
 const form=new FormData();for(const [k,v] of Object.entries({title:"Test soundtrack series",synopsis:"Test",episode_count:"3",production_status:"upcoming",soundtrack_playlist:"https://www.epidemicsound.com/playlist/series-test-one/"}))form.set(k,v);
 const {series}=await cms.saveProfile(form);
 assert.equal(cms.purchaseCatalog()[series],undefined);
 assert.equal(cms.settings()[series].soundtrackPlaylist,"https://www.epidemicsound.com/playlist/series-test-one/");
 await send(cms,"/profile/publish",{series});assert.equal(cms.purchaseCatalog()[series].soundtrackPlaylist,"https://www.epidemicsound.com/playlist/series-test-one/");
 form.set("series",series);form.set("soundtrack_playlist","https://www.epidemicsound.com/playlist/series-test-two/");await cms.saveProfile(form);
 assert.equal(cms.purchaseCatalog()[series].soundtrackPlaylist,"https://www.epidemicsound.com/playlist/series-test-one/");
 await send(cms,"/profile/publish",{series});assert.equal(cms.purchaseCatalog()[series].soundtrackPlaylist,"https://www.epidemicsound.com/playlist/series-test-two/");
 assert.equal(cms.purchaseCatalog().ps.soundtrackPlaylist,psDefault);
 assert.match(seriesSettingsPanel(series,cms.settings(),"token"),/name="soundtrack_playlist"/);
 form.set("soundtrack_playlist","https://example.test/playlist/unsafe");await assert.rejects(cms.saveProfile(form),/official Epidemic Sound playlist/);
 form.set("soundtrack_playlist","https://www.epidemicsound.com/music/tracks/individual-song/");await assert.rejects(cms.saveProfile(form),/official Epidemic Sound playlist/);
 form.set("soundtrack_playlist","");await cms.saveProfile(form);await send(cms,"/profile/publish",{series});assert.equal(cms.purchaseCatalog()[series].soundtrackPlaylist,"");
});
test("soundtrack cards use only official per-series playlist URLs and preserve a removed default",()=>{
 const scope={window:{},localStorage:{getItem:()=>null,setItem:()=>{}},sessionStorage:{getItem:()=>null,setItem:()=>{}},location:{pathname:"/app.html"},URL,URLSearchParams,Date,console};
 runInNewContext(readFileSync(new URL("../pluffy-data.js",import.meta.url),"utf8"),scope);
 const P=scope.window.PLUFFY;
 assert.match(P.seriesSoundtrackPlaylist("ps"),/epidemicsound\.com\/playlist\//);
 P.catalog={ps:{soundtrackPlaylist:""},published:{soundtrackPlaylist:"https://www.epidemicsound.com/playlist/series-one/"},unsafe:{soundtrackPlaylist:"https://example.test/playlist/unsafe"}};
 assert.equal(P.seriesSoundtrackPlaylist("ps"),"");assert.equal(P.seriesSoundtrackPlaylist("published"),"https://www.epidemicsound.com/playlist/series-one/");assert.equal(P.seriesSoundtrackPlaylist("unsafe"),"");assert.equal(P.seriesSoundtrackPlaylist("missing"),"");
 assert.match(readFileSync(new URL("../app.html",import.meta.url),"utf8"),/soundtrackSection\(SERIES\)/);
});

test("playlist cover uploads remain private until series publication and can be removed independently",async()=>{
 const cms=new PluffyCMS(context(),{});
 const f=new FormData();for(const [k,v] of Object.entries({series:"ps",title:"P.S. I Think, I Like You",synopsis:"Test",episode_count:"40",production_status:"ongoing",soundtrack_playlist:"https://www.epidemicsound.com/playlist/cover-test/"}))f.set(k,v);
 const png=Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAACklEQVR4nGNgAAAAAgABSK+kcQAAAABJRU5ErkJggg==","base64");
 f.set("soundtrack_cover_file",new File([png],"playlist-cover.png",{type:"image/png"}));
 await cms.saveProfile(f);const id=cms.settings().ps.soundtrackCover;assert.match(id,/^m-[a-f0-9]{32}$/);
 assert.equal(cms.purchaseCatalog().ps.soundtrackCover,"");
 const media=()=>cms.fetch(new Request("https://internal/public-media?id="+id));assert.equal((await media()).status,404);
 await send(cms,"/profile/publish",{series:"ps"});assert.equal(cms.purchaseCatalog().ps.soundtrackCover,"https://pluffy-studio.tonysigan.workers.dev/api/media/"+id);
 assert.equal(cms.purchaseCatalog().ps.soundtrackPlaylist,"https://www.epidemicsound.com/playlist/cover-test/");
 const response=await media();assert.equal(response.headers.get("content-type"),"image/png");assert.deepEqual(Buffer.from(await response.arrayBuffer()),png);
 assert.match(seriesSettingsPanel("ps",cms.settings(),"token"),/name="soundtrack_cover_file"/);
 f.delete("soundtrack_cover_file");await cms.saveProfile(f);assert.equal(cms.settings().ps.soundtrackCover,id);
 f.set("remove_soundtrack_cover","1");await cms.saveProfile(f);assert.ok(cms.purchaseCatalog().ps.soundtrackCover);
 await send(cms,"/profile/publish",{series:"ps"});assert.equal(cms.purchaseCatalog().ps.soundtrackCover,"");
 assert.equal(cms.purchaseCatalog().ps.soundtrackPlaylist,"https://www.epidemicsound.com/playlist/cover-test/");assert.equal((await media()).status,404);
});
test("playlist artwork accepts published cover media only and cards use square image grid",()=>{
 const scope={window:{},localStorage:{getItem:()=>null,setItem:()=>{}},sessionStorage:{getItem:()=>null,setItem:()=>{}},location:{pathname:"/app.html"},URL,URLSearchParams,Date,console};
 runInNewContext(readFileSync(new URL("../pluffy-data.js",import.meta.url),"utf8"),scope);
 const P=scope.window.PLUFFY,safe="https://pluffy-studio.tonysigan.workers.dev/api/media/m-"+"a".repeat(32);
 P.catalog={ps:{soundtrackCover:safe},unsafe:{soundtrackCover:"https://example.test/image.png"}};
 assert.equal(P.seriesSoundtrackCover("ps"),safe);assert.equal(P.seriesSoundtrackCover("unsafe"),"");assert.equal(P.seriesSoundtrackCover("missing"),"");
 const html=readFileSync(new URL("../app.html",import.meta.url),"utf8");
 assert.match(html,/\.soundtrack-cover \{[^}]*aspect-ratio:1\/1/);
 assert.match(html,/\.soundtrack-grid \{[^}]*grid-template-columns:repeat\(2,minmax\(0,1fr\)\)/);
});

test("private captions generate valid VTT and SRT for the exact uploaded source version",async()=>{
 const {captionRecord,renderCaptions,publicSubtitle,studioSubtitle,SUB_LANGS}=await import("../cloudflare/subtitles.js");
 const cms=new PluffyCMS(context(),{}),etag="a".repeat(32),name=epKey(1);
 const record={version:1,series:"ps",episode:1,etag,size:1234,languages:SUB_LANGS,status:"ready",cues:[{s:.123,e:1.456,...Object.fromEntries(SUB_LANGS.map(l=>[l,"Example "+l]))}]};
 const captionName="captions/v1/ps/ep01/"+etag+".json";
 let activeETag=etag;
 const bucket={head:async key=>key===name?{etag:activeETag,size:1234}:null,get:async key=>key===captionName?{size:1000,json:async()=>record}:null,list:async({prefix})=>({objects:prefix?.startsWith("captions/v1/ps/ep01/")?[{key:captionName}]:[]})};
 const env={CMS:stub(cms),PAID_VIDEOS:bucket,VIDEOS:r2()};
 assert.equal((await captionRecord(env,"ps",1)).state,"ready");
 assert.match(renderCaptions(record,"en","srt"),/^1\n00:00:00,123 --> 00:00:01,456\nExample en/);
 assert.match(renderCaptions(record,"ja","vtt"),/^WEBVTT\n\n1\n00:00:00\.123 --> 00:00:01\.456\nExample ja/);
 const response=await publicSubtitle(new Request("https://worker/api/subtitle?series=ps&ep=1&lang=ja"),env);
 assert.equal(response.status,200);assert.match(await response.text(),/Example ja/);
 const download=await studioSubtitle(new Request("https://worker/studio/subtitles?series=ps&ep=1&lang=ms"),env);
 assert.equal(download.status,200);assert.match(download.headers.get("content-disposition"),/ps-ep01.ms.srt/);
 assert.match(await download.text(),/Example ms/);
 await saveCMS(form(1,"login"),env);
 assert.equal((await publicSubtitle(new Request("https://worker/api/subtitle?series=ps&ep=1&lang=en"),env)).status,403);
 activeETag="b".repeat(32);assert.equal((await captionRecord(env,"ps",1)).state,"stale");
 assert.equal((await studioSubtitle(new Request("https://worker/studio/subtitles?series=ps&ep=1&lang=ms"),env)).status,404);
});


test("studio ready captions use the green confirmation panel for every series",async()=>{
 const {subtitlePanel,SUB_LANGS}=await import("../cloudflare/subtitles.js");
 for(const key of ["ps","i-dont-want-to-live-yet","nice-to-meet-you-again"]){
  const html=subtitlePanel(key,1,"ready");
  assert.match(html,/video-upload-panel video-upload-confirmed/);
  assert.match(html,/✓ Subtitles generated and ready in all 8 languages/);
  assert.equal((html.match(/ download>/g)||[]).length,SUB_LANGS.length);
  for(const state of ["pending","missing-video","stale","invalid","no-dialogue"]){
   const other=subtitlePanel(key,1,state);
   assert.doesNotMatch(other,/video-upload-confirmed/);
   if(state!=="no-dialogue")assert.doesNotMatch(other,/ download>/);
  }
 }
});

test("featured slider artwork is a separate published image, with independent removal and normal poster fallback",async()=>{
 const cms=new PluffyCMS(context(),{});
 const f=new FormData();for(const [k,v] of Object.entries({series:"ps",title:"P.S. I Think, I Like You",synopsis:"Test",episode_count:"40",production_status:"ongoing"}))f.set(k,v);
 const png=Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAACklEQVR4nGNgAAAAAgABSK+kcQAAAABJRU5ErkJggg==","base64");
 const oldPoster=cms.purchaseCatalog().ps.poster;
 f.set("featured_poster_file",new File([png],"slider.png",{type:"image/png"}));
 await cms.saveProfile(f);const id=cms.settings().ps.featuredPoster;
 assert.match(id,/^m-[a-f0-9]{32}$/);assert.equal(cms.purchaseCatalog().ps.featuredPoster,"");
 const media=()=>cms.fetch(new Request("https://internal/public-media?id="+id));assert.equal((await media()).status,404);
 await send(cms,"/profile/publish",{series:"ps"});
 const published="https://pluffy-studio.tonysigan.workers.dev/api/media/"+id;
 assert.equal(cms.purchaseCatalog().ps.featuredPoster,published);assert.equal(cms.publicProfiles().ps.featuredPoster,published);
 assert.equal(cms.purchaseCatalog().ps.poster,oldPoster);assert.deepEqual(Buffer.from(await (await media()).arrayBuffer()),png);
 const panel=seriesSettingsPanel("ps",cms.settings(),"token");assert.match(panel,/name="featured_poster_file"/);assert.match(panel,/name="remove_featured_poster"/);
 f.delete("featured_poster_file");await cms.saveProfile(f);assert.equal(cms.settings().ps.featuredPoster,id);
 f.set("remove_featured_poster","1");await cms.saveProfile(f);assert.equal(cms.purchaseCatalog().ps.featuredPoster,published);
 await send(cms,"/profile/publish",{series:"ps"});assert.equal(cms.purchaseCatalog().ps.featuredPoster,"");assert.equal(cms.purchaseCatalog().ps.poster,oldPoster);assert.equal((await media()).status,404);
});

test("Spotify and YouTube playlists publish independently, preserve existing Epidemic links and reject unsafe URLs",async()=>{
 const cms=new PluffyCMS(context(),{}), f=new FormData();
 const spotify="https://open.spotify.com/playlist/SpotifyExample",youtube="https://www.youtube.com/playlist?list=PLExample";
 for(const [k,v] of Object.entries({series:"ps",title:cms.settings().ps.title,synopsis:"Test",episode_count:"40",production_status:"ongoing",spotify_playlist:spotify,youtube_playlist:youtube}))f.set(k,v);
 const previous=cms.purchaseCatalog().ps.soundtrackPlaylist;
 await cms.saveProfile(f);
 assert.equal(cms.purchaseCatalog().ps.spotifyPlaylist,"");
 assert.equal(cms.settings().ps.spotifyPlaylist,spotify);
 await send(cms,"/profile/publish",{series:"ps"});
 assert.equal(cms.purchaseCatalog().ps.spotifyPlaylist,spotify);
 assert.equal(cms.purchaseCatalog().ps.youtubePlaylist,youtube);
 assert.equal(cms.purchaseCatalog().ps.soundtrackPlaylist,previous);
 assert.match(seriesSettingsPanel("ps",cms.settings(),"token"),/name="spotify_playlist"/);
 assert.match(seriesSettingsPanel("ps",cms.settings(),"token"),/name="youtube_playlist"/);
 f.set("spotify_playlist","https://open.spotify.com.evil.test/playlist/abc");await assert.rejects(cms.saveProfile(f),/official Spotify playlist/);
 f.set("spotify_playlist","");await cms.saveProfile(f);await send(cms,"/profile/publish",{series:"ps"});
 assert.equal(cms.purchaseCatalog().ps.spotifyPlaylist,"");
 assert.equal(cms.purchaseCatalog().ps.youtubePlaylist,youtube);
});
test("Episode songs may have Spotify and YouTube links without Epidemic Sound",async()=>{
 const cms=new PluffyCMS(context(),{}),env={CMS:stub(cms),VIDEOS:r2([])};
 const f=form(3,"guest");f.set("song_title","Original song");f.set("song_singer","Independent artist");f.set("song_link","");
 f.set("song_spotify","https://open.spotify.com/track/SpotifyExample");f.set("song_youtube","https://youtu.be/abcdefghijk");
 await saveCMS(f,env);
 const [track]=cms.purchaseCatalog().ps.episodeInfo[3].tracks;
 assert.equal(track.spotifyLink,"https://open.spotify.com/track/SpotifyExample");assert.equal(track.youtubeLink,"https://youtu.be/abcdefghijk");
 f.set("song_youtube","https://youtube.com.evil.test/watch?v=abcdefghijk");await assert.rejects(saveCMS(f,env),/official YouTube track/);
});
test("Viewer renders only configured official playlist and song links",()=>{
 const scope={window:{},localStorage:{getItem:()=>null,setItem:()=>{}},sessionStorage:{getItem:()=>null,setItem:()=>{}},location:{pathname:"/app.html"},URL,URLSearchParams,Date,console};
 runInNewContext(readFileSync(new URL("../pluffy-data.js",import.meta.url),"utf8"),scope);
 const P=scope.window.PLUFFY;
 P.catalog={ps:{soundtrackPlaylist:"",spotifyPlaylist:"https://open.spotify.com/playlist/example",youtubePlaylist:"https://youtube.com/playlist?list=PLexample"}};
 assert.equal(P.seriesSoundtrackPlaylists("ps").map(p=>p.provider).join(","),"Spotify,YouTube");
 P.catalog.ps.youtubePlaylist="https://youtube.com.evil.test/playlist?list=PLexample";
 assert.equal(P.seriesSoundtrackPlaylists("ps").map(p=>p.provider).join(","),"Spotify");
 assert.equal(P.musicLinks({link:"https://youtu.be/abcdefghijk",spotifyLink:"https://open.spotify.com/track/abc"}).map(p=>p.provider).join(","),"Spotify,YouTube");
 assert.equal(P.musicLinks({link:"javascript:alert(1)",youtubeLink:"https://youtube.com.evil.test/watch?v=abcdefghijk"}).length,0);
});

test("dedicated soundtrack editor preserves video metadata and vice versa",async()=>{
 const cms=new PluffyCMS(context(),{}),env={CMS:stub(cms),VIDEOS:r2()};
 const video=form(11,"paid");video.set("section","video");video.delete("song_form");video.set("name","Original title");video.set("release","2099-01-01");await saveCMS(video,env);
 const music=new FormData();for(const [k,v] of Object.entries({section:"soundtrack",series:"ps",episode:"11",song_form:"1",song_title:"Test track",song_singer:"Test artist",song_link:"https://www.epidemicsound.com/music/tracks/test-track/",song_spotify:"https://open.spotify.com/embed/track/AAAAAAAAAAAAAAAAAAAAAA",song_youtube:""}))music.set(k,v);
 await saveCMS(music,env);
 let saved=cms.episodes("ps")[11];assert.equal(saved.access,"paid");assert.equal(saved.name,"Original title");assert.equal(saved.release,"2099-01-01");assert.equal(saved.tracks[0].title,"Test track");assert.equal(saved.tracks[0].spotifyLink,"https://open.spotify.com/embed/track/AAAAAAAAAAAAAAAAAAAAAA");
 video.set("name","Updated title");await saveCMS(video,env);saved=cms.episodes("ps")[11];assert.equal(saved.name,"Updated title");assert.equal(saved.tracks[0].title,"Test track");
 const videoHtml=cmsPanel("ps",cms.settings(),cms.episodes("ps"),11,"token");assert.match(videoHtml,/Video Episode Manager/);assert.doesNotMatch(videoHtml,/name="song_title"/);
 const musicHtml=soundtrackPanel("ps",cms.settings(),cms.episodes("ps"),11,"token");assert.match(musicHtml,/name="section" value="soundtrack"/);assert.match(musicHtml,/Test track/);assert.doesNotMatch(musicHtml,/name="episode_access"/);assert.match(soundtrackSeriesPanel(cms.settings()),/#soundtrack/);
 video.set("action","reset");await saveCMS(video,env);assert.equal(cms.episodes("ps")[11].tracks[0].title,"Test track");
});

test("one song sources box detects five platforms, preserves old credits and rejects unsafe links",async()=>{
 const cms=new PluffyCMS(context(),{}),env={CMS:stub(cms),VIDEOS:r2()};
 const f=new FormData();for(const [k,v] of Object.entries({section:"soundtrack",series:"ps",episode:"11",song_form:"1",source_form:"1",song_title:"Example",song_singer:"Artist",song_sources:["https://www.epidemicsound.com/music/tracks/example/","https://open.spotify.com/embed/track/AAAAAAAAAAAAAAAAAAAAAA","https://www.youtube.com/embed/AAAAAAAAAAA","https://embed.music.apple.com/my/song/example/123456","https://w.soundcloud.com/player/?url=https%3A%2F%2Fapi.soundcloud.com%2Ftracks%2F123456&auto_play=true"].join("\n")}))f.set(k,v);
 await saveCMS(f,env);
 const song=cms.episodes("ps")[11].tracks[0];assert.equal(song.sources.length,5);assert.match(song.appleMusicLink,/embed.music.apple.com/);assert.match(song.soundcloudLink,/auto_play=false/);
 const html=soundtrackPanel("ps",cms.settings(),cms.episodes("ps"),11,"token");assert.match(html,/name="song_sources"/);assert.doesNotMatch(html,/name="song_spotify"|name="song_youtube"|name="song_link"/);
 const code=readFileSync(new URL("../pluffy-data.js",import.meta.url),"utf8"),w={};runInNewContext(code,{window:w,URL,URLSearchParams});assert.equal(w.PLUFFY.musicLinks(song).length,5);
 f.set("song_sources","https://evil.example/song");await assert.rejects(saveCMS(f,env),/official Epidemic Sound/);
 assert.equal(cms.episodes("ps")[11].tracks[0].sources.length,5);
});

test("bundled artwork works on the primary custom domain and the backup origin",()=>{
 const cms=new PluffyCMS(context(),{});
 assert.match(cms.purchaseCatalog().ps.playerLogo,/^https:\/\/pluffyminis\.tonysiganlapok\.com\//);
 const w={};runInNewContext(readFileSync(new URL("../pluffy-data.js",import.meta.url),"utf8"),{window:w,URL,URLSearchParams});
 const P=w.PLUFFY;
 P.catalog={ps:{soundtrackCover:"https://pluffyminis.tonysiganlapok.com/assets/projects/test.jpg"},legacy:{soundtrackCover:"https://tonysigan-rgb.github.io/tony-sigan-portfolio/assets/projects/test.jpg"}};
 assert.equal(P.seriesSoundtrackCover("ps"),"assets/projects/test.jpg");
 assert.equal(P.seriesSoundtrackCover("legacy"),"assets/projects/test.jpg");
});
