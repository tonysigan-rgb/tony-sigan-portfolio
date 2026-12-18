import { isPublicOrigin } from "./public-origin.js";
import { DurableObject } from "cloudflare:workers";
const ORIGIN="https://tonysigan-rgb.github.io";
const SOURCES=["direct","tiktok","instagram","facebook","youtube","qr","whatsapp","telegram","search","other"];
const day=(offset=0)=>new Date(Date.now()+8*3600000+offset*86400000).toISOString().slice(0,10);
const cors={"Access-Control-Allow-Origin":ORIGIN,"Access-Control-Allow-Methods":"POST, OPTIONS","Access-Control-Allow-Headers":"Content-Type","Cache-Control":"no-store","Vary":"Origin"};
const enc=new TextEncoder();
const toHex=buf=>Array.from(new Uint8Array(buf),x=>x.toString(16).padStart(2,"0")).join("");
function stub(env){return env.AUDIENCE.get(env.AUDIENCE.idFromName("pluffy-audience-v1"));}
function networkPrefix(ip){
  // IPv4 public address; for IPv6, use the /64 to avoid temporary-address inflation.
  if(!ip.includes(":"))return /^\d{1,3}(\.\d{1,3}){3}$/.test(ip)?ip:"";
  if(!/^[0-9a-f:]+$/i.test(ip))return "";
  const halves=ip.toLowerCase().split("::");if(halves.length>2)return "";
  const left=halves[0]?halves[0].split(":"):[],right=halves[1]?halves[1].split(":"):[];
  const full=halves.length===2?[...left,...Array(Math.max(0,8-left.length-right.length)).fill("0"),...right]:left;
  if(full.length!==8||!full.every(x=>/^[a-f0-9]{1,4}$/.test(x)))return "";
  return full.slice(0,4).map(x=>parseInt(x,16).toString(16)).join(":")+"::/64";
}
export async function ingest(req,env){
  const reply=(status)=>new Response(null,{status,headers:cors});
  if(!isPublicOrigin(req.headers.get("Origin")))return new Response(null,{status:403});
  if(req.method==="OPTIONS")return reply(204);
  if(req.method!=="POST")return reply(405);
  if(!env.AUDIENCE||!env.ANALYTICS_LIMITER||!env.ADMIN_PASSWORD)return reply(503);
  if(req.headers.get("Sec-GPC")==="1"||req.headers.get("DNT")==="1"||/bot|crawler|spider|preview|headless/i.test(req.headers.get("User-Agent")||""))return reply(204);
  const ip=req.headers.get("CF-Connecting-IP")||"";
  const net=networkPrefix(ip);if(!net)return reply(204);
  const limit=await env.ANALYTICS_LIMITER.limit({key:ip});
  if(!limit.success)return reply(429);
  if(Number(req.headers.get("Content-Length")||0)>512)return reply(413);
  let b;try{const raw=await req.text();if(raw.length>512)return reply(413);b=JSON.parse(raw);}catch{return reply(400);}
  if(!b||!["visit","player","watch"].includes(b.kind))return reply(400);
  if(b.kind==="watch"&&(!Number.isInteger(b.episode)||b.episode<1||b.episode>40))return reply(400);
  const source=SOURCES.includes(b.source)?b.source:"other";
  const date=day();
  // A rotating keyed digest, not a raw IP or cross-day identifier. Domain-separated from sign-in sessions.
  const key=await crypto.subtle.importKey("raw",enc.encode(env.ADMIN_PASSWORD),{name:"HMAC",hash:"SHA-256"},false,["sign"]);
  const network=toHex(await crypto.subtle.sign("HMAC",key,enc.encode("pluffy-audience-v1:"+date+":"+net)));
  const r=await stub(env).fetch("https://analytics.internal/event",{method:"POST",body:JSON.stringify({date,network,kind:b.kind,episode:b.kind==="watch"?b.episode:0,source})});
  return reply(r.ok?204:503);
}
export async function audience(env,days){
  if(!env.AUDIENCE)throw Error("Analytics binding unavailable");
  const r=await stub(env).fetch("https://analytics.internal/summary?days="+days);
  if(!r.ok)throw Error("Analytics unavailable");
  return r.json();
}
export class PluffyAudience extends DurableObject {
  constructor(ctx,env){
    super(ctx,env);this.ctx=ctx;this.sql=ctx.storage.sql;
    this.sql.exec("CREATE TABLE IF NOT EXISTS visits(day TEXT NOT NULL, net TEXT NOT NULL, source TEXT NOT NULL, player INTEGER NOT NULL DEFAULT 0, watched INTEGER NOT NULL DEFAULT 0, PRIMARY KEY(day,net)) WITHOUT ROWID");
    this.sql.exec("CREATE TABLE IF NOT EXISTS watches(day TEXT NOT NULL, net TEXT NOT NULL, ep INTEGER NOT NULL, PRIMARY KEY(day,net,ep)) WITHOUT ROWID");
  }
  prune(){
    const cutoff=day(-29);
    this.sql.exec("DELETE FROM visits WHERE day < ?",cutoff);
    this.sql.exec("DELETE FROM watches WHERE day < ?",cutoff);
  }
  async alarm(){this.prune();await this.ctx.storage.setAlarm(Date.now()+86400000);}
  async fetch(req){
    const url=new URL(req.url);
    if(!await this.ctx.storage.getAlarm())await this.ctx.storage.setAlarm(Date.now()+86400000);
    if(url.pathname==="/event"&&req.method==="POST"){
      const b=await req.json();
      if(b.date!==day()||!/^[0-9a-f]{64}$/.test(b.network))return new Response(null,{status:400});
      this.ctx.storage.transactionSync(()=>{
        this.sql.exec("INSERT OR IGNORE INTO visits(day,net,source) VALUES(?,?,?)",b.date,b.network,b.source);
        if(b.kind==="player"||b.kind==="watch")this.sql.exec("UPDATE visits SET player=1 WHERE day=? AND net=? AND player=0",b.date,b.network);
        if(b.kind==="watch"){
          this.sql.exec("UPDATE visits SET watched=1 WHERE day=? AND net=? AND watched=0",b.date,b.network);
          this.sql.exec("INSERT OR IGNORE INTO watches(day,net,ep) VALUES(?,?,?)",b.date,b.network,b.episode);
        }
      });
      return new Response(null,{status:204});
    }
    if(url.pathname!=="/summary"||req.method!=="GET")return new Response(null,{status:404});
    this.prune();
    const days=[1,7,30].includes(Number(url.searchParams.get("days")))?Number(url.searchParams.get("days")):7;
    const from=day(1-days),to=day();
    const range=[from,to];
    const totals=this.sql.exec("SELECT COUNT(*) visits, COALESCE(SUM(player),0) players, COALESCE(SUM(watched),0) viewers FROM visits WHERE day BETWEEN ? AND ?",...range).one();
    const episodes=this.sql.exec("SELECT ep, COUNT(*) views FROM watches WHERE day BETWEEN ? AND ? GROUP BY ep ORDER BY views DESC,ep",...range).toArray();
    const sources=this.sql.exec("SELECT source, COUNT(*) visits, COALESCE(SUM(watched),0) viewers FROM visits WHERE day BETWEEN ? AND ? GROUP BY source ORDER BY visits DESC,source",...range).toArray();
    const daily=this.sql.exec("SELECT day, COUNT(*) visits, COALESCE(SUM(watched),0) viewers FROM visits WHERE day BETWEEN ? AND ? GROUP BY day ORDER BY day DESC",...range).toArray();
    return Response.json({from,to,days,...totals,episodes,sources,daily,views:episodes.reduce((s,x)=>s+x.views,0)});
  }
}
