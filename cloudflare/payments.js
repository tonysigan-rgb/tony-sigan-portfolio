import { isPublicOrigin, siteForOrigin } from "./public-origin.js";
// Stripe Checkout sandbox integration. Never store keys in public JS or git.
// Sandbox credentials and grants remain independent of the live integration.
import { authenticatedViewer } from "./viewer-features.js";
import { cmsList, purchaseCatalog, seriesKey, episodeNumber, episodeStorageKey, episodePrefix } from "./studio-cms.js";
const ORIGIN="https://tonysigan-rgb.github.io";
const PREFIX="P.S. I Think, I Like You/";
const STRIPE="https://api.stripe.com/v1/";
const CORS={"Access-Control-Allow-Origin":ORIGIN,"Access-Control-Allow-Methods":"GET, POST, OPTIONS","Access-Control-Allow-Headers":"Content-Type, Authorization","Cache-Control":"no-store","Vary":"Origin","X-Content-Type-Options":"nosniff"};
const json=(b,status=200)=>Response.json(b,{status,headers:CORS});
export const validPaidEp=n=>Number.isInteger(n)&&n>=1&&n<=40;
export const isPremium=(cfg,ep)=>Number.isInteger(ep)&&ep>=1&&ep<=cfg?.count&&(Array.isArray(cfg.premiumEpisodes)?cfg.premiumEpisodes.includes(ep):ep>cfg.free);
const uidOK=id=>typeof id==="string"&&/^[a-f0-9]{64}$/.test(id);
const cidOK=id=>typeof id==="string"&&/^cus_[A-Za-z0-9]{6,180}$/.test(id);
const sidOK=id=>typeof id==="string"&&/^cs_test_[A-Za-z0-9_]{10,180}$/.test(id);
const testKey=env=>/^(sk|rk)_test_/.test(env.STRIPE_SECRET_KEY||"");
const webhookReady=env=>/^whsec_/.test(env.STRIPE_WEBHOOK_SECRET||"");
const ready=env=>testKey(env)&&webhookReady(env);
export const liveMode=env=>env.LIVE_PAYMENTS_ENABLED==="1"||/^(sk|rk)_live_/.test(env.STRIPE_LIVE_SECRET_KEY||"");
export const liveReady=env=>env.LIVE_PAYMENTS_ENABLED==="1"&&/^(sk|rk)_live_/.test(env.STRIPE_LIVE_SECRET_KEY||"")&&/^whsec_/.test(env.STRIPE_LIVE_WEBHOOK_SECRET||"")&&typeof env.PREMIUM_VIDEO_SECRET==="string"&&env.PREMIUM_VIDEO_SECRET.length>=32;
const account=(env,uid)=>env.VIEWER_DATA.get(env.VIEWER_DATA.idFromName("account:"+uid));
async function purchase(env,uid,body){
 const r=await account(env,uid).fetch("https://viewer.internal/purchases",{method:"POST",body:JSON.stringify(body)});
 if(!r.ok)throw Error("Purchase storage unavailable");return r.json();
}
const encoder=new TextEncoder();
const hex=b=>Array.from(new Uint8Array(b),x=>x.toString(16).padStart(2,"0")).join("");
const unhex=s=>Uint8Array.from(s.match(/../g),x=>parseInt(x,16));
export async function verifyStripeSignature(raw,header,key,now=Math.floor(Date.now()/1000)){
 if(!key||!header||header.length>5000)return false;
 const entries=header.split(",").map(v=>v.split("=")),ts=entries.find(v=>v[0]==="t")?.[1];
 if(!/^\d{10}$/.test(ts||"")||Math.abs(now-Number(ts))>300)return false;
 const k=await crypto.subtle.importKey("raw",encoder.encode(key),{name:"HMAC",hash:"SHA-256"},false,["verify"]);
 for(const [v,s] of entries){if(v==="v1"&&/^[a-f0-9]{64}$/.test(s||"")&&await crypto.subtle.verify("HMAC",k,unhex(s),encoder.encode(ts+"."+raw)))return true;}
 return false;
}
function purchasePlan(plan,ep,key="ps",title=""){
 if(!seriesKey(key))return null;
 if(plan==="series")return {plan,ep:0,price:699,title:title+" – Full Series Pass",seriesKey:key};
 if(plan==="episode"&&(key==="ps"?validPaidEp(ep):Number.isInteger(ep)&&ep>=1&&ep<=999))return {plan,ep,price:99,title:title+" – Episode "+ep,seriesKey:key};
 return null;
}
const VERSIONS=["pluffyminis-sandbox-v1","pluffyminis-sandbox-v2","pluffyminis-sandbox-v3","pluffyminis-sandbox-v4"];
export function verifiedSession(s,expectedUid){
 const m=s?.metadata,ep=Number(m?.ep),key=m?.series,plan=purchasePlan(m?.plan,ep,key);
 if(!sidOK(s?.id)||s?.object!=="checkout.session"||s?.livemode!==false||s?.mode!=="payment"||s?.status!=="complete"||s?.payment_status!=="paid"||s?.currency!=="usd"||!VERSIONS.includes(m?.app)||!seriesKey(key)||(!["pluffyminis-sandbox-v3","pluffyminis-sandbox-v4"].includes(m.app)&&key!=="ps")||(m.app!=="pluffyminis-sandbox-v4"&&key==="ps"&&m.plan==="episode"&&ep<9)||!uidOK(m?.uid)||s?.client_reference_id!==m.uid||!plan||plan.ep!==ep||s.amount_total!==plan.price||(expectedUid&&m.uid!==expectedUid))return null;
 const customer=m.app==="pluffyminis-sandbox-v1"?null:s.customer;
 if(m.app!=="pluffyminis-sandbox-v1"&&!cidOK(customer))return null;
 return {id:s.id,uid:m.uid,plan:plan.plan,ep:plan.ep,amount:plan.price,customer,seriesKey:key};
}
async function stripe(env,path,body,idempotency){
 if(!testKey(env))throw Error("Stripe sandbox key not configured");
 const r=await fetch(STRIPE+path,{method:body?"POST":"GET",headers:{Authorization:"Bearer "+env.STRIPE_SECRET_KEY,...(body?{"Content-Type":"application/x-www-form-urlencoded"}:{}),...(idempotency?{"Idempotency-Key":idempotency}:{})},...(body?{body}:{}),signal:AbortSignal.timeout(12000)});
 if(!r.ok)throw Error("Stripe sandbox request failed");return r.json();
}
async function stripeCustomer(env,uid,email){
 const r=await purchase(env,uid,{action:"customer",email});
 let c;
 if(r.id){if(!cidOK(r.id))throw Error("Invalid existing customer");c=await stripe(env,"customers/"+encodeURIComponent(r.id));}
 else{
  const form=new URLSearchParams({email:r.email,"metadata[app]":"pluffyminis-sandbox-v2","metadata[uid]":uid});
  c=await stripe(env,"customers",form,"pluffy-customer-"+r.order);
 }
 const valid=x=>cidOK(x?.id)&&x.livemode===false&&!x.deleted&&x.metadata?.app==="pluffyminis-sandbox-v2"&&x.metadata?.uid===uid;
 if(!valid(c))throw Error("Customer mismatch");
 if(!r.id)await purchase(env,uid,{action:"customer_record",order:r.order,id:c.id});
 if(c.email!==email){c=await stripe(env,"customers/"+encodeURIComponent(c.id),new URLSearchParams({email}));if(!valid(c)||c.email!==email)throw Error("Customer email mismatch");}
 return c.id;
}
async function cancelOrder(env,uid,row){
 if(!row)return "none";
 if(!row.session_id){
  const response=await purchase(env,uid,{action:"discard",seriesKey:row.series_key||"ps",plan:row.plan,ep:row.ep,order:row.order_id});
  if(!response.ok)throw Error("Order changed");
  return "cancelled";
 }
 if(!sidOK(row.session_id))throw Error("Invalid session");
 let s=await stripe(env,"checkout/sessions/"+encodeURIComponent(row.session_id));
 if(s.client_reference_id!==uid||s.metadata?.uid!==uid||s.metadata?.series!==(row.series_key||"ps"))throw Error("Checkout account or series mismatch");
 if(s.payment_status==="paid"){if(!await complete(env,s.id,uid))throw Error("Unable to restore purchase");return "paid";}
 if(s.status==="open"){s=await stripe(env,"checkout/sessions/"+encodeURIComponent(s.id)+"/expire",new URLSearchParams());}
 if(s.status!=="expired"||s.payment_status==="paid")throw Error("Payment pending");
 await purchase(env,uid,{action:"expire",seriesKey:row.series_key||"ps",plan:row.plan,ep:row.ep,id:s.id});
 return "cancelled";
}
async function complete(env,id,expectedUid){
 if(!sidOK(id))return null;
 const session=await stripe(env,"checkout/sessions/"+encodeURIComponent(id));
 const valid=verifiedSession(session,expectedUid);
 if(!valid)return null;
 const result=await purchase(env,valid.uid,{action:"fulfill",id:valid.id,seriesKey:valid.seriesKey,plan:valid.plan,ep:valid.ep,amount:valid.amount,customer:valid.customer});
 return result.fulfilled?result:null;
}
export async function stripeWebhook(req,env){
 if(req.method!=="POST")return json({error:"Method not allowed"},405);
 if(!ready(env))return json({error:"Stripe sandbox not configured"},503);
 if(Number(req.headers.get("Content-Length")||0)>262144)return json({error:"Too large"},413);
 const raw=await req.text();if(raw.length>262144)return json({error:"Too large"},413);
 if(!await verifyStripeSignature(raw,req.headers.get("Stripe-Signature"),env.STRIPE_WEBHOOK_SECRET))return json({error:"Invalid signature"},400);
 let event;try{event=JSON.parse(raw)}catch{return json({error:"Bad payload"},400);}
 if(event.livemode!==false)return json({error:"Sandbox only"},400);
 if(!["checkout.session.completed","checkout.session.async_payment_succeeded"].includes(event.type))return json({received:true});
 const s=event.data?.object;
 if(!VERSIONS.includes(s?.metadata?.app))return json({received:true});
 try{
  if(s.payment_status==="paid"){const result=await complete(env,s.id);if(!result)return json({error:"Unable to verify purchase"},503);}
  return json({received:true});
 }catch{return json({error:"Retry delivery"},503);}
}
export function releaseAt(metadata,ep,key="ps"){
 const date=metadata[String(ep)]?.release;
 if(typeof date==="string")return date?Date.parse(date+"T08:00:00+08:00"):0;
 if(key!=="ps")return 0;
 return ep<4?0:ep===4?Date.parse("2026-11-09T08:00:00+08:00"):Date.parse("2026-11-23T08:00:00+08:00")+(ep-5)*7*864e5;
}
export const episodeObject=(ep,key="ps")=>episodeStorageKey(key,ep);
async function seriesInventory(bucket){
 const objects=[];let cursor;
 for(let page=0;page<20;page++){
  const result=await bucket.list({prefix:"series/",limit:1000,...(cursor?{cursor}:{})});
  objects.push(...result.objects);
  if(!result.truncated)return {objects,truncated:false};
  if(!result.cursor||result.cursor===cursor)break;
  cursor=result.cursor;
 }
 return {objects,truncated:true};
}
export async function paidAvailability(req,env){
 if(req.method!=="GET")return json({error:"Method not allowed"},405);
 try{
  const [listing,publicListing,metadata,catalog]=await Promise.all([env.PAID_VIDEOS.list({prefix:PREFIX,limit:1000}),env.VIDEOS.list({prefix:PREFIX,limit:1000}),cmsList(env),purchaseCatalog(env)]);
  const publicEpisodes={};for(const item of publicListing.objects){const m=item.key.slice(PREFIX.length).match(/^ps-ep(\d{2})\.mp4$/);if(m&&validPaidEp(+m[1]))publicEpisodes[+m[1]]=true;}
  const episodes={};for(const item of listing.objects){const m=item.key.slice(PREFIX.length).match(/^ps-ep(\d{2})\.mp4$/);if(!m||!validPaidEp(+m[1]))continue;const ep=+m[1];const when=releaseAt(metadata,ep);
   episodes[ep]={uploaded:true,released:Number.isFinite(when)&&when<=Date.now()};
  }
  const production=liveMode(env),seriesEpisodes={ps:episodes};
  const hasOther=Object.entries(catalog).some(([key,cfg])=>key!=="ps"&&cfg.count);
  const [newPrivate,newPublic]=hasOther?await Promise.all([seriesInventory(env.PAID_VIDEOS),seriesInventory(env.VIDEOS)]):[{objects:[]},{objects:[]}];
  if(newPrivate.truncated||newPublic.truncated)throw Error("Series inventory too large to verify.");
  const newNames=new Set(newPrivate.objects.map(o=>o.key));
  for(const [key,cfg] of Object.entries(catalog)){
    let privateFiles=listing,publicFiles=publicListing,items=episodes;
    if(key!=="ps"){
      items={};seriesEpisodes[key]=items;
      if(cfg.count){
        privateFiles=newPrivate;publicFiles=newPublic;
        for(let n=1;n<=cfg.count;n++)if(newNames.has(episodeObject(n,key)))items[n]={uploaded:true,released:releaseAt(cfg.episodeInfo||{},n,key)<=Date.now()};
      }
    }
    if(production){
      const publicNames=new Set(publicFiles.objects.map(o=>o.key));
      cfg.sellableEpisodes=cfg.enabled&&!privateFiles.truncated&&!publicFiles.truncated?cfg.premiumEpisodes.filter(n=>items[n]?.uploaded&&items[n]?.released&&!publicNames.has(episodeObject(n,key))):[];
      cfg.liveSupported=true;cfg.passAvailable=cfg.sellableEpisodes.length>0;
    }
  }
  return json({episodes,publicEpisodes,seriesEpisodes,catalog,paymentMode:production?"live":"test",testMode:!production,checkoutReady:production?liveReady(env):ready(env)});
 }catch{return json({error:"Availability unavailable",testMode:true,checkoutReady:false},503);}
}
export async function paymentsAPI(req,env){
 if(!isPublicOrigin(req.headers.get("Origin")))return json({error:"Forbidden"},403);
 if(req.method==="OPTIONS")return new Response(null,{status:204,headers:CORS});
 if(req.method!=="POST")return json({error:"Method not allowed"},405);
 if(!env.VIEWER_DATA||!env.FEATURE_LIMITER)return json({error:"Unavailable"},503);
 if(!(await env.FEATURE_LIMITER.limit({key:req.headers.get("CF-Connecting-IP")||"unknown"})).success)return json({error:"Try again in a minute"},429);
 let person;try{person=await authenticatedViewer((req.headers.get("Authorization")||"").replace(/^Bearer /,""),env);}catch{return json({error:"Sign in with Google again."},401);}
 if(!person.email)return json({error:"A verified Google account email is required."},401);
 const {uid,email}=person;
 let b;try{const raw=await req.text();if(raw.length>8192)return json({error:"Too large"},413);b=JSON.parse(raw);}catch{return json({error:"Invalid request"},400);}
 try{
  if(b.action==="status")return json({...await purchase(env,uid,{action:"status"}),checkoutReady:ready(env),testMode:true,email});
  if(!ready(env))return json({error:"Sandbox Checkout is not connected. Please try later."},503);
  if(b.action==="preview"){
    if((b.seriesKey??"ps")!=="ps"||!validPaidEp(b.ep))return json({error:"Invalid sandbox sample episode"},400);
    const grants=await purchase(env,uid,{action:"status"});
    if(!grants.series&&!grants.episodes.includes(b.ep))return json({error:"Test purchase required"},403);
    if(!await env.PAID_VIDEOS.head("test/preview.mp4"))return json({error:"No sandbox sample video has been uploaded."},404);
    const expires=Math.floor(Date.now()/1000)+300,nonce=crypto.randomUUID(),payload=expires+"."+nonce;
    const key=await crypto.subtle.importKey("raw",encoder.encode(env.STRIPE_SECRET_KEY),{name:"HMAC",hash:"SHA-256"},false,["sign"]);
    const signature=hex(await crypto.subtle.sign("HMAC",key,encoder.encode("pluffy-test-preview-v1:"+payload)));
    return json({url:"https://pluffy-studio.tonysigan.workers.dev/api/test-video?ticket="+payload+"."+signature});
  }
  if(b.action==="confirm"){
    if(!sidOK(b.session))return json({error:"Invalid checkout session"},400);
    const p=await complete(env,b.session,uid);if(!p)return json({error:"Payment is not verified for this account. Use the same Google account and try again."},409);
    return json({...p,checkoutReady:true,testMode:true});
  }
  if(b.action==="cancel"){
   const {pending}=await purchase(env,uid,{action:"pending"});
   const result=await cancelOrder(env,uid,pending);
   return json({...await purchase(env,uid,{action:"status"}),result,checkoutReady:true,testMode:true,email});
  }
  if(b.action==="checkout"){
   if(liveMode(env))return json({error:"Test checkout is closed. Refresh for real purchases."},409);
   const key=b.seriesKey??"ps",catalog=await purchaseCatalog(env),cfg=seriesKey(key)&&Object.hasOwn(catalog,key)?catalog[key]:null;
   if(!cfg?.enabled)return json({error:"This series is not available for sandbox purchases yet."},409);
   const plan=purchasePlan(b.plan,b.ep,key,cfg.title);if(!plan||plan.plan==="episode"&&!isPremium(cfg,plan.ep))return json({error:"Invalid premium episode"},400);
   const old=(await purchase(env,uid,{action:"status"})).purchases?.[key];if(old?.series||plan.plan==="episode"&&old?.episodes.includes(plan.ep))return json({error:"Already unlocked in sandbox"},409);
   const customer=await stripeCustomer(env,uid,email);
   const reserve=await purchase(env,uid,{action:"reserve",seriesKey:key,plan:plan.plan,ep:plan.ep,customer});
   if(reserve.owned||reserve.paid)return json({error:"Already unlocked. No payment is needed."},409);
   if(reserve.blocked)return json({error:"Another checkout is open. Resume or cancel it under Your purchases before starting a different checkout."},409);
   if(reserve.session){
    // Previously created sessions without an account-bound Stripe customer must be expired first.
    if(reserve.customer!==customer){
      const result=await cancelOrder(env,uid,{series_key:key,plan:plan.plan,ep:plan.ep,session_id:reserve.session});
      return json({error:result==="paid"?"Payment already completed. Your unlock was restored.":"Your old checkout has been cancelled. Please start again to use your verified email."},409);
    }
    const s=await stripe(env,"checkout/sessions/"+encodeURIComponent(reserve.session));
    if(s.client_reference_id!==uid||s.customer!==customer||s.metadata?.uid!==uid||s.metadata?.series!==key||s.metadata?.plan!==plan.plan||Number(s.metadata?.ep)!==plan.ep)throw Error("Checkout mismatch");
    if(s.payment_status==="paid"){await complete(env,s.id,uid);return json({error:"Purchase already completed. No additional payment is needed."},409);}
    if(s.status==="open"&&s.url)return json({url:s.url});
    if(s.status!=="expired")return json({error:"Checkout is pending. Try again later."},409);
    await purchase(env,uid,{action:"expire",seriesKey:key,plan:plan.plan,ep:plan.ep,id:s.id});
    return json({error:"Checkout expired. Please try again."},409);
   }
   const returnURL=siteForOrigin(req.headers.get("Origin"))+"pluffy-unlock.html?series="+encodeURIComponent(key)+"&ep="+(plan.ep||cfg.premiumEpisodes?.[0]||cfg.free+1);
   const form=new URLSearchParams({mode:"payment",customer,success_url:returnURL+"&session_id={CHECKOUT_SESSION_ID}",cancel_url:returnURL,"line_items[0][price_data][currency]":"usd","line_items[0][price_data][unit_amount]":String(plan.price),"line_items[0][price_data][product_data][name]":plan.title+" (TEST)","line_items[0][quantity]":"1","payment_method_types[0]":"card",client_reference_id:uid,"metadata[app]":"pluffyminis-sandbox-v4","metadata[uid]":uid,"metadata[series]":key,"metadata[plan]":plan.plan,"metadata[ep]":String(plan.ep)});
   const s=await stripe(env,"checkout/sessions",form,"pluffy-test-"+reserve.order);
   if(!sidOK(s.id)||s.livemode!==false||s.customer!==customer||typeof s.url!=="string"||!s.url.startsWith("https://checkout.stripe.com/"))throw Error("Invalid Stripe response");
   await purchase(env,uid,{action:"record",seriesKey:key,plan:plan.plan,ep:plan.ep,order:reserve.order,id:s.id});return json({url:s.url});
  }
  return json({error:"Unknown action"},400);
 }catch{return json({error:"Checkout service unavailable. No access has been granted. Try again."},503);}
}

export async function testVideo(req,env){
 if(!ready(env)||!["GET","HEAD"].includes(req.method))return new Response(null,{status:404});
 const ticket=new URL(req.url).searchParams.get("ticket")||"";
 if(!/^\d{10}\.[a-f0-9-]{36}\.[a-f0-9]{64}$/.test(ticket))return new Response(null,{status:403});
 const [exp,nonce,sig]=ticket.split("."),now=Math.floor(Date.now()/1000);
 if(+exp<=now||+exp>now+300)return new Response(null,{status:403});
 const key=await crypto.subtle.importKey("raw",encoder.encode(env.STRIPE_SECRET_KEY),{name:"HMAC",hash:"SHA-256"},false,["verify"]);
 if(!await crypto.subtle.verify("HMAC",key,unhex(sig),encoder.encode("pluffy-test-preview-v1:"+exp+"."+nonce)))return new Response(null,{status:403});
 // The sandbox can ONLY play a dedicated non-premium sample, never episode objects.
 return streamObject(req,env.PAID_VIDEOS,"test/preview.mp4");
}
// Free episodes after the guest preview use short-lived playback tickets, separate from payments.
export const requiresViewerLogin=(ep,key="ps")=>episodeNumber(key,ep)&&ep>=4;
const freeTicketKey=env=>typeof env.PREMIUM_VIDEO_SECRET==="string"&&env.PREMIUM_VIDEO_SECRET.length>=32;
const freeKey=env=>crypto.subtle.importKey("raw",encoder.encode(env.PREMIUM_VIDEO_SECRET),{name:"HMAC",hash:"SHA-256"},false,["sign","verify"]);
export async function signFreeTicket(env,ep,expires,key="ps"){
 const payload=[ep,expires,hex(crypto.getRandomValues(new Uint8Array(16)))].join(".");
 return payload+"."+hex(await crypto.subtle.sign("HMAC",await freeKey(env),encoder.encode((key==="ps"?"pluffy-free-v1:":"pluffy-free-v2:"+key+":")+payload)));
}
export async function validFreeTicket(env,ep,ticket,now=Math.floor(Date.now()/1000),key="ps"){
 if(!freeTicketKey(env)||!requiresViewerLogin(ep,key)||typeof ticket!=="string")return false;
 const m=/^(\d{1,3})\.(\d{10})\.([a-f0-9]{32})\.([a-f0-9]{64})$/.exec(ticket);
 if(!m||+m[1]!==ep||+m[2]<=now||+m[2]>now+1800)return false;
 return crypto.subtle.verify("HMAC",await freeKey(env),unhex(m[4]),encoder.encode((key==="ps"?"pluffy-free-v1:":"pluffy-free-v2:"+key+":")+m.slice(1,4).join(".")));
}
export async function freeWatch(req,env){
 if(!isPublicOrigin(req.headers.get("Origin")))return json({error:"Unapproved origin"},403);
 if(req.method==="OPTIONS")return new Response(null,{status:204,headers:CORS});
 if(req.method!=="POST")return json({error:"Method not allowed"},405);
 if(!freeTicketKey(env))return json({error:"Viewer playback unavailable."},503);
 try{await authenticatedViewer((req.headers.get("Authorization")||"").replace(/^Bearer /,""),env);}catch{return json({error:"Sign in with Google again."},401);}
 try{
  const body=await req.text();if(body.length>2048)return json({error:"Invalid request"},400);
  const key=JSON.parse(body||"{}").seriesKey??"ps";if(!seriesKey(key))return json({error:"Unknown series"},404);
  const catalog=await purchaseCatalog(env),cfg=catalog[key];if(!cfg)return json({error:"Unknown series"},404);
  const [metadata,privateList,publicList]=await Promise.all([key==="ps"?cmsList(env):cfg.episodeInfo||{},env.PAID_VIDEOS.list({prefix:episodePrefix(key),limit:1000}),key==="ps"?env.VIDEOS.list({prefix:PREFIX,limit:1000}):{objects:[]}]);
  if(privateList.truncated||publicList.truncated)return json({error:"Video inventory unavailable."},503);
  const names=new Set([...privateList.objects,...publicList.objects].map(o=>o.key));
  const expires=Math.floor(Date.now()/1000)+1800,urls={};
  await Promise.all(Array.from({length:cfg.count},(_,i)=>i+1).filter(ep=>requiresViewerLogin(ep,key)&&!isPremium(cfg,ep)&&releaseAt(metadata,ep,key)<=Date.now()&&names.has(episodeObject(ep,key))).map(async ep=>{
   urls[ep]="https://pluffy-studio.tonysigan.workers.dev/api/free-video?ep="+ep+(key==="ps"?"":"&series="+encodeURIComponent(key))+"&ticket="+await signFreeTicket(env,ep,expires,key);
  }));
  return json({urls,expiresAt:expires*1000});
 }catch{return json({error:"Viewer playback unavailable."},503);}
}
export async function freeVideo(req,env){
 if(!["GET","HEAD"].includes(req.method))return new Response(null,{status:405});
 const u=new URL(req.url),ep=Number(u.searchParams.get("ep")),key=u.searchParams.get("series")||"ps";
 if(!episodeNumber(key,ep))return new Response(null,{status:404});
 try{
  if(requiresViewerLogin(ep,key)&&!await validFreeTicket(env,ep,u.searchParams.get("ticket"),Math.floor(Date.now()/1000),key))return new Response(null,{status:403,headers:{"Cache-Control":"no-store"}});
  const catalog=await purchaseCatalog(env),cfg=catalog[key],metadata=key==="ps"?await cmsList(env):cfg?.episodeInfo||{};
  if(!cfg||ep>cfg.count||isPremium(cfg,ep)||!(releaseAt(metadata,ep,key)<=Date.now()))return new Response(null,{status:403,headers:{"Cache-Control":"no-store"}});
  // A verified private copy takes precedence. During migration, signed viewers can use the old bucket.
  const name=episodeObject(ep,key);
  const bucket=key!=="ps"||await env.PAID_VIDEOS.head(name)?env.PAID_VIDEOS:env.VIDEOS;
  return await streamObject(req,bucket,name);
 }catch{return new Response(null,{status:503,headers:{"Cache-Control":"no-store"}});
 }
}
// Admin-only operation (called by the authenticated, CSRF-protected Studio route).
// Verify source and destination content before removing the re-creatable public object.
async function hashObject(object){
 if(!object?.body)throw Error("Video could not be read.");
 const digest=new crypto.DigestStream("SHA-256");await object.body.pipeTo(digest);return hex(await digest.digest);
}
export async function protectFreeEpisode(env,ep){
 if(!requiresViewerLogin(ep))throw Error("Only episodes 4–40 can be protected here.");
 const name=episodeObject(ep),source=await env.VIDEOS.get(name);
 if(!source?.body){if(await env.PAID_VIDEOS.head(name))return "Already private.";throw Error("No uploaded video found.");}
 const digest=await hashObject(source);
 let dest=await env.PAID_VIDEOS.head(name);
 if(!dest){
  const copy=await env.VIDEOS.get(name,{onlyIf:{etagMatches:source.etag}});
  if(!copy?.body||copy.version!==source.version)throw Error("Public video changed. Retry without uploading at the same time.");
  const pipe=new FixedLengthStream(source.size);
  const pumping=copy.body.pipeTo(pipe.writable);
  const writing=env.PAID_VIDEOS.put(name,pipe.readable,{onlyIf:{etagDoesNotMatch:"*"},sha256:digest,httpMetadata:source.httpMetadata,customMetadata:source.customMetadata});
  const [result]=await Promise.all([writing,pumping]);if(!result)throw Error("A private video already exists. Refresh and retry.");
  dest=await env.PAID_VIDEOS.head(name);
 }
 if(!dest||dest.size!==source.size)throw Error("Private video does not match; the public copy was retained.");
 const destHash=dest.checksums?.sha256?hex(new Uint8Array(dest.checksums.sha256)):await hashObject(await env.PAID_VIDEOS.get(name));
 if(destHash!==digest)throw Error("Private video does not match; the public copy was retained.");
 const [latestPublic,latestPrivate]=await Promise.all([env.VIDEOS.head(name),env.PAID_VIDEOS.head(name)]);
 if(!latestPublic||latestPublic.version!==source.version||!latestPrivate||latestPrivate.version!==dest.version)throw Error("Video changed during verification; stopped without deletion.");
 await env.VIDEOS.delete(name);
 if(await env.VIDEOS.head(name))throw Error("Public copy still exists. Check storage before trying again.");
 return "Verified private copy; public file removed.";
}
export async function streamObject(req,bucket,name){
 const object=await bucket.head(name);if(!object)return new Response(null,{status:404});
 const headers=new Headers({"Content-Type":"video/mp4","Accept-Ranges":"bytes","Cache-Control":"private, no-store","X-Content-Type-Options":"nosniff","Referrer-Policy":"no-referrer","Access-Control-Allow-Origin":ORIGIN});
 if(req.method==="HEAD"){headers.set("Content-Length",String(object.size));return new Response(null,{headers});}
 const range=req.headers.get("Range");let offset=0,length=object.size;
 if(range){
  const match=range.match(/^bytes=(\d*)-(\d*)$/);
  if(!match||(!match[1]&&!match[2]))return new Response(null,{status:416,headers:{"Content-Range":"bytes */"+object.size}});
  if(match[1]){offset=Number(match[1]);length=match[2]?Math.min(Number(match[2]),object.size-1)-offset+1:object.size-offset;}
  else{length=Math.min(Number(match[2]),object.size);offset=object.size-length;}
  if(!Number.isSafeInteger(offset)||!Number.isSafeInteger(length)||offset<0||offset>=object.size||length<1)return new Response(null,{status:416,headers:{"Content-Range":"bytes */"+object.size}});
  headers.set("Content-Range","bytes "+offset+"-"+(offset+length-1)+"/"+object.size);
 }
 headers.set("Content-Length",String(length));
 const data=await bucket.get(name,range?{range:{offset,length}}:undefined);
 if(!data)return new Response(null,{status:404});return new Response(data.body,{status:range?206:200,headers});
}

