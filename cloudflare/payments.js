// Stripe Checkout sandbox integration. Never store keys in public JS or git.
// Live charges and production video delivery deliberately remain disabled until sandbox acceptance.
import { identity } from "./viewer-features.js";
import { cmsList } from "./studio-cms.js";
const ORIGIN="https://tonysigan-rgb.github.io";
const SITE=ORIGIN+"/tony-sigan-portfolio/";
const PREFIX="P.S. I Think, I Like You/";
const STRIPE="https://api.stripe.com/v1/";
const CORS={"Access-Control-Allow-Origin":ORIGIN,"Access-Control-Allow-Methods":"GET, POST, OPTIONS","Access-Control-Allow-Headers":"Content-Type, Authorization","Cache-Control":"no-store","Vary":"Origin","X-Content-Type-Options":"nosniff"};
const json=(b,status=200)=>Response.json(b,{status,headers:CORS});
export const validPaidEp=n=>Number.isInteger(n)&&n>=9&&n<=40;
const uidOK=id=>typeof id==="string"&&/^[a-f0-9]{64}$/.test(id);
const sidOK=id=>typeof id==="string"&&/^cs_test_[A-Za-z0-9_]{10,180}$/.test(id);
const testKey=env=>/^(sk|rk)_test_/.test(env.STRIPE_SECRET_KEY||"");
const webhookReady=env=>/^whsec_/.test(env.STRIPE_WEBHOOK_SECRET||"");
const ready=env=>testKey(env)&&webhookReady(env);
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
function purchasePlan(plan,ep){
 if(plan==="series")return {plan,ep:0,price:699,title:"P.S. I Think, I Like You – Full Series Pass (EP09–40)"};
 if(plan==="episode"&&validPaidEp(ep))return {plan,ep,price:99,title:"P.S. I Think, I Like You – Episode "+ep};
 return null;
}
export function verifiedSession(s,expectedUid){
 const m=s?.metadata,ep=Number(m?.ep),plan=purchasePlan(m?.plan,ep);
 if(!sidOK(s?.id)||s?.object!=="checkout.session"||s?.livemode!==false||s?.mode!=="payment"||s?.status!=="complete"||s?.payment_status!=="paid"||s?.currency!=="usd"||m?.app!=="pluffyminis-sandbox-v1"||m?.series!=="ps"||!uidOK(m?.uid)||s?.client_reference_id!==m.uid||!plan||plan.ep!==ep||s.amount_total!==plan.price||(expectedUid&&m.uid!==expectedUid))return null;
 return {id:s.id,uid:m.uid,plan:plan.plan,ep:plan.ep,amount:plan.price};
}
async function stripe(env,path,body,idempotency){
 if(!testKey(env))throw Error("Stripe sandbox key not configured");
 const r=await fetch(STRIPE+path,{method:body?"POST":"GET",headers:{Authorization:"Bearer "+env.STRIPE_SECRET_KEY,...(body?{"Content-Type":"application/x-www-form-urlencoded"}:{}),...(idempotency?{"Idempotency-Key":idempotency}:{})},...(body?{body}:{}),signal:AbortSignal.timeout(12000)});
 if(!r.ok)throw Error("Stripe sandbox request failed");return r.json();
}
async function complete(env,id,expectedUid){
 if(!sidOK(id))return null;
 const session=await stripe(env,"checkout/sessions/"+encodeURIComponent(id));
 const valid=verifiedSession(session,expectedUid);
 if(!valid)return null;
 const result=await purchase(env,valid.uid,{action:"fulfill",id:valid.id,plan:valid.plan,ep:valid.ep,amount:valid.amount});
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
 if(s?.metadata?.app!=="pluffyminis-sandbox-v1")return json({received:true});
 try{
  if(s.payment_status==="paid"){const result=await complete(env,s.id);if(!result)return json({error:"Unable to verify purchase"},503);}
  return json({received:true});
 }catch{return json({error:"Retry delivery"},503);}
}
export async function paidAvailability(req,env){
 if(req.method!=="GET")return json({error:"Method not allowed"},405);
 try{
  const [listing,metadata]=await Promise.all([env.PAID_VIDEOS.list({prefix:PREFIX,limit:1000}),cmsList(env)]);
  const episodes={};for(const item of listing.objects){const m=item.key.slice(PREFIX.length).match(/^ps-ep(\d{2})\.mp4$/);if(!m||!validPaidEp(+m[1]))continue;const ep=+m[1];const date=metadata[String(ep)]?.release;
   // Public schedule defaults to weekly Mondays after EP05 on 23 November.
   const when=typeof date==="string"?(date?Date.parse(date+"T08:00:00+08:00"):0):Date.parse("2026-11-23T08:00:00+08:00")+(ep-5)*7*864e5;
   episodes[ep]={uploaded:true,released:Number.isFinite(when)&&when<=Date.now()};
  }
  return json({episodes,testMode:true,checkoutReady:ready(env)});
 }catch{return json({error:"Availability unavailable",testMode:true,checkoutReady:false},503);}
}
export async function paymentsAPI(req,env){
 if(req.headers.get("Origin")!==ORIGIN)return json({error:"Forbidden"},403);
 if(req.method==="OPTIONS")return new Response(null,{status:204,headers:CORS});
 if(req.method!=="POST")return json({error:"Method not allowed"},405);
 if(!env.VIEWER_DATA||!env.FEATURE_LIMITER)return json({error:"Unavailable"},503);
 if(!(await env.FEATURE_LIMITER.limit({key:req.headers.get("CF-Connecting-IP")||"unknown"})).success)return json({error:"Try again in a minute"},429);
 let uid;try{uid=await identity((req.headers.get("Authorization")||"").replace(/^Bearer /,""));}catch{return json({error:"Sign in with Google again."},401);}
 let b;try{const raw=await req.text();if(raw.length>8192)return json({error:"Too large"},413);b=JSON.parse(raw);}catch{return json({error:"Invalid request"},400);}
 try{
  if(b.action==="status")return json({...await purchase(env,uid,{action:"status"}),checkoutReady:ready(env),testMode:true});
  if(!ready(env))return json({error:"Sandbox Checkout is not connected. Please try later."},503);
  if(b.action==="preview"){
    if(!validPaidEp(b.ep))return json({error:"Invalid episode"},400);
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
  if(b.action==="checkout"){
   const plan=purchasePlan(b.plan,b.ep);if(!plan)return json({error:"Invalid purchase"},400);
   const old=await purchase(env,uid,{action:"status"});if(old.series||plan.plan==="episode"&&old.episodes.includes(plan.ep))return json({error:"Already unlocked in sandbox"},409);
   // Reuse an open Checkout Session for this viewer and item, to minimize duplicates.
   const reserve=await purchase(env,uid,{action:"reserve",plan:plan.plan,ep:plan.ep});
   if(reserve.session){const s=await stripe(env,"checkout/sessions/"+encodeURIComponent(reserve.session));if(s.status==="open"&&s.url)return json({url:s.url});if(s.payment_status==="paid"){await complete(env,s.id,uid);return json({error:"Purchase already completed. Refresh your unlocks."},409);}if(s.status!=="expired")return json({error:"Checkout is pending. Try again later."},409);await purchase(env,uid,{action:"expire",plan:plan.plan,ep:plan.ep,id:s.id});return json({error:"Checkout expired. Please try again."},409);}
   const form=new URLSearchParams({mode:"payment",success_url:SITE+"pluffy-unlock.html?ep="+(plan.ep||9)+"&session_id={CHECKOUT_SESSION_ID}",cancel_url:SITE+"pluffy-unlock.html?ep="+(plan.ep||9),"line_items[0][price_data][currency]":"usd","line_items[0][price_data][unit_amount]":String(plan.price),"line_items[0][price_data][product_data][name]":plan.title+" (TEST)","line_items[0][quantity]":"1","payment_method_types[0]":"card",client_reference_id:uid,"metadata[app]":"pluffyminis-sandbox-v1","metadata[uid]":uid,"metadata[series]":"ps","metadata[plan]":plan.plan,"metadata[ep]":String(plan.ep)});
   const s=await stripe(env,"checkout/sessions",form,"pluffy-test-"+reserve.order);
   if(!sidOK(s.id)||s.livemode!==false||typeof s.url!=="string"||!s.url.startsWith("https://checkout.stripe.com/"))throw Error("Invalid Stripe response");
   await purchase(env,uid,{action:"record",plan:plan.plan,ep:plan.ep,order:reserve.order,id:s.id});return json({url:s.url});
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
 const object=await env.PAID_VIDEOS.head("test/preview.mp4");if(!object)return new Response(null,{status:404});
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
 const data=await env.PAID_VIDEOS.get("test/preview.mp4",range?{range:{offset,length}}:undefined);
 if(!data)return new Response(null,{status:404});return new Response(data.body,{status:range?206:200,headers});
}
