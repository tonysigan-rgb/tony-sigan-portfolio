const SITE = "https://tonysigan-rgb.github.io/tony-sigan-portfolio/";
const REPO = "https://github.com/tonysigan-rgb/tony-sigan-portfolio";
const TREE = "https://api.github.com/repos/tonysigan-rgb/tony-sigan-portfolio/git/trees/main?recursive=1";
const PREFIX = "P.S. I Think, I Like You/";
const TOTAL = 40;
const enc = new TextEncoder();
const esc = v => String(v).replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const headers = {"Cache-Control":"no-store, private","X-Content-Type-Options":"nosniff","X-Frame-Options":"DENY","Referrer-Policy":"no-referrer","X-Robots-Tag":"noindex, nofollow","Content-Security-Policy":"default-src 'none'; style-src 'unsafe-inline'; img-src https://tonysigan-rgb.github.io; base-uri 'none'; frame-ancestors 'none'; form-action 'none'"};
const reply = (body,status=200,extra={}) => new Response(body,{status,headers:{...headers,...extra}});
async function digest(s) { return new Uint8Array(await crypto.subtle.digest("SHA-256",enc.encode(s))); }
async function same(a,b) { const [x,y]=await Promise.all([digest(a),digest(b)]); let d=0; for(let i=0;i<x.length;i++)d|=x[i]^y[i]; return d===0; }
async function auth(req,env){
  const raw=req.headers.get("Authorization")||"";
  if(!raw.startsWith("Basic ")||raw.length>4096)return false;
  try{
    const text=new TextDecoder().decode(Uint8Array.from(atob(raw.slice(6)),c=>c.charCodeAt(0)));
    const i=text.indexOf(":"); if(i<0)return false;
    const [user,pass]=await Promise.all([same(text.slice(0,i),env.ADMIN_USER),same(text.slice(i+1),env.ADMIN_PASSWORD)]);
    return user&&pass;
  }catch{return false;}
}
async function videos(env){
  const found=new Set(); let cursor;
  do{
    const page=await env.VIDEOS.list({prefix:PREFIX,limit:1000,...(cursor?{cursor}:{})});
    for(const obj of page.objects)found.add(obj.key);
    cursor=page.truncated?page.cursor:undefined;
  }while(cursor);
  return found;
}
async function assets(env){
  const h={"User-Agent":"pluffy-studio","Accept":"application/vnd.github+json"};
  if(env.GITHUB_READ_TOKEN)h.Authorization="Bearer "+env.GITHUB_READ_TOKEN;
  const r=await fetch(TREE,{headers:h});
  if(!r.ok)throw new Error("GitHub status unavailable");
  const j=await r.json();
  if(j.truncated||!Array.isArray(j.tree))throw new Error("Incomplete tree");
  return new Set(j.tree.filter(x=>x.type==="blob").map(x=>x.path));
}
const pad=n=>String(n).padStart(2,"0");
function status(value,yes,no){return '<span class="status '+(value==null?'unknown':value?'ok':'missing')+'">'+(value==null?'Unknown':value?yes:no)+'</span>';}
function page(v,a){
  let uploaded=0, thumbs=0, captions=0;
  const rows=Array.from({length:TOTAL},(_,i)=>{
    const n=i+1,k="ps-ep"+pad(n),video=v?v.has(PREFIX+k+".mp4"):null,thumb=a?a.has("assets/thumbs/"+k+".jpg"):null;
    const langs=["en","ms","zh","ko"].filter(l=>a&&a.has("subs/"+k+"."+l+".vtt"));
    if(video)uploaded++;if(thumb)thumbs++;if(langs.includes("en"))captions++;
    return '<tr><td><div class="ep">'+(thumb?'<img loading="lazy" src="'+SITE+'assets/thumbs/'+k+'.jpg" alt="">':'<span class="placeholder">EP</span>')+'<b>Episode '+pad(n)+'</b></div></td><td>'+status(video,"Uploaded","Missing")+'</td><td>'+status(thumb,"Ready","Pending")+'</td><td>'+(a?(langs.length?esc(langs.map(x=>x.toUpperCase()).join(" · ")):"Pending"):"Unknown")+'</td><td><a href="'+SITE+'drama.html?ep='+n+'" target="_blank" rel="noopener">View</a></td></tr>';
  }).join("");
  const card=(label,value)=>'<div class="card"><small>'+label+'</small><strong>'+value+'</strong></div>';
  return '<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex,nofollow"><title>Pluffy Studio | Private dashboard</title><style>'+
  '*{box-sizing:border-box}body{margin:0;background:#0c0b10;color:#f4eff8;font:15px system-ui,sans-serif}main{max-width:1100px;margin:auto;padding:28px 18px 60px}header{display:flex;justify-content:space-between;align-items:center;gap:16px;flex-wrap:wrap}h1{font-size:clamp(30px,5vw,48px);margin:8px 0}h2{font-size:20px;margin-top:30px}small,.muted{color:#b3a9c1}.tag{color:#d8b4fe;font-size:12px;letter-spacing:.15em}.cards{display:grid;grid-template-columns:repeat(auto-fit,minmax(135px,1fr));gap:12px;margin:24px 0}.card,.panel{background:#17141f;border:1px solid #30263e;border-radius:16px;padding:16px}.card strong{display:block;font-size:30px;margin-top:8px}.actions{display:flex;flex-wrap:wrap;gap:10px}a{color:#dbbcff;text-decoration:none}a:hover{text-decoration:underline}.actions a,header a{background:#292039;border:1px solid #4c3567;border-radius:10px;padding:11px 14px}.table{overflow-x:auto;border:1px solid #30263e;border-radius:14px}table{border-collapse:collapse;width:100%;min-width:560px;background:#15121c}th,td{padding:12px;text-align:left;border-bottom:1px solid #30263e}th{color:#c5b7d7;font-size:12px;text-transform:uppercase}.ep{display:flex;align-items:center;gap:10px}.ep img,.placeholder{width:33px;height:58px;border-radius:5px;object-fit:cover;background:#342747;display:grid;place-items:center;font-size:10px}.status{white-space:nowrap;border-radius:20px;padding:4px 8px;font-size:12px}.ok{background:#16392d;color:#a4edca}.missing{background:#3a2b19;color:#f7d59b}.unknown{background:#30303b;color:#d4d4e3}.notice{color:#ffd69d}.footer{margin-top:24px;font-size:12px}</style></head><body><main><header><div><div class="tag">PLUFFY MINIS / CREATOR ONLY</div><h1>Pluffy Studio</h1><div class="muted">P.S. I Think, I Like You · Season 1</div></div><a href="/">Refresh status</a></header>'+
  '<div class="cards">'+card("Episodes uploaded",v?uploaded+" / "+TOTAL:"Unknown")+card("Thumbnails",a?thumbs+" / "+TOTAL:"Unknown")+card("English subtitles",a?captions+" / "+TOTAL:"Unknown")+card("Production progress",v?Math.round(uploaded/TOTAL*100)+"%":"Unknown")+'</div>'+
  ((!v||!a)?'<p class="notice">One or more data sources are unavailable. Unknown does not mean missing. Refresh later.</p>':'')+
  '<h2>Management shortcuts</h2><div class="actions"><a href="https://dash.cloudflare.com/" target="_blank" rel="noopener">Upload episodes (R2)</a><a href="'+REPO+'/actions/workflows/auto-subtitles.yml" target="_blank" rel="noopener">Thumbnail &amp; subtitle automation</a><a href="'+REPO+'/blob/main/pluffy-data.js" target="_blank" rel="noopener">Episode metadata &amp; releases</a><a href="'+SITE+'drama.html?admin=1" target="_blank" rel="noopener">Comment moderation</a><a href="'+SITE+'pluffyminis.html" target="_blank" rel="noopener">Public site</a></div><h2>Episode inventory</h2><div class="table"><table><thead><tr><th>Episode</th><th>R2 video</th><th>Thumbnail</th><th>Subtitles</th><th>Player</th></tr></thead><tbody>'+rows+'</tbody></table></div><p class="muted footer">Last checked: '+esc(new Date().toLocaleString("en-MY",{timeZone:"Asia/Kuala_Lumpur"}))+' MYT. Read-only inventory; management shortcuts open existing services. Close your private browsing window to clear the browser login.</p></main></body></html>';
}
export default {async fetch(req,env){
  if(!env.ADMIN_USER||!env.ADMIN_PASSWORD||env.ADMIN_PASSWORD.length<16||!env.LOGIN_LIMITER||!env.VIDEOS)return reply("Studio not configured.",503);
  if(!await auth(req,env)){
    const result=await env.LOGIN_LIMITER.limit({key:req.headers.get("CF-Connecting-IP")||"unknown"});
    if(!result.success)return reply("Too many login attempts. Try again later.",429,{"Retry-After":"60"});
    return reply("Private creator dashboard. Sign in to continue.",401,{"WWW-Authenticate":'Basic realm="Pluffy Studio", charset="UTF-8"'});
  }
  const u=new URL(req.url);if(u.pathname!=="/")return reply("Not found",404);
  if(req.method!=="GET")return reply("Method not allowed",405,{"Allow":"GET"});
  const [v,a]=await Promise.allSettled([videos(env),assets(env)]);
  return reply(page(v.status==="fulfilled"?v.value:null,a.status==="fulfilled"?a.value:null),200,{"Content-Type":"text/html; charset=utf-8"});
}};
