import { DurableObject } from "cloudflare:workers";
const ORIGIN="https://tonysigan-rgb.github.io";
const CLIENT="537130988058-m8nk7l7ed010ioh3lbj83vr1vc40hti1.apps.googleusercontent.com";
const REACTIONS=["love","cry","laugh","heart-eyes"];
const CORS={"Access-Control-Allow-Origin":ORIGIN,"Access-Control-Allow-Methods":"POST, OPTIONS","Access-Control-Allow-Headers":"Content-Type, Authorization","Cache-Control":"no-store","Vary":"Origin"};
const json=(b,status=200)=>Response.json(b,{status,headers:CORS});
const validEP=n=>Number.isInteger(n)&&n>=1&&n<=40;
const sha=async s=>Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256",new TextEncoder().encode(s))),x=>x.toString(16).padStart(2,"0")).join("");
const decode=s=>Uint8Array.from(atob(s.replace(/-/g,"+").replace(/_/g,"/").padEnd(Math.ceil(s.length/4)*4,"=")),x=>x.charCodeAt(0));
let jwks,until=0;
export async function identity(token){
 if(!token||token.length>8192)throw Error("Unauthorized");
 const parts=token.split(".");if(parts.length!==3)throw Error("Unauthorized");
 const [h,p,s]=parts,header=JSON.parse(new TextDecoder().decode(decode(h))),claims=JSON.parse(new TextDecoder().decode(decode(p)));
 if(header.alg!=="RS256"||typeof header.kid!=="string"||!["accounts.google.com","https://accounts.google.com"].includes(claims.iss)||claims.aud!==CLIENT||!Number.isFinite(claims.exp)||claims.exp<=Date.now()/1000||!Number.isFinite(claims.iat)||claims.iat>Date.now()/1000+60||typeof claims.sub!=="string"||!/^[0-9]{1,64}$/.test(claims.sub))throw Error("Unauthorized");
 if(!jwks||Date.now()>until||!jwks.some(k=>k.kid===header.kid)){
   const r=await fetch("https://www.googleapis.com/oauth2/v3/certs");if(!r.ok)throw Error("Unavailable");jwks=(await r.json()).keys;until=Date.now()+600000;
 }
 const jwk=jwks.find(k=>k.kid===header.kid);if(!jwk)throw Error("Unauthorized");
 const key=await crypto.subtle.importKey("jwk",jwk,{name:"RSASSA-PKCS1-v1_5",hash:"SHA-256"},false,["verify"]);
 if(!await crypto.subtle.verify("RSASSA-PKCS1-v1_5",key,decode(s),new TextEncoder().encode(h+"."+p)))throw Error("Unauthorized");
 return sha("pluffy-viewer-v1:"+claims.sub);
}
function snapshot(x){
 const watch=Array.isArray(x?.watch)?[...new Set(x.watch.filter(v=>typeof v==="string"&&(["ps","i-dont-want-to-live-yet"].includes(v)||/^s-[a-f0-9]{32}$/.test(v))).slice(0,102))]:[];
 const progress={eps:{}},p=x?.progress||{},num=(v,max)=>Number.isFinite(v)?Math.min(max,Math.max(0,Math.floor(v))):0;
 for(const [k,v] of Object.entries(p.eps||{})){
  const n=Number(k);if(!validEP(n)||!v||typeof v!=="object"||!Number.isFinite(v.dur)||v.dur<=0)continue;
  const dur=num(v.dur,36000);progress.eps[n]={t:num(v.t,dur),dur,done:v.done===true,at:num(v.at,Date.now()+60000)};
 }
 if(p.last&&validEP(p.last.ep)&&progress.eps[p.last.ep])progress.last={ep:p.last.ep,t:num(p.last.t,progress.eps[p.last.ep].dur),done:p.last.done===true,at:num(p.last.at,Date.now()+60000)};
 if(p.historyClearedAt)progress.historyClearedAt=num(p.historyClearedAt,Date.now()+60000);
 return {watch,progress};
}
const stub=(env,name)=>env.VIEWER_DATA.get(env.VIEWER_DATA.idFromName(name));
export async function viewerAPI(req,env){
 if(req.headers.get("Origin")!==ORIGIN)return new Response(null,{status:403});
 if(req.method==="OPTIONS")return new Response(null,{status:204,headers:CORS});
 if(req.method!=="POST")return json({error:"Method not allowed"},405);
 if(!env.VIEWER_DATA||!env.FEATURE_LIMITER)return json({error:"Service unavailable"},503);
 const limit=await env.FEATURE_LIMITER.limit({key:req.headers.get("CF-Connecting-IP")||"unknown"});if(!limit.success)return json({error:"Try again shortly"},429);
 if(Number(req.headers.get("Content-Length")||0)>24000)return json({error:"Request too large"},413);
 let b;try{const raw=await req.text();if(raw.length>24000)return json({error:"Request too large"},413);b=JSON.parse(raw);}catch{return json({error:"Invalid request"},400);}
 const path=new URL(req.url).pathname;
 try{
  if(path==="/api/reactions"){
   if(!validEP(b?.ep)||typeof b.id!=="string"||!/^[0-9a-f]{32}$/.test(b.id)||!(REACTIONS.includes(b.reaction)||b.reaction===null||b.reaction==="get"))return json({error:"Invalid reaction"},400);
   const id=await sha("pluffy-reaction-v1:"+b.id),r=await stub(env,"reactions").fetch("https://viewer.internal/reaction",{method:"POST",body:JSON.stringify({id,ep:b.ep,reaction:b.reaction})});
   return json(await r.json(),r.status);
  }
  if(path==="/api/viewer-sync"){
   let uid;try{uid=await identity((req.headers.get("Authorization")||"").replace(/^Bearer /,""));}catch{return json({error:"Google sign-in could not be verified. Sign in again."},401);}
   if(!["get","save","delete"].includes(b?.action))return json({error:"Invalid action"},400);
   const r=await stub(env,"account:"+uid).fetch("https://viewer.internal/account",{method:"POST",body:JSON.stringify({action:b.action,snapshot:b.action==="save"?snapshot(b.snapshot):null})});
   return json(await r.json(),r.status);
  }
 }catch{return json({error:"Service unavailable. Try again later."},503);}
 return json({error:"Not found"},404);
}
export async function reactionSummary(env){const r=await stub(env,"reactions").fetch("https://viewer.internal/summary");if(!r.ok)throw Error("Unavailable");return r.json();}
export class PluffyViewerData extends DurableObject {
 constructor(ctx,env){super(ctx,env);this.ctx=ctx;this.sql=ctx.storage.sql;this.sql.exec("CREATE TABLE IF NOT EXISTS reactions(id TEXT NOT NULL, ep INTEGER NOT NULL, reaction TEXT NOT NULL, PRIMARY KEY(id,ep)) WITHOUT ROWID");}
 async fetch(req){
  const p=new URL(req.url).pathname;
  if(p==="/summary")return Response.json(this.sql.exec("SELECT ep,reaction,COUNT(*) AS total FROM reactions GROUP BY ep,reaction ORDER BY ep").toArray());
  if(req.method!=="POST")return Response.json({error:"Method not allowed"},{status:405});
  const b=await req.json();
  if(p==="/reaction"){
   if(b.reaction===null)this.sql.exec("DELETE FROM reactions WHERE id=? AND ep=?",b.id,b.ep);
   else if(b.reaction!=="get")this.sql.exec("INSERT INTO reactions(id,ep,reaction) VALUES(?,?,?) ON CONFLICT(id,ep) DO UPDATE SET reaction=excluded.reaction",b.id,b.ep,b.reaction);
   const r=this.sql.exec("SELECT reaction FROM reactions WHERE id=? AND ep=?",b.id,b.ep).toArray()[0];
   return Response.json({reaction:r?.reaction||null});
  }
  if(p==="/purchases"){
   // This route is reachable only from the Worker, never directly from browsers.
   this.sql.exec("CREATE TABLE IF NOT EXISTS sandbox_orders (item TEXT PRIMARY KEY, order_id TEXT NOT NULL, session_id TEXT UNIQUE, plan TEXT NOT NULL, ep INTEGER NOT NULL, paid INTEGER NOT NULL DEFAULT 0)");
   const item=b.plan==="series"&&b.ep===0?"series":b.plan==="episode"&&Number.isInteger(b.ep)&&b.ep>=9&&b.ep<=40?"ep:"+b.ep:null;
   const get=()=>item?this.sql.exec("SELECT * FROM sandbox_orders WHERE item=?",item).toArray()[0]:null;
   const state=()=>{const rows=this.sql.exec("SELECT plan,ep FROM sandbox_orders WHERE paid=1").toArray();return {series:rows.some(r=>r.plan==="series"),episodes:rows.filter(r=>r.plan==="episode").map(r=>r.ep).sort((a,b)=>a-b)};};
   if(b.action==="status")return Response.json(state());
   if(!item)return Response.json({error:"Invalid item"},{status:400});
   if(b.action==="reserve"){
    let row=get();
    if(!row){this.sql.exec("INSERT INTO sandbox_orders (item,order_id,plan,ep) VALUES (?,?,?,?)",item,crypto.randomUUID(),b.plan,b.ep);row=get();}
    return Response.json({order:row.order_id,session:row.session_id,paid:!!row.paid});
   }
   if(b.action==="record"){
    if(typeof b.id!=="string"||!/^cs_test_[A-Za-z0-9_]{10,180}$/.test(b.id))return Response.json({error:"Invalid session"},{status:400});
    const row=get();if(!row||row.order_id!==b.order||row.session_id&&row.session_id!==b.id)return Response.json({error:"Order changed"},{status:409});
    this.sql.exec("UPDATE sandbox_orders SET session_id=? WHERE item=? AND order_id=?",b.id,item,b.order);return Response.json({ok:true});
   }
   if(b.action==="expire"){
    this.sql.exec("DELETE FROM sandbox_orders WHERE item=? AND session_id=? AND paid=0",item,b.id);return Response.json({ok:true});
   }
   if(b.action==="fulfill"){
    const row=get();if(!row||row.session_id!==b.id||b.amount!==(b.plan==="series"?699:99))return Response.json({fulfilled:false});
    this.sql.exec("UPDATE sandbox_orders SET paid=1 WHERE item=? AND session_id=?",item,b.id);
    return Response.json({fulfilled:true,...state()});
   }
   return Response.json({error:"Invalid action"},{status:400});
  }
  if(p==="/account"){
   if(b.action==="delete"){await this.ctx.storage.delete("snapshot");return Response.json({ok:true});}
   if(b.action==="save"){const value={...b.snapshot,savedAt:Date.now()};await this.ctx.storage.put("snapshot",value);return Response.json({ok:true,savedAt:value.savedAt});}
   return Response.json({snapshot:await this.ctx.storage.get("snapshot")||null});
  }
  return Response.json({error:"Not found"},{status:404});
 }
}
