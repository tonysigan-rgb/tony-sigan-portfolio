/* Account-bound engagement, isolated from playback, billing and legacy reactions. */
import { isPublicOrigin } from "./public-origin.js";
const cors={"Access-Control-Allow-Methods":"POST, OPTIONS","Access-Control-Allow-Headers":"Content-Type, Authorization","Cache-Control":"no-store"};
const valid=(series,ep)=>typeof series==="string"&&(series==="ps"||series==="i-dont-want-to-live-yet"||/^s-[a-f0-9]{32}$/.test(series))&&Number.isInteger(ep)&&ep>=1&&ep<=(series==="ps"?40:999);
const json=(value,status=200)=>Response.json(value,{status,headers:cors});
const target=env=>env.VIEWER_DATA.get(env.VIEWER_DATA.idFromName("episode-engagement-v1"));
const call=(env,path,body)=>target(env).fetch("https://viewer.internal"+path,body?{method:"POST",body:JSON.stringify(body)}:undefined);
export async function engagementAPI(req,env,authenticate,availability){
 if(!isPublicOrigin(req.headers.get("Origin")))return json({error:"Unapproved origin"},403);
 if(req.method==="OPTIONS")return new Response(null,{status:204,headers:cors});
 if(req.method!=="POST")return json({error:"Method not allowed"},405);
 if(!env.VIEWER_DATA||!env.FEATURE_LIMITER)return json({error:"Engagement unavailable"},503);
 if(!(await env.FEATURE_LIMITER.limit({key:req.headers.get("CF-Connecting-IP")||"unknown"})).success)return json({error:"Try again shortly."},429);
 if(Number(req.headers.get("Content-Length")||0)>4000)return json({error:"Request too large"},413);
 let b;try{const raw=await req.text();if(raw.length>4000)return json({error:"Request too large"},413);b=JSON.parse(raw)}catch{return json({error:"Invalid request"},400)}
 if(!valid(b?.series,b?.ep)||!["get","like","comment","delete","report"].includes(b.action))return json({error:"Invalid episode or action"},400);
 let uid;try{uid=(await authenticate((req.headers.get("Authorization")||"").replace(/^Bearer /,""),env)).uid}catch{return json({error:"Sign in with Google to join the conversation."},401)}
 if(b.action==="like"&&typeof b.liked!=="boolean")return json({error:"Invalid like"},400);
 if(b.action==="comment"){
  if(typeof b.text!=="string")return json({error:"Write a comment first."},400);
  b.text=b.text.trim().replace(/[\u0000-\u0008\u000b-\u001f\u007f\u202a-\u202e]/g,"");
  if(!b.text||b.text.length>300||/https?:\/\/|www\.|\b[a-z0-9-]+\.(?:com|net|org|io|me|ly|xyz|site)\b/i.test(b.text))return json({error:"Use 1–300 characters without links."},400);
 }
 if(["delete","report"].includes(b.action)&&!/^([a-f0-9-]{36})$/.test(b.id||""))return json({error:"Invalid comment"},400);
 try{
  if(["get","like","comment"].includes(b.action)){
   const data=await availability(new Request("https://studio.internal/api/paid-availability"),env);
   if(!data.ok)return json({error:"Episode availability could not be checked."},503);
   const d=await data.json();if(!d.catalog?.[b.series]||!d.seriesEpisodes?.[b.series]?.[b.ep]?.released)return json({error:"Engagement opens when the episode is released."},403);
  }
  return await call(env,"/engagement",{series:b.series,ep:b.ep,action:b.action,uid,liked:b.liked,text:b.text,id:b.id});
 }catch{return json({error:"Engagement unavailable. Try again later."},503)}
}
export async function engagementSummary(env){const r=await call(env,"/engagement-summary");if(!r.ok)throw Error("Engagement unavailable");return r.json()}
export async function moderateEngagement(env,id){if(!/^[a-f0-9-]{36}$/.test(id||""))throw Error("Invalid comment.");const r=await call(env,"/engagement-moderate",{id});if(!r.ok)throw Error("Could not remove comment.")}
export async function engagementStorage(sql,req){
 const path=new URL(req.url).pathname;
 sql.exec("CREATE TABLE IF NOT EXISTS episode_likes(series TEXT NOT NULL, ep INTEGER NOT NULL, uid TEXT NOT NULL, PRIMARY KEY(series,ep,uid)) WITHOUT ROWID");
 sql.exec("CREATE TABLE IF NOT EXISTS episode_comments(id TEXT PRIMARY KEY, series TEXT NOT NULL, ep INTEGER NOT NULL, uid TEXT NOT NULL, text TEXT NOT NULL, ts INTEGER NOT NULL, hidden INTEGER NOT NULL DEFAULT 0)");
 sql.exec("CREATE INDEX IF NOT EXISTS episode_comments_thread ON episode_comments(series,ep,hidden,ts)");
 sql.exec("CREATE INDEX IF NOT EXISTS episode_comments_user ON episode_comments(uid,ts)");
 sql.exec("CREATE TABLE IF NOT EXISTS episode_reports(id TEXT NOT NULL, uid TEXT NOT NULL, PRIMARY KEY(id,uid)) WITHOUT ROWID");
 const rows=(query,...args)=>sql.exec(query,...args).toArray();
 if(path==="/engagement-summary"){
  const likes=rows("SELECT series,ep,COUNT(*) AS total FROM episode_likes GROUP BY series,ep");
  const comments=rows("SELECT series,ep,COUNT(*) AS total FROM episode_comments WHERE hidden=0 GROUP BY series,ep");
  const recent=rows("SELECT id,series,ep,text,ts,hidden,(SELECT COUNT(*) FROM episode_reports r WHERE r.id=c.id) AS reports FROM episode_comments c ORDER BY ts DESC LIMIT 100");
  return json({likes,comments,recent});
 }
 if(req.method!=="POST")return json({error:"Method not allowed"},405);
 const b=await req.json();
 if(path==="/engagement-moderate"){sql.exec("UPDATE episode_comments SET hidden=1 WHERE id=?",b.id);return json({ok:true})}
 if(!valid(b.series,b.ep)||!b.uid)return json({error:"Invalid episode"},400);
 const {series,ep,uid}=b;
 if(b.action==="like"){
  if(b.liked)sql.exec("INSERT OR IGNORE INTO episode_likes VALUES(?,?,?)",series,ep,uid);
  else sql.exec("DELETE FROM episode_likes WHERE series=? AND ep=? AND uid=?",series,ep,uid);
 }else if(b.action==="comment"){
  const last=rows("SELECT ts FROM episode_comments WHERE uid=? ORDER BY ts DESC LIMIT 1",uid)[0];
  if(last&&Date.now()-last.ts<30000)return json({error:"Please wait 30 seconds between comments."},429);
  sql.exec("INSERT INTO episode_comments(id,series,ep,uid,text,ts) VALUES(?,?,?,?,?,?)",crypto.randomUUID(),series,ep,uid,b.text,Date.now());
 }else if(b.action==="delete"){
  sql.exec("UPDATE episode_comments SET hidden=1 WHERE id=? AND series=? AND ep=? AND uid=?",b.id,series,ep,uid);
 }else if(b.action==="report"){
  const row=rows("SELECT id FROM episode_comments WHERE id=? AND series=? AND ep=? AND hidden=0 AND uid<>?",b.id,series,ep,uid)[0];
  if(row){sql.exec("INSERT OR IGNORE INTO episode_reports VALUES(?,?)",b.id,uid);if(rows("SELECT COUNT(*) AS n FROM episode_reports WHERE id=?",b.id)[0].n>=3)sql.exec("UPDATE episode_comments SET hidden=1 WHERE id=?",b.id)}
 }
 const likes=rows("SELECT COUNT(*) AS n FROM episode_likes WHERE series=? AND ep=?",series,ep)[0].n;
 const liked=!!rows("SELECT uid FROM episode_likes WHERE series=? AND ep=? AND uid=?",series,ep,uid).length;
 const count=rows("SELECT COUNT(*) AS n FROM episode_comments WHERE series=? AND ep=? AND hidden=0",series,ep)[0].n;
 const comments=rows("SELECT c.id,c.uid,c.text,c.ts,EXISTS(SELECT 1 FROM episode_reports r WHERE r.id=c.id AND r.uid=?) AS reported FROM episode_comments c WHERE series=? AND ep=? AND hidden=0 ORDER BY ts DESC LIMIT 100",uid,series,ep).map(c=>({id:c.id,name:"Viewer "+c.uid.slice(0,8).toUpperCase(),text:c.text,ts:c.ts,mine:c.uid===uid,reported:!!c.reported}));
 return json({likes,liked,count,comments});
}
