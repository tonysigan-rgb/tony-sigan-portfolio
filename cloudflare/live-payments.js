import { isPublicOrigin, siteForOrigin } from "./public-origin.js";
// Live Stripe checkout. Sandbox data, API keys, customers and webhook are isolated.
import {authenticatedViewer} from "./viewer-features.js";
import {cmsList,purchaseCatalog,seriesKey,episodeNumber,episodePrefix,legacyBucketPrivate,siteLiveForRequest,maintenanceResponse} from "./studio-cms.js";
import {verifyStripeSignature,validPaidEp,isPremium,releaseAt,episodeObject,episodeVideoBucket,streamObject,liveMode,liveReady} from "./payments.js";
const ORIGIN="https://tonysigan-rgb.github.io",WORKER="https://pluffy-studio.tonysigan.workers.dev";
const APP="pluffyminis-live-v1",STRIPE="https://api.stripe.com/v1/";
const CORS={"Access-Control-Allow-Origin":ORIGIN,"Access-Control-Allow-Methods":"POST, OPTIONS","Access-Control-Allow-Headers":"Content-Type, Authorization","Cache-Control":"no-store","Vary":"Origin","X-Content-Type-Options":"nosniff"};
const json=(b,status=200)=>Response.json(b,{status,headers:CORS});
const uidOK=s=>typeof s==="string"&&/^[a-f0-9]{64}$/.test(s);
const sidOK=s=>typeof s==="string"&&/^cs_live_[A-Za-z0-9_]{10,180}$/.test(s);
const cidOK=s=>typeof s==="string"&&/^cus_[A-Za-z0-9]{6,180}$/.test(s);
const intentOK=s=>typeof s==="string"&&/^pi_[A-Za-z0-9_]{6,180}$/.test(s);
const keyReady=env=>/^(sk|rk)_live_/.test(env.STRIPE_LIVE_SECRET_KEY||"");
const ticketReady=env=>typeof env.PREMIUM_VIDEO_SECRET==="string"&&env.PREMIUM_VIDEO_SECRET.length>=32;
const webhookReady=env=>/^whsec_/.test(env.STRIPE_LIVE_WEBHOOK_SECRET||"");
const encoder=new TextEncoder();
const hex=b=>Array.from(new Uint8Array(b),x=>x.toString(16).padStart(2,"0")).join("");
const unhex=s=>Uint8Array.from(s.match(/../g),x=>parseInt(x,16));
const purchasePlan=(plan,ep,key)=>seriesKey(key)?(plan==="series"&&ep===0?{plan,ep:0,amount:699}:plan==="episode"&&episodeNumber(key,ep)?{plan,ep,amount:99}:null):null;
const account=(env,uid)=>env.VIEWER_DATA.get(env.VIEWER_DATA.idFromName("live-account:"+uid));
export async function livePurchase(env,uid,body){
 if(!uidOK(uid))throw Error("Invalid viewer");
 const r=await account(env,uid).fetch("https://viewer.internal/live-purchases",{method:"POST",body:JSON.stringify(body)});
 if(!r.ok)throw Error("Purchase storage unavailable");return r.json();
}
// Keep Stripe errors useful without logging raw Stripe messages, customer data, or keys.
const safeCode=s=>typeof s==="string"&&/^[a-z0-9_]{1,80}$/.test(s)?s:"";
const safeRequest=s=>typeof s==="string"&&/^req_[A-Za-z0-9]{6,100}$/.test(s)?s:"";
class StripeRequestError extends Error {
 constructor(stage,status,code,permission="",request=""){
  super("Stripe request was not confirmed");this.stage=stage;this.status=status;this.code=safeCode(code)||"stripe_error";this.permission=safeCode(permission);this.request=safeRequest(request);
 }
}
const stripeStage=(path,body)=>path.startsWith("customers")?(body?"customer_write":"customer_read"):path.startsWith("checkout/sessions")?(body?"checkout_write":"checkout_read"):path.startsWith("payment_intents")?"payment_intent_read":path.startsWith("charges")?"charge_read":"account_read";
async function stripe(env,path,body,idempotency){
 const stage=stripeStage(path,body);
 if(!keyReady(env))throw new StripeRequestError(stage,401,"key_not_configured");
 let r;try{r=await fetch(STRIPE+path,{method:body?"POST":"GET",headers:{Authorization:"Bearer "+env.STRIPE_LIVE_SECRET_KEY,...(body?{"Content-Type":"application/x-www-form-urlencoded"}:{}),...(idempotency?{"Idempotency-Key":idempotency}:{})},...(body?{body}:{}),signal:AbortSignal.timeout(20000)});}
 catch{throw new StripeRequestError(stage,0,"network_or_timeout");}
 const request=safeRequest(r.headers.get("Request-Id"));
 if(!r.ok){
  let e={};try{e=(await r.json()).error||{};}catch{}
  // Only a permission identifier from the error body is safe to retain.
  const permission=typeof e.message==="string"?(e.message.match(/\brak_[a-z0-9_]{1,70}\b/)||[])[0]:"";
  throw new StripeRequestError(stage,r.status,e.code||e.type,permission,request);
 }
 try{return await r.json();}catch{throw new StripeRequestError(stage,r.status,"invalid_response","",request);}
}
function stripeFailure(e,phase){
 if(e instanceof StripeRequestError)return {stage:e.stage,status:e.status,code:e.code,permission:e.permission,reference:e.request};
 return {stage:phase,status:0,code:"internal_error",permission:"",reference:""};
}
const explainFailure=d=>{
 const stage=({customer_write:"creating or updating the Stripe customer",customer_read:"checking the Stripe customer",checkout_write:"opening Stripe Checkout",checkout_read:"checking an existing Stripe checkout",payment_intent_read:"verifying the payment",charge_read:"checking the payment",account_read:"checking Stripe",customer_binding:"binding the verified account",order_reservation:"reserving the order",order_record:"recording the checkout",eligibility:"checking episode availability",status:"checking your purchases",confirm:"verifying your purchase",cancel:"cancelling checkout",watch:"checking playback"})[d.stage]||"processing checkout";
 const reason=d.status===401?"The live Stripe key was not accepted.":d.status===403?"Stripe refused the requested permission.":d.status===429?"Stripe rate-limited the request.":d.status>=500?"Stripe is temporarily unavailable.":d.status===400?"Stripe rejected a checkout parameter.":d.code==="network_or_timeout"?"Stripe did not respond in time.":"The payment service could not confirm the operation.";
 return "Payment service unavailable while "+stage+". "+reason+(d.permission?" Permission: "+d.permission+".":"")+(d.code!=="internal_error"?" Code: "+d.code+".":"")+(d.reference?" Reference: "+d.reference+".":"")+" No new access was granted. Restore purchases before retrying.";
};
// Creator-only, read-only health checks. Never create a customer, order, or charge.
export async function stripeLiveDiagnostics(env){
 const checks=[["Stripe account","account"],["Customers","customers?limit=1"],["Checkout sessions","checkout/sessions?limit=1"],["Payment intents","payment_intents?limit=1"],["Charges","charges?limit=1"]];
 const results=await Promise.all(checks.map(async ([label,path])=>{
  try{const data=await stripe(env,path);return {label,ok:true,...(path==="account"?{chargesEnabled:data.charges_enabled===true,detailsSubmitted:data.details_submitted===true}:{})};}
  catch(e){return {label,ok:false,...stripeFailure(e,"account_read")};}
 }));
 return {enabled:liveMode(env),configured:liveReady(env),checks:results};
}
export function verifiedLiveSession(s,expectedUid){
 const m=s?.metadata,ep=Number(m?.ep),plan=purchasePlan(m?.plan,ep,m?.series);
 if(!sidOK(s?.id)||s.object!=="checkout.session"||s.livemode!==true||s.mode!=="payment"||s.status!=="complete"||s.payment_status!=="paid"||s.currency!=="usd"||m?.app!==APP||!seriesKey(m.series)||!uidOK(m.uid)||s.client_reference_id!==m.uid||!plan||plan.amount!==s.amount_total||!cidOK(s.customer)||!intentOK(s.payment_intent)||(expectedUid&&m.uid!==expectedUid))return null;
 return {id:s.id,uid:m.uid,seriesKey:m.series,plan:plan.plan,ep,amount:plan.amount,customer:s.customer,intent:s.payment_intent};
}
async function customerFor(env,uid,email){
 const row=await livePurchase(env,uid,{action:"customer",email});
 const valid=c=>cidOK(c?.id)&&c.livemode===true&&!c.deleted&&c.metadata?.app===APP&&c.metadata?.uid===uid;
 let c=row.id?await stripe(env,"customers/"+encodeURIComponent(row.id)):await stripe(env,"customers",new URLSearchParams({email:row.email,"metadata[app]":APP,"metadata[uid]":uid}),"pluffy-live-customer-"+row.order);
 if(!valid(c)||row.id&&row.id!==c.id)throw Error("Customer mismatch");
 if(!row.id)await livePurchase(env,uid,{action:"customer_record",order:row.order,id:c.id});
 if(c.email!==email){c=await stripe(env,"customers/"+encodeURIComponent(c.id),new URLSearchParams({email}));if(!valid(c)||c.email!==email)throw Error("Customer email mismatch");}
 return c.id;
}
async function fulfill(env,id,uid){
 if(!sidOK(id))return null;
 const s=await stripe(env,"checkout/sessions/"+encodeURIComponent(id)),v=verifiedLiveSession(s,uid);if(!v)return null;
 // Validate the underlying payment intent independently and fail closed for fully refunded payments.
 const pi=await stripe(env,"payment_intents/"+encodeURIComponent(v.intent)+"?expand[]=latest_charge");
 if(pi.id!==v.intent||pi.livemode!==true||pi.status!=="succeeded"||pi.currency!=="usd"||pi.amount_received!==v.amount||pi.customer!==v.customer||pi.metadata?.app!==APP||pi.metadata.uid!==v.uid||pi.metadata.series!==v.seriesKey||pi.metadata.plan!==v.plan||Number(pi.metadata.ep)!==v.ep||!pi.latest_charge||typeof pi.latest_charge!=="object")return null;
 if(pi.latest_charge.refunded===true||pi.latest_charge.disputed===true)await livePurchase(env,v.uid,{action:"revoke",intent:v.intent});
 const result=await livePurchase(env,v.uid,{action:"fulfill",...v});
 return result.fulfilled?result:null;
}
async function cancel(env,uid,row){
 if(!row)return "none";
 const key={seriesKey:row.series_key||"ps",plan:row.plan,ep:row.ep};
 if(!row.session_id){const r=await livePurchase(env,uid,{action:"discard",...key,order:row.order_id});if(!r.ok)throw Error("Order changed");return "cancelled";}
 if(!sidOK(row.session_id))throw Error("Invalid live session");
 let s=await stripe(env,"checkout/sessions/"+encodeURIComponent(row.session_id));
 if(s.livemode!==true||s.client_reference_id!==uid||s.metadata?.app!==APP||s.metadata?.uid!==uid||s.metadata?.series!==key.seriesKey||s.metadata?.plan!==row.plan||Number(s.metadata?.ep)!==row.ep)throw Error("Checkout mismatch");
 if(s.payment_status==="paid"){if(!await fulfill(env,s.id,uid))throw Error("Unable to restore purchase");return "paid";}
 if(s.status==="open")s=await stripe(env,"checkout/sessions/"+encodeURIComponent(s.id)+"/expire",new URLSearchParams());
 if(s.status!=="expired"||s.payment_status==="paid")throw Error("Payment pending");
 await livePurchase(env,uid,{action:"expire",...key,id:s.id});return "cancelled";
}
export async function sellableEpisodes(env,key="ps"){
 if(!seriesKey(key))return {cfg:null,episodes:[]};
 const [catalog,listing,publicListing]=await Promise.all([purchaseCatalog(env),env.PAID_VIDEOS.list({prefix:episodePrefix(key),limit:1000}),env.VIDEOS.list({prefix:episodePrefix(key),limit:1000})]);
 const cfg=catalog[key],metadata=key==="ps"?await cmsList(env):cfg?.episodeInfo||{},privateKeys=new Set(listing.objects.map(x=>x.key)),publicKeys=new Set(publicListing.objects.map(x=>x.key));
 return {cfg,episodes:cfg?.enabled&&!listing.truncated&&!publicListing.truncated?Array.from({length:cfg.count},(_,i)=>i+1).filter(n=>isPremium(cfg,n)&&releaseAt(metadata,n,key)<=Date.now()&&(legacyBucketPrivate(env)?(privateKeys.has(episodeObject(n,key))||publicKeys.has(episodeObject(n,key))):(privateKeys.has(episodeObject(n,key))&&!publicKeys.has(episodeObject(n,key))))):[]};
}
async function mayWatch(env,uid,ep,key="ps"){
 if(!uidOK(uid)||!episodeNumber(key,ep))return false;
 const [catalog,grants]=await Promise.all([purchaseCatalog(env),livePurchase(env,uid,{action:"status"})]);
 const cfg=catalog[key],metadata=key==="ps"?await cmsList(env):cfg?.episodeInfo||{},owned=grants.purchases?.[key];
 return isPremium(cfg,ep)&&releaseAt(metadata,ep,key)<=Date.now()&&!!(owned?.series||owned?.episodes.includes(ep));
}
async function signTicket(env,uid,ep,expires,key){
 const payload=uid+"."+ep+"."+expires+"."+crypto.randomUUID();
 const k=await crypto.subtle.importKey("raw",encoder.encode(env.PREMIUM_VIDEO_SECRET),{name:"HMAC",hash:"SHA-256"},false,["sign"]);
 return payload+"."+hex(await crypto.subtle.sign("HMAC",k,encoder.encode((key==="ps"?"pluffy-premium-v1:":"pluffy-premium-v2:"+key+":")+payload)));
}
export async function premiumVideo(req,env){
 if(!ticketReady(env)||!["GET","HEAD"].includes(req.method))return new Response(null,{status:404});
 const u=new URL(req.url),key=u.searchParams.get("series")||"ps",ticket=u.searchParams.get("ticket")||"",m=/^([a-f0-9]{64})\.([1-9][0-9]{0,2})\.(\d{10})\.([a-f0-9-]{36})\.([a-f0-9]{64})$/.exec(ticket);
 if(!m)return new Response(null,{status:403,headers:{"Cache-Control":"no-store"}});
 const [,uid,n,exp,nonce,sig]=m,ep=Number(n),now=Math.floor(Date.now()/1000);
 if(!episodeNumber(key,ep)||+exp<=now||+exp>now+1800)return new Response(null,{status:403,headers:{"Cache-Control":"no-store"}});
 try{
  const k=await crypto.subtle.importKey("raw",encoder.encode(env.PREMIUM_VIDEO_SECRET),{name:"HMAC",hash:"SHA-256"},false,["verify"]);
  if(!await crypto.subtle.verify("HMAC",k,unhex(sig),encoder.encode((key==="ps"?"pluffy-premium-v1:":"pluffy-premium-v2:"+key+":")+[uid,n,exp,nonce].join(".")))||!await mayWatch(env,uid,ep,key))return new Response(null,{status:403,headers:{"Cache-Control":"no-store"}});
  const name=episodeObject(ep,key),bucket=await episodeVideoBucket(env,name);
  return bucket?await streamObject(req,bucket,name):new Response(null,{status:404,headers:{"Cache-Control":"no-store"}});
 }catch{return new Response(null,{status:503,headers:{"Cache-Control":"no-store"}});}
}
export async function livePaymentsAPI(req,env){
 if(!isPublicOrigin(req.headers.get("Origin")))return json({error:"Forbidden"},403);
 if(req.method==="OPTIONS")return new Response(null,{status:204,headers:CORS});
 if(req.method!=="POST")return json({error:"Method not allowed"},405);
 if(!env.VIEWER_DATA||!env.FEATURE_LIMITER)return json({error:"Unavailable"},503);
 if(!(await env.FEATURE_LIMITER.limit({key:req.headers.get("CF-Connecting-IP")||"unknown"})).success)return json({error:"Try again shortly"},429);
 let viewer;try{viewer=await authenticatedViewer((req.headers.get("Authorization")||"").replace(/^Bearer /,""),env);}catch{return json({error:"Sign in with Google again."},401);}
 if(!viewer.email)return json({error:"A verified email is required."},401);
 const {uid,email}=viewer;
 let b;try{const raw=await req.text();if(raw.length>8192)return json({error:"Too large"},413);b=JSON.parse(raw);}catch{return json({error:"Invalid request"},400);}
 let phase="status";
 const status=async extra=>json({...await livePurchase(env,uid,{action:"status"}),...extra,checkoutReady:liveReady(env),testMode:false,email});
 try{
  if(b.action==="status")return await status({});
  if(["checkout","watch"].includes(b.action)&&!await siteLiveForRequest(req,env).catch(()=>false))return maintenanceResponse();
  if(b.action==="watch"){phase="watch";
   const key=b.seriesKey;if(!seriesKey(key)||!ticketReady(env)||!await mayWatch(env,uid,b.ep,key))return json({error:"A real purchase and released episode are required."},403);
   if(!await episodeVideoBucket(env,episodeObject(b.ep,key)))return json({error:"Episode video is not available yet."},404);
   return json({url:WORKER+"/api/premium-video?series="+encodeURIComponent(key)+"&ticket="+await signTicket(env,uid,b.ep,Math.floor(Date.now()/1000)+1800,key)});
  }
  // Closing new checkout does not prevent fulfillment or cancellation of existing orders.
  if(!keyReady(env))return json({error:"Live payments are not configured."},503);
  if(b.action==="confirm"){phase="confirm";
   if(!sidOK(b.session))return json({error:"Invalid live checkout session"},400);
   const p=await fulfill(env,b.session,uid);
   if(!p)return json({error:"Payment is not verified for this account. Try restoring purchases."},409);
   return await status({});
  }
  if(b.action==="cancel"){phase="cancel";const {pending}=await livePurchase(env,uid,{action:"pending"});return await status({result:await cancel(env,uid,pending)});}
  if(b.action!=="checkout")return json({error:"Unknown action"},400);
  if(!liveReady(env))return json({error:"Real payments are not open yet."},503);
  const key=b.seriesKey;if(!seriesKey(key))return json({error:"Unknown series."},409);
  const plan=purchasePlan(b.plan,b.plan==="series"?0:b.ep,key);if(!plan)return json({error:"Invalid purchase"},400);
  phase="eligibility";const {cfg,episodes}=await sellableEpisodes(env,key);
  if(!episodes.length||plan.plan==="episode"&&!episodes.includes(plan.ep))return json({error:"This episode is not ready for real purchase yet."},409);
  const grants=(await livePurchase(env,uid,{action:"status"})).purchases?.[key];if(grants?.series||plan.plan==="episode"&&grants?.episodes.includes(plan.ep))return json({error:"Already purchased. No payment needed."},409);
  phase="customer_binding";const customer=await customerFor(env,uid,email),body={seriesKey:key,plan:plan.plan,ep:plan.ep,customer};
  phase="order_reservation";const reserve=await livePurchase(env,uid,{action:"reserve",...body});
  if(reserve.owned||reserve.paid)return json({error:"This item was already purchased. Restore purchases or contact support."},409);
  if(reserve.blocked)return json({error:"Another checkout is open. Resume or cancel it first."},409);
  if(reserve.session){
   if(reserve.customer!==customer)throw Error("Customer mismatch");
   const s=await stripe(env,"checkout/sessions/"+encodeURIComponent(reserve.session));
   if(s.id!==reserve.session||s.livemode!==true||s.customer!==customer||s.client_reference_id!==uid||s.metadata?.app!==APP||s.metadata?.uid!==uid||s.metadata?.series!==key||s.metadata?.plan!==plan.plan||Number(s.metadata?.ep)!==plan.ep)throw Error("Session mismatch");
   if(s.payment_status==="paid"){await fulfill(env,s.id,uid);return json({error:"Payment already completed. Restore purchases."},409);}
   if(s.status==="open"&&typeof s.url==="string"&&s.url.startsWith("https://checkout.stripe.com/"))return json({url:s.url});
   if(s.status==="expired")await livePurchase(env,uid,{action:"expire",...body,id:s.id});
   return json({error:"Checkout is expired or pending. Restore purchases or try again."},409);
  }
  const returnURL=siteForOrigin(req.headers.get("Origin"))+"pluffy-unlock.html?series="+encodeURIComponent(key)+"&ep="+(plan.ep||episodes[0])+"&mode=live";
  const title=cfg.title+(plan.plan==="series"?" – Full Series Pass":" – Episode "+plan.ep);
  const form=new URLSearchParams({mode:"payment",customer,success_url:returnURL+"&session_id={CHECKOUT_SESSION_ID}",cancel_url:returnURL,"line_items[0][price_data][currency]":"usd","line_items[0][price_data][unit_amount]":String(plan.amount),"line_items[0][price_data][product_data][name]":title,"line_items[0][quantity]":"1","payment_method_types[0]":"card",client_reference_id:uid});
  if(plan.plan==="series")form.set("line_items[0][price_data][product_data][description]","One-time access to premium episodes of this series as they are released. No recurring payment.");
  for(const [k,v] of Object.entries({app:APP,uid,series:key,plan:plan.plan,ep:String(plan.ep)})){form.set("metadata["+k+"]",v);form.set("payment_intent_data[metadata]["+k+"]",v);}
  phase="checkout_write";const s=await stripe(env,"checkout/sessions",form,"pluffy-live-"+reserve.order);
  if(!sidOK(s.id)||s.livemode!==true||s.customer!==customer||typeof s.url!=="string"||!s.url.startsWith("https://checkout.stripe.com/"))throw Error("Invalid live Stripe response");
  phase="order_record";await livePurchase(env,uid,{action:"record",...body,order:reserve.order,id:s.id});
  return json({url:s.url});
 }catch(e){const issue=stripeFailure(e,phase);console.warn("pluffy-live-payment-failed",JSON.stringify(issue));return json({error:explainFailure(issue),code:issue.code,reference:issue.reference||null},503);}
}
export async function stripeLiveWebhook(req,env){
 if(req.method!=="POST")return json({error:"Method not allowed"},405);
 if(!keyReady(env)||!webhookReady(env))return json({error:"Live webhook not configured"},503);
 if(Number(req.headers.get("Content-Length")||0)>262144)return json({error:"Too large"},413);
 const raw=await req.text();if(raw.length>262144)return json({error:"Too large"},413);
 if(!await verifyStripeSignature(raw,req.headers.get("Stripe-Signature"),env.STRIPE_LIVE_WEBHOOK_SECRET))return json({error:"Invalid signature"},400);
 let event;try{event=JSON.parse(raw);}catch{return json({error:"Bad payload"},400);}
 if(event.livemode!==true)return json({error:"Live mode only"},400);
 const obj=event.data?.object;
 try{
  if(["checkout.session.completed","checkout.session.async_payment_succeeded"].includes(event.type)&&obj?.metadata?.app===APP&&obj.payment_status==="paid"){
   if(!await fulfill(env,obj.id))return json({error:"Unable to verify purchase"},503);
  }else if(event.type==="charge.refunded"&&obj?.refunded===true||event.type==="charge.dispute.created"){
   const intent=obj?.payment_intent;
   if(intentOK(intent)){
    const pi=await stripe(env,"payment_intents/"+encodeURIComponent(intent));
    if(pi.livemode===true&&pi.metadata?.app===APP&&uidOK(pi.metadata.uid))await livePurchase(env,pi.metadata.uid,{action:"revoke",intent});
   }
  }
  return json({received:true});
 }catch{return json({error:"Retry delivery"},503);}
}
