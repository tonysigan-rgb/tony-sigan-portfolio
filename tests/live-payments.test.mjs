import assert from "node:assert/strict";
import {test} from "node:test";
import {registerHooks} from "node:module";
import {DatabaseSync} from "node:sqlite";
registerHooks({resolve(specifier,context,next){if(specifier==="cloudflare:workers")return {url:"data:text/javascript,export class DurableObject {}",shortCircuit:true};return next(specifier,context);}});
const {PluffyCMS,saveCMS}=await import("../cloudflare/studio-cms.js");
const {PluffyViewerData}=await import("../cloudflare/viewer-features.js");
const {liveMode,liveReady,paidAvailability}=await import("../cloudflare/payments.js");
const {livePaymentsAPI,livePurchase,verifiedLiveSession,premiumVideo,stripeLiveWebhook,sellableEpisodes}=await import("../cloudflare/live-payments.js");
function context(){const db=new DatabaseSync(":memory:");return {storage:{sql:{exec(sql,...args){const st=db.prepare(sql);if(st.columns().length)return {toArray:()=>st.all(...args)};st.run(...args);return {toArray:()=>[]};}}}};}
const stub=o=>({idFromName:k=>k,get:()=>({fetch:(url,init)=>o.fetch(new Request(url,init))})});
const uid="a".repeat(64),session="b".repeat(64),customer="cus_123456789",sid="cs_live_12345678901234567890",intent="pi_123456789",app="pluffyminis-live-v1",key="P.S. I Think, I Like You/ps-ep09.mp4";
const modeSecrets={LIVE_PAYMENTS_ENABLED:"1",STRIPE_LIVE_SECRET_KEY:"sk_live_fake_test_only",STRIPE_LIVE_WEBHOOK_SECRET:"whsec_fake_test_only",PREMIUM_VIDEO_SECRET:"a-generated-secret-with-at-least-32-bytes"};
const r2=keys=>({list:async()=>({objects:keys.map(key=>({key}))}),head:async k=>keys.includes(k)?{size:10}:null,get:async(k,options)=>keys.includes(k)?{body:options?.range?"0123456789".slice(options.range.offset,options.range.offset+options.range.length):"0123456789"}:null});
const metadata={app,uid,series:"ps",plan:"episode",ep:"9"};
const stripeSession={id:sid,object:"checkout.session",livemode:true,mode:"payment",status:"complete",payment_status:"paid",currency:"usd",amount_total:99,customer,payment_intent:intent,client_reference_id:uid,metadata};
async function environment(){
 const cms=new PluffyCMS(context(),{}),objects=new Map(),viewer={idFromName:k=>k,get:k=>{
  if(!objects.has(k))objects.set(k,new PluffyViewerData(context(),{}));
  return {fetch:(url,init)=>objects.get(k).fetch(new Request(url,init))};
 }};
 const env={...modeSecrets,CMS:stub(cms),VIEWER_DATA:viewer,VIDEOS:r2([]),PAID_VIDEOS:r2([key]),FEATURE_LIMITER:{limit:async()=>({success:true})}};
 const f=new FormData();for(const [k,v] of Object.entries({series:"ps",episode:"9",episode_access:"paid",song_form:"1",release:"2026-01-01",action:"save"}))f.set(k,v);
 await saveCMS(f,env);
 const h=await crypto.subtle.digest("SHA-256",new TextEncoder().encode("pluffy-session-v1:"+session)),hash=Array.from(new Uint8Array(h),v=>v.toString(16).padStart(2,"0")).join("");
 await viewer.get("account:"+uid).fetch("https://viewer.internal/session",{method:"POST",body:JSON.stringify({action:"create",hash,email:"viewer@example.test"})});
 return env;
}
const api=(env,b,origin="https://tonysigan-rgb.github.io")=>livePaymentsAPI(new Request("https://worker/api/live-payments",{method:"POST",headers:{Origin:origin,Authorization:"Bearer pv1."+uid+"."+session},body:JSON.stringify(b)}),env);
async function eventRequest(type,obj,env){
 const raw=JSON.stringify({type,livemode:true,data:{object:obj}}),ts=Math.floor(Date.now()/1000);
 const k=await crypto.subtle.importKey("raw",new TextEncoder().encode(env.STRIPE_LIVE_WEBHOOK_SECRET),{name:"HMAC",hash:"SHA-256"},false,["sign"]);
 const sig=Array.from(new Uint8Array(await crypto.subtle.sign("HMAC",k,new TextEncoder().encode(ts+"."+raw))),v=>v.toString(16).padStart(2,"0")).join("");
 return stripeLiveWebhook(new Request("https://worker/api/stripe-live-webhook",{method:"POST",body:raw,headers:{"Stripe-Signature":"t="+ts+",v1="+sig}}),env);
}
test("live checkout is explicitly enabled and never accepts test credentials or a test session",()=>{
 assert.equal(liveMode({}),false);assert.equal(liveReady({}),false);
 assert.equal(liveMode({...modeSecrets,LIVE_PAYMENTS_ENABLED:"0"}),true);
 assert.equal(liveReady({...modeSecrets,LIVE_PAYMENTS_ENABLED:"0"}),false);
 assert.equal(liveReady({...modeSecrets,STRIPE_LIVE_SECRET_KEY:"sk_test_fake"}),false);
 assert.equal(liveReady(modeSecrets),true);
 assert.equal(verifiedLiveSession({...stripeSession,livemode:false},uid),null);
 assert.equal(verifiedLiveSession({...stripeSession,id:"cs_test_12345678901234567890"},uid),null);
 assert.equal(verifiedLiveSession({...stripeSession,amount_total:1},uid),null);
 assert.equal(verifiedLiveSession(stripeSession,"c".repeat(64)),null);
 assert.equal(verifiedLiveSession(stripeSession,uid).amount,99);
});
test("only released, private, premium episodes are eligible; public duplicates are excluded",async()=>{
 const env=await environment(),result=await sellableEpisodes(env);
 assert.deepEqual(result.episodes,[9]);
 const s=await (await paidAvailability(new Request("https://worker/api/paid-availability"),env)).json();
 assert.equal(s.paymentMode,"live");assert.deepEqual(s.catalog.ps.sellableEpisodes,[9]);assert.equal(s.catalog.ps.passAvailable,true);
 assert.deepEqual((await sellableEpisodes({...env,VIDEOS:r2([key])})).episodes,[]);
 assert.equal((await api(env,{action:"checkout",seriesKey:"ps",plan:"episode",ep:10})).status,409);
 assert.equal((await api(env,{action:"checkout",seriesKey:"i-dont-want-to-live-yet",plan:"series"})).status,409);
 assert.equal((await api({...env,LIVE_PAYMENTS_ENABLED:"0"},{action:"checkout",seriesKey:"ps",plan:"episode",ep:9})).status,503);
});
test("mock live checkout, webhook, entitlement, range playback, duplicate prevention, and refund revocation",async()=>{
 const env=await environment(),original=globalThis.fetch;let created=0,customerCreated=0;
 const fakeCustomer={id:customer,livemode:true,email:"viewer@example.test",metadata:{app,uid}};
 let createParams;
 globalThis.fetch=async(url,init)=>{
  const u=new URL(url),path=u.pathname,form=init.body;
  if(path==="/v1/customers"){customerCreated++;assert.equal(form.get("metadata[app]"),app);return Response.json(fakeCustomer);}
  if(path==="/v1/customers/"+customer)return Response.json(fakeCustomer);
  if(path==="/v1/checkout/sessions"&&init.method==="POST"){created++;createParams=form;return Response.json({id:sid,livemode:true,customer,url:"https://checkout.stripe.com/c/pay/test"});}
  if(path==="/v1/checkout/sessions/"+sid)return Response.json(stripeSession);
  if(path==="/v1/payment_intents/"+intent)return Response.json({id:intent,livemode:true,status:"succeeded",currency:"usd",amount_received:99,customer,metadata,latest_charge:{id:"ch_12345",refunded:false,disputed:false}});
  throw Error("Unexpected Stripe call "+path);
 };
 try{
  // Old sandbox grants cannot be used for production video.
  const sandbox=env.VIEWER_DATA.get("account:"+uid);
  const call=async b=>(await sandbox.fetch("https://viewer.internal/purchases",{method:"POST",body:JSON.stringify(b)})).json();
  const c=await call({action:"customer",email:"viewer@example.test"});await call({action:"customer_record",order:c.order,id:customer});
  const ord=await call({action:"reserve",plan:"episode",ep:9,customer});const tid="cs_test_12345678901234567890";
  await call({action:"record",plan:"episode",ep:9,order:ord.order,id:tid});await call({action:"fulfill",plan:"episode",ep:9,id:tid,amount:99,customer});
  assert.equal((await api(env,{action:"watch",seriesKey:"ps",ep:9})).status,403);
  const start=await api(env,{action:"checkout",seriesKey:"ps",plan:"episode",ep:9},"https://pluffyminis.tonysiganlapok.com");
  assert.equal(start.status,200);assert.equal(created,1);assert.equal(customerCreated,1);
  assert.ok(createParams.get("success_url").startsWith("https://pluffyminis.tonysiganlapok.com/pluffy-unlock.html?"));assert.ok(createParams.get("cancel_url").startsWith("https://pluffyminis.tonysiganlapok.com/pluffy-unlock.html?"));
  assert.equal(createParams.get("line_items[0][price_data][unit_amount]"),"99");assert.equal(createParams.get("payment_intent_data[metadata][uid]"),uid);
  const setLive=async live=>env.CMS.get().fetch("https://cms.internal/site-status",{method:"POST",body:JSON.stringify({live})});
  await setLive(false);
  assert.equal((await api(env,{action:"checkout",seriesKey:"ps",plan:"episode",ep:9})).status,503);
  assert.equal(created,1); // maintenance never creates a new Stripe checkout
  assert.equal((await eventRequest("checkout.session.completed",stripeSession,env)).status,200);
  assert.equal((await eventRequest("checkout.session.completed",stripeSession,env)).status,200);
  assert.deepEqual((await (await api(env,{action:"status"})).json()).episodes,[9]);
  assert.equal((await api(env,{action:"watch",seriesKey:"ps",ep:9})).status,503);
  await setLive(true);
  const status=await (await api(env,{action:"status"})).json();assert.deepEqual(status.episodes,[9]);
  const watch=await api(env,{action:"watch",seriesKey:"ps",ep:9});assert.equal(watch.status,200);const {url}=await watch.json();
  const playback=await premiumVideo(new Request(url,{headers:{Range:"bytes=2-4"}}),env);assert.equal(playback.status,206);assert.equal(await playback.text(),"234");
  assert.equal((await premiumVideo(new Request(url.slice(0,-1)+(url.endsWith("0")?"1":"0")),env)).status,403);
  assert.equal((await api(env,{action:"checkout",seriesKey:"ps",plan:"episode",ep:9})).status,409);assert.equal(created,1);
  assert.equal((await eventRequest("charge.refunded",{payment_intent:intent,refunded:true},env)).status,200);
  assert.equal((await premiumVideo(new Request(url),env)).status,403);
  assert.equal((await api(env,{action:"watch",seriesKey:"ps",ep:9})).status,403);
  assert.deepEqual((await livePurchase(env,uid,{action:"status"})).episodes,[]);
 }finally{globalThis.fetch=original;}
});

test("custom domain CORS is exact, keeps legacy origin, and excludes preview from authenticated APIs",async()=>{
 const {default:worker}=await import("../cloudflare/studio-worker.js");
 const {siteForOrigin,LEGACY_ORIGIN,CUSTOM_ORIGIN,PREVIEW_ORIGIN}=await import("../cloudflare/public-origin.js");
 assert.equal(siteForOrigin(LEGACY_ORIGIN),LEGACY_ORIGIN+"/tony-sigan-portfolio/");
 assert.equal(siteForOrigin(CUSTOM_ORIGIN),CUSTOM_ORIGIN+"/");
 assert.throws(()=>siteForOrigin(CUSTOM_ORIGIN+".evil.test"));
 for (const path of ["/api/viewer-session","/api/viewer-sync","/api/reactions","/api/payments","/api/live-payments","/api/album-comments","/analytics/event"]){
   for (const origin of [LEGACY_ORIGIN,CUSTOM_ORIGIN]){
    const response=await worker.fetch(new Request("https://worker.test"+path,{method:"OPTIONS",headers:{Origin:origin}}),{});
    assert.equal(response.status,204,path);assert.equal(response.headers.get("Access-Control-Allow-Origin"),origin,path);
    assert.match(response.headers.get("Vary"),/Origin/i);
   }
   for (const origin of [PREVIEW_ORIGIN,CUSTOM_ORIGIN+".evil.test","http://pluffyminis.tonysiganlapok.com"]){
    const response=await worker.fetch(new Request("https://worker.test"+path,{method:"OPTIONS",headers:{Origin:origin}}),{});
    assert.equal(response.status,403,path);assert.equal(response.headers.get("Access-Control-Allow-Origin"),null,path);
   }
 }
 for(const origin of [LEGACY_ORIGIN,CUSTOM_ORIGIN,PREVIEW_ORIGIN]){
   const response=await worker.fetch(new Request("https://worker.test/api/albums",{headers:{Origin:origin}}),{});
   assert.equal(response.headers.get("Access-Control-Allow-Origin"),origin);
 }
});

test("all published series default to three guest previews, five login-only free episodes, and paid episodes after eight",async()=>{
 const env=await environment(),{episodeStorageKey}=await import("../cloudflare/studio-cms.js"),{freeVideo,freeWatch}=await import("../cloudflare/payments.js");
 const cms=env.CMS.get();
 const save=async(series,title)=>{
  const f=new FormData();for(const [k,v] of Object.entries({series,title,synopsis:"Original series",episode_count:"12",production_status:"ongoing"}))f.set(k,v);
  const r=await cms.fetch("https://cms.internal/profile/save",{method:"POST",body:f});assert.equal(r.status,200);
  const b=await r.json();assert.equal((await cms.fetch("https://cms.internal/profile/publish",{method:"POST",body:JSON.stringify({series:b.series})})).status,200);return b.series;
 };
 const other=await save("i-dont-want-to-live-yet","I Don't Want to Live (Yet)"),newKey=await save("","New original");
 env.PAID_VIDEOS=r2([key,...[1,2,3,4,8,9,10].map(n=>episodeStorageKey(other,n)),episodeStorageKey(newKey,4),episodeStorageKey(newKey,9)]);
 const cfg=await (await paidAvailability(new Request("https://worker/api/paid-availability"),env)).json();
 for(const series of [other,newKey]){
  assert.equal(cfg.catalog[series].guestEpisodes,3);assert.equal(cfg.catalog[series].free,8);
  assert.deepEqual(cfg.catalog[series].premiumEpisodes,[9,10,11,12]);assert.equal(cfg.catalog[series].liveSupported,true);
 }
 assert.deepEqual(cfg.catalog[other].sellableEpisodes,[9,10]);assert.equal(cfg.seriesEpisodes[other][4].released,true);
 const get=(series,ep,ticket="")=>new Request("https://worker/api/free-video?series="+series+"&ep="+ep+(ticket?"&ticket="+ticket:""),{method:"HEAD"});
 assert.equal((await freeVideo(get(other,1),env)).status,200);
 assert.equal((await freeVideo(get(other,4),env)).status,403);
 assert.equal((await freeVideo(get(other,9),env)).status,403);
 const req=new Request("https://worker/api/free-watch",{method:"POST",headers:{Origin:"https://pluffyminis.tonysiganlapok.com",Authorization:"Bearer pv1."+uid+"."+session},body:JSON.stringify({seriesKey:other})});
 const auth=await freeWatch(req,env);assert.equal(auth.status,200);
 const {urls}=await auth.json();assert.ok(urls[4]);assert.equal(urls[9],undefined);
 assert.equal((await freeVideo(new Request(urls[4],{method:"HEAD"}),env)).status,200);
 assert.equal((await freeVideo(get(newKey,4,new URL(urls[4]).searchParams.get("ticket")),env)).status,403);
 assert.equal((await api(env,{action:"checkout",seriesKey:other,plan:"episode",ep:11})).status,409);
 // Exercise new-series checkout + webhook with a fully mocked Stripe API.
 const original=globalThis.fetch,otherMeta={...metadata,series:other},otherSession={...stripeSession,metadata:otherMeta};
 globalThis.fetch=async(url,init)=>{
  const path=new URL(url).pathname,form=init.body;
  if(path==="/v1/customers"||path==="/v1/customers/"+customer)return Response.json({id:customer,livemode:true,email:"viewer@example.test",metadata:{app,uid}});
  if(path==="/v1/checkout/sessions"&&init.method==="POST"){
   assert.equal(form.get("metadata[series]"),other);
   assert.equal(form.get("payment_intent_data[metadata][series]"),other);
   assert.equal(form.get("line_items[0][price_data][unit_amount]"),"99");
   assert.ok(form.get("success_url").includes("series="+other));
   return Response.json({id:sid,livemode:true,customer,url:"https://checkout.stripe.com/c/pay/test"});
  }
  if(path==="/v1/checkout/sessions/"+sid)return Response.json(otherSession);
  if(path==="/v1/payment_intents/"+intent)return Response.json({id:intent,livemode:true,status:"succeeded",currency:"usd",amount_received:99,customer,metadata:otherMeta,latest_charge:{id:"ch_12345",refunded:false,disputed:false}});
  throw Error("Unexpected mocked Stripe call: "+path);
 };
 try{
  assert.equal((await api(env,{action:"checkout",seriesKey:other,plan:"episode",ep:9})).status,200);
  assert.equal((await eventRequest("checkout.session.completed",otherSession,env)).status,200);
 }finally{globalThis.fetch=original;}
 assert.equal((await api(env,{action:"watch",seriesKey:"ps",ep:9})).status,403);
 assert.equal((await api(env,{action:"watch",seriesKey:newKey,ep:9})).status,403);
 const watch=await api(env,{action:"watch",seriesKey:other,ep:9});assert.equal(watch.status,200);
 const {url}=await watch.json();
 assert.equal((await premiumVideo(new Request(url,{method:"HEAD"}),env)).status,200);
 const changed=new URL(url);changed.searchParams.set("series",newKey);
 assert.equal((await premiumVideo(new Request(changed,{method:"HEAD"}),env)).status,403);
 assert.equal((await api(env,{action:"checkout",seriesKey:other,plan:"episode",ep:9})).status,409);
 const f=new FormData();for(const [k,v] of Object.entries({series:other,episode:"9",episode_access:"free",song_form:"1",release:"",action:"save"}))f.set(k,v);
 await saveCMS(f,env);
 assert.equal((await premiumVideo(new Request(url,{method:"HEAD"}),env)).status,403);
 assert.equal((await livePurchase(env,uid,{action:"status"})).purchases[other].episodes[0],9);
});

test("checkout failure reports Stripe's sanitized permission and request reference without leaking key or customer data",async()=>{
 const env=await environment(),original=globalThis.fetch;
 globalThis.fetch=async(url,init)=>{
  assert.equal(new URL(url).pathname,"/v1/customers");
  return Response.json({error:{type:"invalid_request_error",code:"permission_missing",message:"Restricted key rk_live_fake_secret lacks rak_customer_write for viewer@example.test"}},{status:403,headers:{"Request-Id":"req_123456789"}});
 };
 try{
  const r=await api(env,{action:"checkout",seriesKey:"ps",plan:"episode",ep:9});
  assert.equal(r.status,503);const issue=await r.json();
  assert.match(issue.error,/creating or updating the Stripe customer/);assert.match(issue.error,/rak_customer_write/);assert.equal(issue.reference,"req_123456789");
  assert.doesNotMatch(JSON.stringify(issue),/rk_live_fake_secret|viewer@example.test/);
  assert.deepEqual((await livePurchase(env,uid,{action:"status"})).purchases,{});
 }finally{globalThis.fetch=original;}
});
test("read-only Stripe diagnostics never create a checkout or reveal Stripe account/customer identifiers",async()=>{
 const {stripeLiveDiagnostics}=await import("../cloudflare/live-payments.js");
 const env=await environment(),original=globalThis.fetch;
 let calls=0;globalThis.fetch=async(url,init)=>{
  calls++;assert.equal(init.method,"GET");assert.equal(init.body,undefined);
  const p=new URL(url).pathname;
  if(p==="/v1/account")return Response.json({id:"acct_secret",charges_enabled:true,details_submitted:true,email:"private@example.test"});
  if(p==="/v1/checkout/sessions")return Response.json({error:{type:"invalid_request_error",message:"Restricted key lacks rak_checkout_session_read"}},{status:403,headers:{"Request-Id":"req_123456789"}});
  return Response.json({data:[{id:"cus_secret",email:"private@example.test"}]});
 };
 try{const d=await stripeLiveDiagnostics(env);assert.equal(calls,5);assert.equal(d.configured,true);assert.equal(d.checks.find(x=>x.label==="Stripe account").chargesEnabled,true);assert.equal(d.checks.find(x=>x.label==="Checkout sessions").permission,"rak_checkout_session_read");assert.doesNotMatch(JSON.stringify(d),/acct_secret|cus_secret|private@example.test/);}
 finally{globalThis.fetch=original;}
});
test("a newly paid Episode 2 can be offered at the existing 99-cent episode price",async()=>{
 const env=await environment(),original=globalThis.fetch,episode2="P.S. I Think, I Like You/ps-ep02.mp4";
 env.PAID_VIDEOS=r2([episode2]);
 const f=new FormData();for(const [k,v] of Object.entries({series:"ps",episode:"2",episode_access:"paid",song_form:"1",release:"",action:"save"}))f.set(k,v);await saveCMS(f,env);
 assert.deepEqual((await sellableEpisodes(env)).episodes,[2]);
 globalThis.fetch=async(url,init)=>{
  const p=new URL(url).pathname;
  if(p==="/v1/customers")return Response.json({id:customer,livemode:true,email:"viewer@example.test",metadata:{app,uid}});
  if(p==="/v1/checkout/sessions"){assert.equal(init.body.get("line_items[0][price_data][unit_amount]"),"99");assert.equal(init.body.get("metadata[ep]"),"2");return Response.json({id:sid,livemode:true,customer,url:"https://checkout.stripe.com/c/pay/test"});}
  throw Error("Unexpected Stripe request");
 };
 try{assert.equal((await api(env,{action:"checkout",seriesKey:"ps",plan:"episode",ep:2})).status,200);}
 finally{globalThis.fetch=original;}
});

test("a paid legacy episode is sellable in place only after direct public access is disabled",async()=>{
 const env=await environment();
 env.VIDEOS=r2([key]);env.PAID_VIDEOS=r2([]);
 assert.deepEqual((await sellableEpisodes(env)).episodes,[]);
 env.LEGACY_VIDEO_BUCKET_PRIVATE="1";
 assert.deepEqual((await sellableEpisodes(env)).episodes,[9]);
 const availability=await (await paidAvailability(new Request("https://example/api/paid-availability"),env)).json();
 assert.deepEqual(availability.catalog.ps.sellableEpisodes,[9]);
 assert.equal(availability.episodes[9].uploaded,true);
});
