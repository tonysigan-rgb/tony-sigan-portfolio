import { engagementAPI, engagementSummary, moderateEngagement } from "./episode-engagement.js";
import { videoUploadScript, videoUploadCSS } from "./studio-video-upload.js";
import { studioLayoutCSS, studioLayoutScript, studioShell, studioView, studioOverview, siteStatusPanel, festiveThemePanel } from "./studio-layout.js";
import { studioThumbnail, publicThumbnail, thumbnailState, thumbnailPanel, thumbnailScript } from "./thumbnails.js";
import { publicCors } from "./public-origin.js";
import { publicSubtitle,studioSubtitle,captionRecord,subtitlePanel,studioCaptionInventory } from "./subtitles.js";
import { paidAvailability, paymentsAPI, stripeWebhook, testVideo, freeVideo, freeWatch, liveMode, liveReady } from "./payments.js";
import { livePaymentsAPI, stripeLiveWebhook, premiumVideo, stripeLiveDiagnostics } from "./live-payments.js";
import { PluffyViewerData, viewerAPI, reactionSummary, authenticatedViewer } from "./viewer-features.js";
export { PluffyViewerData };
import { PluffyCMS, legacyBucketPrivate, siteLive, saveSiteLive, publicSiteStatus, festiveTheme, saveFestiveTheme, publicFestiveTheme, maintenanceResponse, publicCMS, cmsList, saveCMS, cmsPanel, soundtrackPanel, soundtrackSeriesPanel, cmsFormScript, teaserList, saveTeaser, teaserPanel, SERIES, seriesKey, episodePrefix, episodeStorageKey, episodeNumber, seriesList, studioEpisodes, saveSeries, seriesCards, seriesSettingsPanel, profileScript, saveProfile, publishProfile, seriesMedia, seriesArtwork, albumList, albumVisibility, saveAlbumVisibility, albumPanel, albumScript, saveAlbum, publishAlbum, publicAlbumsAPI, albumCommentsAPI, studioAlbumComments, removeAlbumComment } from "./studio-cms.js";
export { PluffyCMS };
import { ingest, audience, PluffyAudience } from "./audience-analytics.js";
export { PluffyAudience };
const SITE = "https://tonysigan-rgb.github.io/tony-sigan-portfolio/";
const REPO = "https://github.com/tonysigan-rgb/tony-sigan-portfolio";
const TREE = "https://api.github.com/repos/tonysigan-rgb/tony-sigan-portfolio/git/trees/main?recursive=1";
const PREFIX = "P.S. I Think, I Like You/";
const enc = new TextEncoder();
const esc = v => String(v).replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const headers = {"Cache-Control":"no-store, private","X-Content-Type-Options":"nosniff","X-Frame-Options":"DENY","Referrer-Policy":"same-origin","X-Robots-Tag":"noindex, nofollow","Content-Security-Policy":"default-src 'none'; script-src 'self'; connect-src 'self'; style-src 'unsafe-inline'; img-src 'self' blob: https://tonysigan-rgb.github.io; base-uri 'none'; frame-ancestors 'none'; form-action 'self'"};
const reply = (body,status=200,extra={}) => new Response(body,{status,headers:{...headers,...extra}});
async function digest(s) { return new Uint8Array(await crypto.subtle.digest("SHA-256",enc.encode(s))); }
async function same(a,b) { const [x,y]=await Promise.all([digest(a),digest(b)]); let d=0; for(let i=0;i<x.length;i++)d|=x[i]^y[i]; return d===0; }
const COOKIE="__Host-pluffy_session";
const CSRF_COOKIE="__Host-pluffy_csrf";
const TTL=8*60*60;
const hex=b=>Array.from(new Uint8Array(b),x=>x.toString(16).padStart(2,"0")).join("");
async function signature(payload,env){
  const key=await crypto.subtle.importKey("raw",enc.encode(env.ADMIN_PASSWORD),{name:"HMAC",hash:"SHA-256"},false,["sign"]);
  return hex(await crypto.subtle.sign("HMAC",key,enc.encode("pluffy-studio:v2:"+env.ADMIN_USER+":"+payload)));
}
const readSession=req=>(req.headers.get("Cookie")||"").split(";").map(x=>x.trim()).find(x=>x.startsWith(COOKIE+"="))?.slice(COOKIE.length+1)||"";
async function auth(req,env){
  const value=readSession(req);
  if(!/^\d{10,12}\.[a-f0-9]{32}\.[a-f0-9]{64}$/.test(value))return false;
  const [exp,nonce,sig]=value.split(".");
  const now=Math.floor(Date.now()/1000);
  if(Number(exp)<=now||Number(exp)>now+TTL)return false;
  return same(sig,await signature(exp+"."+nonce,env));
}
async function session(env){
  const payload=(Math.floor(Date.now()/1000)+TTL)+"."+hex(crypto.getRandomValues(new Uint8Array(16)));
  return payload+"."+await signature(payload,env);
}
const cookie=(value,maxAge)=>COOKIE+"="+value+"; Path=/; Secure; HttpOnly; SameSite=Strict; Max-Age="+maxAge;
const html=(body,status=200,extra={})=>reply(body,status,{"Content-Type":"text/html; charset=utf-8",...extra});
const csrfToken=()=>hex(crypto.getRandomValues(new Uint8Array(32)));
const csrfCookie=token=>CSRF_COOKIE+"="+token+"; Path=/; Secure; HttpOnly; SameSite=Strict; Max-Age=28800";
const csrfField=token=>'<input type="hidden" name="csrf" value="'+token+'">';
const readCsrf=req=>(req.headers.get("Cookie")||"").split(";").map(x=>x.trim()).find(x=>x.startsWith(CSRF_COOKIE+"="))?.slice(CSRF_COOKIE.length+1)||"";
// Bind authenticated form tokens to the signed session, not individual page loads.
const studioCsrf=(req,env)=>signature("csrf:"+readSession(req),env);
const validStudioCsrf=async(req,env,submitted)=>typeof submitted==="string"&&/^[a-f0-9]{64}$/.test(submitted)&&await same(submitted,await studioCsrf(req,env));
function login(message="",status=200,extra={}){
  const token=csrfToken();
  return html('<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex,nofollow"><title>Pluffy Studio — Sign in</title><style>*{box-sizing:border-box}body{margin:0;background:#0c0b10;color:#f4eff8;font:16px system-ui,sans-serif;min-height:100vh;display:grid;place-items:center;padding:24px}main{width:min(100%,420px);background:#17141f;border:1px solid #30263e;border-radius:22px;padding:28px}small{color:#d8b4fe;letter-spacing:.12em}h1{font-size:34px;margin:14px 0 4px}p{color:#b3a9c1;line-height:1.5}label{display:block;margin:20px 0 8px}input,button{width:100%;border-radius:10px;padding:14px;font:inherit}input{color:#fff;background:#0c0b10;border:1px solid #554565}button{background:#b896ef;color:#170d22;border:0;margin-top:24px;font-weight:700}input:focus,button:focus-visible{outline:2px solid #d8b4fe;outline-offset:2px}.error{color:#ffb4b4;background:#39232c;padding:12px;border-radius:10px}</style></head><body><main><small>PLUFFY MINIS / CREATOR ONLY</small><h1>Pluffy Studio</h1><p>Sign in to manage your series.</p>'+(message?'<p role="alert" class="error">'+esc(message)+'</p>':'')+'<form method="post" action="/login">'+csrfField(token)+'<label for="user">Username</label><input id="user" name="username" type="text" autocomplete="username" autocapitalize="none" autocorrect="off" spellcheck="false" required maxlength="254"><label for="pass">Password</label><input id="pass" name="password" type="password" autocomplete="current-password" required maxlength="1024"><button type="submit">Sign in</button></form></main></body></html>',status,{...extra,"Set-Cookie":csrfCookie(token)});
}
async function videos(env,key="ps"){
  const found=new Set(),prefix=episodePrefix(key);
  for(const [kind,bucket] of [["public",env.VIDEOS],["private",env.PAID_VIDEOS]]){
    if(!bucket)continue;let cursor;
    do{
      const page=await bucket.list({prefix,limit:1000,...(cursor?{cursor}:{})});
      for(const obj of page.objects){
        if(!obj.key.startsWith(prefix))continue;
        const m=obj.key.slice(prefix.length).match(key==="ps"?/^ps-ep(\d{2})\.mp4$/:/^ep(\d{2,3})\.mp4$/);
        if(m&&episodeNumber(key,+m[1])&&obj.key===episodeStorageKey(key,+m[1])){if(key==="ps"||kind==="private"||legacyBucketPrivate(env))found.add(obj.key);found.add(kind+":"+obj.key);}
      }
      cursor=page.truncated?page.cursor:undefined;
    }while(cursor);
  }
  return found;
}
async function assets(env){
  const h={"User-Agent":"pluffy-studio","Accept":"application/vnd.github+json"};
  if(env.GITHUB_READ_TOKEN)h.Authorization="Bearer "+env.GITHUB_READ_TOKEN;
  const r=await fetch(TREE,{headers:h});
  if(!r.ok)throw new Error("GitHub status unavailable");
  const j=await r.json();
  if(j.truncated||!Array.isArray(j.tree))throw new Error("Incomplete tree");
  const files=new Set(j.tree.filter(x=>x.type==="blob").map(x=>x.path));
  if(env.PAID_VIDEOS){for(const prefix of ["thumbnail/ps/","thumbnail/custom/ps/"]){let cursor;do{const page=await env.PAID_VIDEOS.list({prefix,limit:1000,...(cursor?{cursor}:{})});for(const o of page.objects){const m=o.key.slice(prefix.length).match(/^ep(\d{2})\.jpg$/);if(m)files.add("generated/ps-ep"+m[1]+".jpg");}cursor=page.truncated?page.cursor:undefined;}while(cursor);}}
  return files;
}
const pad=n=>String(n).padStart(2,"0");
function status(value,yes,no){return '<span class="status '+(value==null?'unknown':value?'ok':'missing')+'">'+(value==null?'Unknown':value?yes:no)+'</span>';}
function analyticsPanel(data,days){
  const nav=[1,7,30].map(n=>'<a href="/?days='+n+'#audience" '+(n===days?'aria-current="page"':'')+'>'+ (n===1?'Today':n+' days')+'</a>').join("");
  const title='<h2>Audience analytics</h2><div class="actions analytics-nav">'+nav+'</div>';
  if(!data)return title+'<p class="notice">Analytics unavailable. Check the Worker deployment and refresh.</p>';
  const num=n=>Number(n||0).toLocaleString("en-MY");
  const rate=(n,d)=>d?((n/d)*100).toFixed(1)+"%":"—";
  const card=(label,value)=>'<div class="card"><small>'+label+'</small><strong>'+value+'</strong></div>';
  const table=(heads,rows)=>'<div class="table"><table><thead><tr>'+heads.map(x=>'<th>'+x+'</th>').join("")+'</tr></thead><tbody>'+rows.join("")+'</tbody></table></div>';
  const row=(...v)=>'<tr>'+v.map(x=>'<td>'+x+'</td>').join("")+'</tr>';
  const unit=days===1?"networks":"network-days";
  return title+'<p class="muted">'+esc(data.from)+' – '+esc(data.to)+' · Malaysia time · '+unit+'</p><div class="cards">'+card("Platform arrivals",num(data.visits))+card("Opened player",num(data.players))+card("Watched ≥5 sec",num(data.viewers))+card("Episode views",num(data.views))+card("Arrival → watch",rate(data.viewers,data.visits))+'</div>'+
  '<p class="muted">Daily network-based estimates, not exact people or browser accounts. Same public IPv4 / IPv6 network is counted once per day; one view per episode per network per day. Shared networks may undercount; changing networks may overcount. No historical backfill. Direct visits and tracked/referring arrivals are included.</p>'+
  '<h2>Traffic sources</h2>'+table(["Source","Arrivals","Watched","Conversion"],data.sources.length?data.sources.map(s=>row(esc(s.source),num(s.visits),num(s.viewers),rate(s.viewers,s.visits))):[row("No recorded traffic","0","0","—")])+
  '<h2>Episode performance</h2>'+table(["Episode","Qualified views"],data.episodes.length?data.episodes.map(e=>row("EP"+pad(e.ep),num(e.views))):[row("No recorded views","0")])+
  '<h2>Daily audience</h2>'+table(["Date (MYT)","Arrivals","Watched"],data.daily.length?data.daily.map(d=>row(esc(d.day),num(d.visits),num(d.viewers))):[row("No recorded traffic","0","0")])+
  '<p class="muted">For campaign links, use <code>?utm_source=tiktok</code>, <code>instagram</code>, <code>facebook</code>, <code>youtube</code> or <code>qr</code>. Counts record successful platform arrivals, not clicks reported by external apps. Data covers the most recent 30 days.</p>';
}
function engagementPanel(data,settings,token){
 const title='<h2>Episode likes &amp; comments</h2><p class="muted">All-time totals for the new account-based player engagement. Earlier P.S. comments and emoji reactions remain separate.</p>';
 if(!data)return title+'<p class="notice">Engagement data unavailable. Refresh later.</p>';
 const num=n=>Number(n||0).toLocaleString("en-MY"),sum=(xs)=>xs.reduce((n,x)=>n+Number(x.total||0),0);
 const all=new Map();for(const [series,cfg] of Object.entries(settings||{}))for(let ep=1;ep<=cfg.count;ep++)all.set(series+":"+ep,{series,ep});for(const x of [...data.likes,...data.comments])all.set(x.series+":"+x.ep,{series:x.series,ep:x.ep});
 const row=(x)=>{const likes=data.likes.find(y=>y.series===x.series&&y.ep===x.ep)?.total,comments=data.comments.find(y=>y.series===x.series&&y.ep===x.ep)?.total;return '<tr><td>'+esc(settings?.[x.series]?.title||x.series)+'</td><td>EP'+pad(x.ep)+'</td><td>'+num(likes)+'</td><td>'+num(comments)+'</td></tr>'};
 const rows=[...all.values()].sort((a,b)=>a.series.localeCompare(b.series)||a.ep-b.ep).map(row).join("");
 const seriesRows=Object.entries(settings||{}).map(([k,v])=>'<tr><td>'+esc(v.title)+'</td><td>'+num(sum(data.likes.filter(x=>x.series===k)))+'</td><td>'+num(sum(data.comments.filter(x=>x.series===k)))+'</td></tr>').join("");
 const recent=data.recent.map(c=>'<tr><td>'+esc(settings?.[c.series]?.title||c.series)+' · EP'+pad(c.ep)+'</td><td>'+esc(c.text)+'</td><td>'+num(c.reports)+'</td><td>'+(c.hidden?'Hidden':'<form method="post" action="/cms/episode-comment/remove"><input type="hidden" name="csrf" value="'+esc(token)+'"><input type="hidden" name="id" value="'+esc(c.id)+'"><button type="submit">Hide</button></form>')+'</td></tr>').join("");
 return title+'<div class="cards"><div class="card"><small>Episode likes</small><strong>'+num(sum(data.likes))+'</strong></div><div class="card"><small>Visible comments</small><strong>'+num(sum(data.comments))+'</strong></div></div><h3>By series</h3><div class="table"><table><thead><tr><th>Series</th><th>Likes</th><th>Comments</th></tr></thead><tbody>'+seriesRows+'</tbody></table></div><h3>By episode</h3><div class="table"><table><thead><tr><th>Series</th><th>Episode</th><th>Likes</th><th>Comments</th></tr></thead><tbody>'+(rows||'<tr><td colspan="4">No engagement yet.</td></tr>')+'</tbody></table></div><h3>Recent comments · moderation</h3><div class="table"><table><thead><tr><th>Episode</th><th>Comment</th><th>Reports</th><th>Action</th></tr></thead><tbody>'+(recent||'<tr><td colspan="4">No comments yet.</td></tr>')+'</tbody></table></div>';
}
function reactionPanel(data){
    if(!data)return '<section id="reactions" class="panel"><h2>Episode reactions</h2><p>Reaction service unavailable.</p></section>';
    const labels=["love","cry","laugh","heart-eyes"],rows=Array.from({length:40},(_,i)=>i+1).map(n=>{const totals=labels.map(x=>Number(data.find(d=>d.ep===n&&d.reaction===x)?.total||0));return totals.some(Boolean)?'<tr><td>EP'+pad(n)+'</td>'+totals.map(t=>'<td>'+t+'</td>').join("")+'</tr>':"";}).join("");
    return '<section id="reactions" class="panel"><h2>Episode reactions</h2><p class="muted">All-time current reactions. One per browser per episode; viewers may change or remove their reaction. Not unique people.</p><div class="table"><table><thead><tr><th>Episode</th><th>❤️</th><th>😭</th><th>😂</th><th>😍</th></tr></thead><tbody>'+(rows||'<tr><td colspan="5">No reactions yet.</td></tr>')+'</tbody></table></div></section>';
  }
function page({v,a,token,analytics,engagement,days,overrides,selected,message,reactions,teasers,teaserMessage,settings,series,seriesMessage,creating,albumView,albums,albumOptions,soundtrackMessage="",stripeConnected=false,productionMode=false,productionReady=false,thumbnailEditor="",subtitleEditor="",subtitleInventory={},storageLocked=false,websiteLive=null,siteStatusSaved=false,websiteTheme=null,themeSaved=false}){
  const detail=!!(settings&&seriesKey(series)&&Object.hasOwn(settings,series)),isPS=detail&&series==="ps",total=detail?settings[series].count:0;
  const detailURL=albumView?"/?albums=1"+(albumOptions?.selected?"&album="+encodeURIComponent(albumOptions.selected):albumOptions?.creating?"&newAlbum=1":""):detail?"/?series="+encodeURIComponent(series):"/";
  let uploaded=0, thumbs=0, captions=0;
  const rows=isPS?Array.from({length:total},(_,i)=>{
    const n=i+1,k="ps-ep"+pad(n),video=v?v.has(PREFIX+k+".mp4"):null,thumb=a?(a.has("generated/"+k+".jpg")||a.has("assets/thumbs/"+k+".jpg")):null;
    const langs=subtitleInventory[n]||["en","ms","zh","ko","tl","th","vi","ja"].filter(l=>a&&a.has("subs/"+k+"."+l+".vtt"));
    if(video)uploaded++;if(thumb)thumbs++;if(langs.includes("en"))captions++;
    return '<tr><td><div class="ep">'+(thumb?'<img loading="lazy" src="'+(a?.has("generated/"+k+".jpg")?"/studio/thumbnail?series=ps&amp;ep="+n:SITE+"assets/thumbs/"+k+".jpg")+'" alt="">':'<span class="placeholder">EP</span>')+'<b>Episode '+n+'</b></div></td><td>'+status(video,"Uploaded","Missing")+(v?.has("private:"+PREFIX+k+".mp4")?' <small>Private</small>':'')+(v?.has("public:"+PREFIX+k+".mp4")?' <small>Public</small>':'')+'</td><td>'+status(thumb,"Ready","Pending")+'</td><td>'+(a?(langs.length?esc(langs.map(x=>x.toUpperCase()).join(" · ")):"Pending"):"Unknown")+'</td><td>'+(n<=40?'<a href="'+SITE+'drama.html?ep='+n+'" target="_blank" rel="noopener">View</a>':'Studio only')+'</td></tr>';
  }).join(""):"";
  const card=(label,value)=>'<div class="card"><small>'+label+'</small><strong>'+value+'</strong></div>';
  const shortcuts='<h2>Management shortcuts</h2><div class="actions"><a href="https://dash.cloudflare.com/" target="_blank" rel="noopener">Upload episodes (R2)</a><a href="'+REPO+'/actions/workflows/auto-thumbnails.yml" target="_blank" rel="noopener">Thumbnail automation</a><a href="'+REPO+'/blob/main/pluffy-data.js" target="_blank" rel="noopener">Episode metadata &amp; releases</a><a href="'+SITE+'drama.html?admin=1" target="_blank" rel="noopener">Comment moderation</a><a href="'+SITE+'pluffyminis.html" target="_blank" rel="noopener">Public site</a></div>';
  const home=studioView("overview",studioOverview(settings,analytics,days,productionReady))+studioView("site-status",siteStatusPanel(websiteLive,token,siteStatusSaved))+studioView("festive-theme",festiveThemePanel(websiteTheme,token,themeSaved))+studioView("series",seriesCards(settings))+studioView("soundtrack",soundtrackSeriesPanel(settings))+studioView("audience",'<section id="audience" class="studio-surface">'+analyticsPanel(analytics,days)+engagementPanel(engagement,settings,token)+'</section>')+studioView("reactions",reactionPanel(reactions))+studioView("monetisation",'<section id="monetisation" class="panel"><h2>Monetisation</h2><p class="muted">Ko-fi and PayPal support links are enabled on the public Support page. Contributions are processed by those providers; pluffyminis does not collect payment details. Episode access can be managed independently in each series workspace. <a href="https://tonysigan-rgb.github.io/tony-sigan-portfolio/pluffy-explore.html#support" target="_blank" rel="noopener">View support page ↗</a></p><h3>Stripe Checkout — production</h3><p class="notice">'+(productionReady?'Live checkout configured. Only released private premium episodes are offered for payment.':productionMode?'Live mode selected but credentials or video signing secret are missing. No real checkout available.':'Real payments are disabled until live credentials, webhook and explicit activation are configured.')+'</p><p class="muted">The live webhook is separate from the test webhook. Production orders never use sandbox grants. Use Stripe Dashboard for real payment, refund and dispute records.</p><div class="actions"><a href="/payment-diagnostics">Run read-only payment diagnostics</a><a href="https://dashboard.stripe.com/payments" target="_blank" rel="noopener">Live transactions ↗</a><a href="https://dashboard.stripe.com/webhooks" target="_blank" rel="noopener">Webhook setup ↗</a></div><h3>Stripe Checkout — sandbox</h3><p class="notice">'+(stripeConnected?'Test credentials configured. Run a test checkout to verify the connection.':'Waiting for Stripe test key and webhook signing secret.')+'</p><p>US$0.99 per selected premium episode · Full series pass US$6.99.</p><p class="muted">Test purchases are isolated from production. Do not upload paid episodes to the public bucket. Paid episode inventory uses pluffy-minis-paid; optional test sample: test/preview.mp4.</p><div class="actions"><a href="'+SITE+'pluffy-unlock.html?ep=9" target="_blank" rel="noopener">Test checkout ↗</a><a href="https://dashboard.stripe.com/sandboxes" target="_blank" rel="noopener">Stripe Sandbox ↗</a><a href="https://dash.cloudflare.com/7a7b128dc09e7d861aae8642a64f6ca5/r2/default/buckets/pluffy-minis-paid" target="_blank" rel="noopener">Private paid bucket ↗</a></div></section>')+studioView("tools",'<section id="tools" class="studio-surface">'+shortcuts+'</section>');
  const inventory=isPS?'<div class="cards">'+card("Episodes uploaded",v?uploaded+" / "+total:"Unknown")+card("Thumbnails",a?thumbs+" / "+total:"Unknown")+card("English subtitles",a?captions+" / "+total:"Unknown")+card("Production progress",v&&total?Math.round(uploaded/total*100)+"%":"—")+'</div>'+((!v||!a)?'<p class="notice">One or more data sources are unavailable. Unknown does not mean missing. Refresh later.</p>':'')+'<h2 id="inventory">Episode inventory</h2><div class="table"><table><thead><tr><th>Episode</th><th>R2 video</th><th>Thumbnail</th><th>Subtitles</th><th>Player</th></tr></thead><tbody>'+(rows||'<tr><td colspan="5">No planned episodes.</td></tr>')+'</tbody></table></div>'+shortcuts:"";
  const seriesHero=detail?'<div class="series-heading">'+seriesArtwork(settings[series])+'<div><h2>'+esc(settings[series].title)+'</h2><p class="muted">Series workspace · '+total+' planned episodes</p></div></div>':"";
  const seriesTabs=detail?'<nav class="studio-tabs" aria-label="Series workspace"><a href="/#series">‹ All series</a><a href="#cms" data-studio-link="cms">Video episodes</a><a href="#soundtrack" data-studio-link="soundtrack">Soundtrack</a><a href="#series-settings" data-studio-link="series-settings">Series details</a><a href="#teasers" data-studio-link="teasers">Teaser</a>'+(isPS?'<a href="#inventory" data-studio-link="inventory">Inventory</a>':'')+'<a href="/?albums=1&amp;forSeries='+esc(series)+'">Albums</a></nav>':"";
  const detailBody=detail?studioView("series-settings",seriesSettingsPanel(series,settings,token,seriesMessage))+studioView("cms",cmsPanel(series,settings,overrides,selected,token,message,v,thumbnailEditor,storageLocked,subtitleEditor))+studioView("soundtrack",soundtrackPanel(series,settings,overrides,selected,token,soundtrackMessage))+studioView("teasers",teaserPanel(teasers,token,teaserMessage,series,settings))+(isPS?studioView("inventory",inventory):""):"";
  const mode=albumView?"albums":creating?"create":detail?"series":"home";
  const body=albumView?studioView("albums",albumPanel(albums,settings,token,albumOptions)):creating?studioView("series-settings",'<nav class="actions series-nav"><a href="/#series">‹ All series</a></nav>'+seriesSettingsPanel("",settings,token,"",true)):detail?detailBody:home;
  return '<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex,nofollow"><title>Pluffy Studio | Private dashboard</title><style>'+
  "*{box-sizing:border-box}body{margin:0;background:#0c0b10;color:#f4eff8;font:15px system-ui,sans-serif}main{max-width:1100px;margin:auto;padding:28px 18px 60px}header{display:flex;justify-content:space-between;align-items:center;gap:16px;flex-wrap:wrap}h1{font-size:clamp(30px,5vw,48px);margin:8px 0}h2{font-size:20px;margin-top:30px}small,.muted{color:#b3a9c1}.tag{color:#d8b4fe;font-size:12px;letter-spacing:.15em}.cards{display:grid;grid-template-columns:repeat(auto-fit,minmax(135px,1fr));gap:12px;margin:24px 0}.card,.panel{background:#17141f;border:1px solid #30263e;border-radius:16px;padding:16px}.card strong{display:block;font-size:30px;margin-top:8px}.actions{display:flex;flex-wrap:wrap;gap:10px}a{color:#dbbcff;text-decoration:none}a:hover{text-decoration:underline}.actions a,header a,header button{background:#292039;border:1px solid #4c3567;border-radius:10px;padding:11px 14px;color:#dbbcff;font:inherit;cursor:pointer}.table{overflow-x:auto;border:1px solid #30263e;border-radius:14px}table{border-collapse:collapse;width:100%;min-width:560px;background:#15121c}th,td{padding:12px;text-align:left;border-bottom:1px solid #30263e}th{color:#c5b7d7;font-size:12px;text-transform:uppercase}.ep{display:flex;align-items:center;gap:10px}.ep img,.placeholder{width:33px;height:58px;border-radius:5px;object-fit:cover;background:#342747;display:grid;place-items:center;font-size:10px}.status{white-space:nowrap;border-radius:20px;padding:4px 8px;font-size:12px}.ok{background:#16392d;color:#a4edca}.missing{background:#3a2b19;color:#f7d59b}.unknown{background:#30303b;color:#d4d4e3}.analytics-nav a[aria-current=page]{border-color:#d8b4fe;background:#4b3569}.notice{color:#ffd69d}.footer{margin-top:24px;font-size:12px}.thumbnail-editor{margin:18px 0;padding:15px;border:1px solid #493858;border-radius:12px;background:#110f17}.thumbnail-edit-layout{display:flex;gap:16px;align-items:flex-start;margin-top:12px}.thumbnail-edit-layout>div{flex:1;min-width:0}.thumbnail-edit-layout img{width:110px;aspect-ratio:9/16;object-fit:cover;border-radius:9px;background:#000}.thumbnail-edit-layout img[hidden]{display:none}.thumbnail-edit-layout .actions{margin-top:12px}.thumbnail-edit-layout input[type=file]{max-width:100%}@media(max-width:460px){.thumbnail-edit-layout{flex-direction:column}.thumbnail-edit-layout img{width:120px}.thumbnail-edit-layout>div{width:100%}}.cms{margin:20px 0}.cms h2{margin-top:0}.cms label{display:block;margin:15px 0 6px;color:#d8cbe5}.cms input:not([type=hidden]),.cms textarea{display:block;width:100%;background:#0c0b10;border:1px solid #493858;border-radius:9px;color:#fff;font:inherit;padding:12px;color-scheme:dark}.cms textarea{resize:vertical}.song-row{min-width:0;margin:12px 0;padding:14px;border:1px solid #493858;border-radius:12px}.song-row legend{color:#d8b4fe;font-weight:600;padding:0 6px}.song-row label:first-of-type{margin-top:4px}.song-row input{margin-top:6px}.song-row .remove-song{margin-top:12px;background:transparent;border-color:#694851;color:#f1bac7}.cms button:disabled{opacity:.45;cursor:default}.cms button{padding:12px 16px;background:#4b3569;color:#fff;border:1px solid #9b79bc;border-radius:9px;font:inherit;cursor:pointer}.ep-picks{display:flex;flex-wrap:wrap;gap:6px}.ep-pick{padding:7px 9px;border:1px solid #493858;border-radius:6px;font-size:12px}.ep-pick.selected{background:#4b3569;color:#fff;outline:2px solid #d8b4fe;outline-offset:1px}.ep-pick.released{background:#164b36;color:#b8ffda;border-color:#3a9a70}.ep-pick.released.selected{background:#164b36;color:#b8ffda;outline:2px solid #d8b4fe;outline-offset:1px}.release-legend{display:flex;align-items:center;flex-wrap:wrap;gap:8px;font-size:12px;color:#c5b7d7}.legend-released,.legend-pending{display:inline-block;width:12px;height:12px;border-radius:3px}.legend-released{background:#164b36;border:1px solid #3a9a70}.legend-pending{background:#17141f;border:1px solid #493858;margin-left:8px}.series-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:14px;margin:14px 0 26px}.series-card{display:flex;align-items:center;gap:16px;padding:14px;background:#17141f;border:1px solid #493858;border-radius:16px;color:#f4eff8;min-width:0}.series-card:hover,.series-card:focus-visible{border-color:#d8b4fe;background:#221b2e;text-decoration:none}.series-card img{width:82px;aspect-ratio:2/3;object-fit:cover;border-radius:10px;background:#292039}.series-card h3{font-size:18px;margin:0;line-height:1.2}.series-card p{margin:8px 0}.series-arrow{margin-left:auto;font-size:30px;color:#d8b4fe}.production-status{display:inline-flex;align-items:center;white-space:nowrap;font-size:12px;font-weight:700;padding:5px 10px;border:1px solid;border-radius:20px}.st-publish{background:#153d35!important;color:#9aefcf!important;border-color:#328d6e!important}.st-ongoing{background:#183c58!important;color:#9fd8ff!important;border-color:#3980b6!important}.st-upcoming{background:#30263e!important;color:#deccf5!important;border-color:#65547c!important}.st-completed{background:#483518!important;color:#ffe0a1!important;border-color:#a67c35!important}.section-head{display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap}.section-head h2,.section-head h3{margin:0}.settings-grid{display:grid;grid-template-columns:1fr 1fr;gap:14px}.cms select{display:block;width:100%;background:#0c0b10;border:1px solid #493858;border-radius:9px;color:#fff;font:inherit;padding:12px;color-scheme:dark}.episode-picker-layout{display:grid;grid-template-columns:minmax(0,1fr) minmax(155px,220px);gap:18px;margin-top:16px}.ep-picks{display:grid;grid-template-columns:repeat(auto-fill,minmax(44px,1fr));gap:8px;margin-top:14px}.ep-pick{display:grid;place-items:center;min-height:42px;text-align:center;font-size:14px;font-weight:700}.ep-pick.selected{outline:2px solid #d8b4fe;outline-offset:2px}.jump-row{display:flex;gap:8px;align-items:center;max-width:210px}.jump-row button{white-space:nowrap}.jump-form label{margin-top:0}.pager{display:flex;align-items:center;gap:12px;flex-wrap:wrap;margin-top:12px;color:#b3a9c1;font-size:12px}.status-legend{border:1px solid #493858;border-radius:12px;padding:14px;background:#100e17;align-self:start}.status-legend h3{margin:0 0 10px;font-size:14px}.status-legend .production-status{display:table;margin:8px 0}.status-legend p{font-size:12px;line-height:1.4}.episode-edit-title{margin-top:24px;padding-top:18px;border-top:1px solid #493858}.series-heading{display:flex;align-items:center;gap:14px;margin:24px 0 16px}.series-heading img{width:68px;aspect-ratio:2/3;object-fit:cover;border-radius:10px;background:#292039}.series-heading h2{margin:0 0 8px;font-size:clamp(20px,4vw,32px)}.series-heading p{margin:0}.series-nav{margin:16px 0}.series-nav a{white-space:nowrap}button:focus-visible,a:focus-visible,input:focus-visible,select:focus-visible,textarea:focus-visible{outline:2px solid #dbbcff;outline-offset:2px}@media(max-width:680px){.series-grid,.settings-grid,.episode-picker-layout{grid-template-columns:1fr}.status-legend .production-status{display:inline-flex;margin:3px 4px 3px 0}.series-card img{width:64px}.series-card h3{font-size:16px}.ep-picks{grid-template-columns:repeat(auto-fill,minmax(42px,1fr))}}"+'.new-series-button{display:inline-flex;align-items:center;gap:8px;background:#4b3569;border:1px solid #9b79bc;color:#fff;padding:11px 16px;border-radius:10px;font-weight:700}.new-series-button:hover{text-decoration:none;background:#6b4c95}.series-cover{width:82px;aspect-ratio:2/3;object-fit:cover;border-radius:10px;background:#292039;flex-shrink:0}.series-heading .series-cover{width:68px}.artwork-placeholder{display:grid;place-items:center;color:#b896ef;background:linear-gradient(145deg,#332543,#191522);border:1px solid #493858;font-size:24px}.draft-note{display:inline-block;color:#b3a9c1;font-size:12px;margin-left:8px}.profile-main{display:grid;grid-template-columns:minmax(160px,230px) minmax(0,1fr);gap:22px;align-items:start;margin-top:16px}.profile-poster{width:100%;max-width:230px;aspect-ratio:2/3;object-fit:cover;border-radius:12px;background:#292039}.cms input[type=file]{font-size:12px;padding:10px;max-width:100%}.cms input[type=file]::file-selector-button{border:1px solid #745a92;border-radius:7px;background:#392c4d;color:#eee;padding:7px;cursor:pointer}.cms .check-label{display:flex;align-items:center;gap:8px;font-size:13px}.cms .check-label input[type=checkbox]{width:16px;display:inline-block;accent-color:#b896ef}.character-row{border:1px solid #493858;border-radius:12px;padding:14px;margin:12px 0;min-width:0}.character-row legend{color:#d8b4fe;padding:0 6px;font-weight:600}.character-fields{display:grid;grid-template-columns:80px minmax(0,1fr);gap:14px;align-items:start}.character-photo{display:grid;place-items:center;width:80px;aspect-ratio:3/4;border-radius:8px;background:#292039;color:#b896ef;overflow:hidden;font-size:22px}.character-photo img{width:100%;height:100%;object-fit:cover}.character-inputs label:first-child{margin-top:0}.remove-character{margin-top:12px;background:transparent!important;border-color:#694851!important;color:#f1bac7!important}.publish-profile{border-top:1px solid #493858;padding-top:14px;margin-top:22px}.publish-profile h3{margin-top:0}@media(max-width:600px){.profile-main{grid-template-columns:1fr}.poster-upload{max-width:260px}.series-cover{width:64px}.character-fields{grid-template-columns:60px minmax(0,1fr)}.character-photo{width:60px}} .album-visibility{display:flex;align-items:center;justify-content:space-between;gap:16px;padding:14px;border:1px solid #493858;border-radius:12px;background:#20192b;margin:16px 0}.album-visibility h3,.album-visibility p{margin:0}.album-visibility p{margin-top:5px}.album-visibility form{margin:0;flex-shrink:0}.cms .album-switch{display:inline-flex;align-items:center;gap:8px;min-height:44px;padding:6px 11px;border-radius:24px;background:#38333e;border:1px solid #746b7d;color:#fff}.album-switch span{display:block;width:30px;height:18px;background:#706776;border-radius:18px;position:relative}.album-switch span:before{content:"";position:absolute;top:2px;left:2px;width:14px;height:14px;border-radius:50%;background:#fff}.cms .album-switch[aria-checked=true]{background:#173c31;border-color:#4ca886}.album-switch[aria-checked=true] span{background:#45a880}.album-switch[aria-checked=true] span:before{left:14px}.album-switch:focus-visible{outline:2px solid #fff;outline-offset:3px}.album-admin-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,255px),1fr));gap:13px;margin-top:18px}.album-admin-card{display:flex;gap:12px;align-items:center;padding:12px;border:1px solid #493858;border-radius:12px;background:#20192b;color:#fff}.album-admin-card img,.album-admin-card>span{width:74px;aspect-ratio:1;object-fit:cover;border-radius:9px;background:#30263f;display:grid;place-items:center;flex-shrink:0}.album-admin-card h3{margin:0;font-size:16px;overflow-wrap:anywhere}.album-admin-card p{margin:4px 0}.album-photo-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,200px),1fr));gap:12px}.album-photo textarea{min-height:84px}.pending-photo button{margin-top:8px}.album-admin-comment{border-top:1px solid #493858;padding:12px 0}.album-admin-comment p{white-space:pre-wrap;overflow-wrap:anywhere}.album-admin-comment small{margin-left:6px}.album-photo{min-width:0;border:1px solid #493858;border-radius:10px;padding:8px}.album-photo img{display:block;width:100%;aspect-ratio:1;object-fit:contain;background:#100d14;border-radius:6px}.album-photo .check-label{margin:9px 0 0}.album-photo .check-label input[type=checkbox]{padding:0}.album-admin-card:hover{background:#332543}'+studioLayoutCSS+videoUploadCSS+'</style></head>'+studioShell({mode,refresh:detailURL+(detail&&selected?'&edit='+encodeURIComponent(selected):'')+(mode==="home"?'?days='+days:""),tokenMarkup:csrfField(token),body,seriesHero,seriesTabs,checked:new Date().toLocaleString("en-MY",{timeZone:"Asia/Kuala_Lumpur"})})+'</html>';
}
export default {async fetch(req,env){
  const u=new URL(req.url);
  const viewer=async (handler,previewRead=false)=>publicCors(req,await handler(req,env),previewRead);
  const playback=async(handler,previewRead=false)=>{
    if(req.method!=="OPTIONS"&&!await siteLive(env).catch(()=>false))return publicCors(req,maintenanceResponse(),previewRead);
    return viewer(handler,previewRead);
  };
  if(u.pathname==="/api/festive-theme")return viewer(publicFestiveTheme,true);
  if(u.pathname==="/api/site-status")return viewer(publicSiteStatus,true);
  if(u.pathname==="/api/thumbnail")return viewer(publicThumbnail,true);
  if(u.pathname==="/api/subtitle")return playback(publicSubtitle,true);
  if(u.pathname==="/api/paid-availability")return viewer(paidAvailability,true);
  if(u.pathname==="/api/payments")return viewer(paymentsAPI);
  if(u.pathname==="/api/live-payments")return viewer(livePaymentsAPI);
  if(u.pathname==="/api/stripe-live-webhook")return stripeLiveWebhook(req,env);
  if(u.pathname==="/api/premium-video")return playback(premiumVideo);
  if(u.pathname==="/api/stripe-webhook")return stripeWebhook(req,env);
  if(u.pathname==="/api/test-video")return playback(testVideo);
  if(u.pathname==="/api/free-video")return playback(freeVideo,true);
  if(u.pathname==="/api/free-watch")return playback(freeWatch);
  if(["/api/reactions","/api/viewer-sync","/api/viewer-session"].includes(u.pathname))return viewer(viewerAPI);
  if(u.pathname==="/api/episode-engagement")return viewer((r,e)=>engagementAPI(r,e,authenticatedViewer,paidAvailability));
  if(u.pathname==="/analytics/event")return viewer(ingest);
  if(u.pathname==="/api/cms")return viewer(publicCMS,true);
  if(u.pathname==="/api/albums")return viewer(publicAlbumsAPI,true);
  if(u.pathname==="/api/album-comments")return viewer(albumCommentsAPI,true);
  if(u.pathname==="/studio-video-upload.js"&&req.method==="GET")return reply(videoUploadScript,200,{"Content-Type":"application/javascript; charset=utf-8"});
  if(u.pathname==="/studio-layout.js"&&req.method==="GET")return reply(studioLayoutScript,200,{"Content-Type":"application/javascript; charset=utf-8"});
  if(u.pathname==="/studio-album.js"&&req.method==="GET")return reply(albumScript,200,{"Content-Type":"application/javascript; charset=utf-8"});
  if(u.pathname.startsWith("/api/media/")&&req.method==="GET")return publicCors(req,await seriesMedia(env,u.pathname.slice("/api/media/".length),true),true);
  if(u.pathname==="/studio-thumbnail.js"&&req.method==="GET")return reply(thumbnailScript,200,{"Content-Type":"application/javascript; charset=utf-8"});
  if(u.pathname==="/studio-profile.js"&&req.method==="GET")return reply(profileScript,200,{"Content-Type":"application/javascript; charset=utf-8"});
  if(u.pathname==="/cms-form.js"&&req.method==="GET")return reply(cmsFormScript,200,{"Content-Type":"application/javascript; charset=utf-8"});
  if(!env.ADMIN_USER||!env.ADMIN_PASSWORD||env.ADMIN_PASSWORD.length<16||!env.LOGIN_LIMITER||!env.VIDEOS)return reply("Studio not configured. Check the deployment secrets and bindings.",503);
  if(u.pathname==="/cms/episode-comment/remove"&&req.method==="POST"){
    if(!await auth(req,env))return login("Sign in again.",401);
    const form=await req.formData();
    if(!await validStudioCsrf(req,env,form.get("csrf")))return login("Invalid session. Refresh Studio.",403);
    try{await moderateEngagement(env,form.get("id"));return reply(null,303,{"Location":"/#audience"});}catch{return reply("Could not remove comment.",400);}
  }
  if(u.pathname.startsWith("/studio/video-upload/")){
    if(req.method!=="POST")return reply(JSON.stringify({error:"Method not allowed."}),405,{"Content-Type":"application/json"});
    if(!await auth(req,env))return reply(JSON.stringify({error:"Sign in again."}),401,{"Content-Type":"application/json"});
    if(req.headers.get("Origin")!==u.origin||!await validStudioCsrf(req,env,req.headers.get("X-CSRF-Token")))return reply(JSON.stringify({error:"Invalid upload session. Refresh Studio."}),403,{"Content-Type":"application/json"});
    try{
      const internal=new URL(u.pathname.slice("/studio".length)+u.search,"https://cms.internal");
      const r=await env.CMS.get(env.CMS.idFromName("pluffy-cms-v1")).fetch(new Request(internal,req));
      return reply(r.body,r.status,{"Content-Type":"application/json; charset=utf-8"});
    }catch{return reply(JSON.stringify({error:"Upload service unavailable. Try again."}),503,{"Content-Type":"application/json"});}
  }
  if(["/studio/thumbnail-jobs","/studio/thumbnail-source","/studio/thumbnail","/studio/custom-thumbnail"].includes(u.pathname)){
    if(!await auth(req,env))return reply("Unauthorized",401);
    const writeAuthorized=req.method==="POST"&&req.headers.get("Origin")===u.origin&&await validStudioCsrf(req,env,req.headers.get("X-CSRF-Token"));
    return studioThumbnail(req,env,{writeAuthorized});
  }
  if(u.pathname==="/studio/subtitles"){if(!await auth(req,env))return reply("Unauthorized",401);return studioSubtitle(req,env);}
  if(u.pathname==="/csrf"&&req.method==="GET"){
    if(!await auth(req,env))return reply("Sign in again.",401);
    if(req.headers.get("Sec-Fetch-Site")==="cross-site")return reply("Invalid request origin",403);
    return reply(JSON.stringify({csrf:await studioCsrf(req,env)}),200,{"Content-Type":"application/json; charset=utf-8"});
  }
  if(u.pathname.startsWith("/media/")&&req.method==="GET"){if(!await auth(req,env))return reply("Unauthorized",401);return seriesMedia(env,u.pathname.slice("/media/".length),false);}
  if(req.method==="POST"&&["/cms/profile","/cms/album"].includes(u.pathname)){
    if(!await auth(req,env))return login("Sign in again.",401);
    const origin=req.headers.get("Origin");if((origin&&origin!=="null"&&origin!==u.origin)||req.headers.get("Sec-Fetch-Site")==="cross-site")return reply("Invalid request origin",403);
    const type=req.headers.get("Content-Type")||"";if(!type.startsWith("multipart/form-data")||Number(req.headers.get("Content-Length")||0)>20000000)return reply("Invalid or oversized series form",400);
    let form;try{const bytes=await req.arrayBuffer();if(bytes.byteLength>20000000)return reply("Upload too large",413);form=await new Response(bytes,{headers:{"Content-Type":type}}).formData();}catch{return reply("Invalid form data",400);}
    if(!await validStudioCsrf(req,env,form.get("csrf")))return reply("Your session has changed. Refresh Studio and try again.",403);
    if(u.pathname==="/cms/album"){
      try{const key=await saveAlbum(form,env);const location="/?albums=1&album="+encodeURIComponent(key)+"&albumSaved=1#albums";if(req.headers.get("Accept")==="application/json")return reply(JSON.stringify({location}),200,{"Content-Type":"application/json; charset=utf-8"});return reply(null,303,{"Location":location});}
      catch(e){return html('<!doctype html><title>Unable to save album</title><h1>Unable to save album</h1><p>'+esc(e.message)+'</p><a href="/?albums=1">Return to albums</a>',400);}
    }
    try{const {series,created}=await saveProfile(form,env);const location="/?series="+encodeURIComponent(series)+"&"+(created?"created=1":"seriesSaved=1")+"#series-settings";if(req.headers.get("Accept")==="application/json")return reply(JSON.stringify({location}),200,{"Content-Type":"application/json; charset=utf-8"});return reply(null,303,{"Location":location});}
    catch(e){const k=form.get("series");return html('<!doctype html><title>Studio error</title><h1>Unable to save series</h1><p>'+esc(e.message)+'</p><a href="/'+(seriesKey(k)?"?series="+encodeURIComponent(k):"?new=1")+'#series-settings">Return to series editor</a>',400);}
  }
  if(req.method==="POST"&&["/cms/save","/cms/teaser","/cms/series","/cms/profile/publish","/cms/album/publish","/cms/album/unpublish","/cms/album/comment/delete","/cms/album/visibility","/cms/site-status","/cms/festive-theme"].includes(u.pathname)){
    if(!await auth(req,env))return login("Sign in again.",401);
    const origin=req.headers.get("Origin");if((origin&&origin!=="null"&&origin!==u.origin)||req.headers.get("Sec-Fetch-Site")==="cross-site")return reply("Invalid request origin",403);
    if(!(req.headers.get("Content-Type")||"").startsWith("application/x-www-form-urlencoded")||Number(req.headers.get("Content-Length")||0)>100000)return reply("Invalid form",400);
    const body=await req.text();if(body.length>100000)return reply("Form too large",413);const form=new URLSearchParams(body);
    if(!await validStudioCsrf(req,env,form.get("csrf")))return reply("Your session has changed. Refresh Studio and try again.",403);
    try{
      if(u.pathname==="/cms/festive-theme"){await saveFestiveTheme(form,env);return reply(null,303,{"Location":"/?theme=saved#festive-theme"});}
      if(u.pathname==="/cms/site-status"){await saveSiteLive(form,env);return reply(null,303,{"Location":"/?siteStatus=saved#site-status"});}
      if(u.pathname==="/cms/album/visibility"){const visible=await saveAlbumVisibility(form,env);return reply(null,303,{"Location":"/?albums=1&albumVisibility="+(visible?"visible":"hidden")+"#albums"});}
      if(u.pathname==="/cms/album/comment/delete"){const key=await removeAlbumComment(form,env);return reply(null,303,{"Location":"/?albums=1&album="+encodeURIComponent(key)+"&commentRemoved=1#album-comments"});}
      if(u.pathname==="/cms/album/publish"||u.pathname==="/cms/album/unpublish"){const show=u.pathname==="/cms/album/publish",key=await publishAlbum(form,env,show);return reply(null,303,{"Location":"/?albums=1&album="+encodeURIComponent(key)+(show?"&albumPublished=1":"&albumUnpublished=1")+"#albums"});}
      if(u.pathname==="/cms/profile/publish"){const series=await publishProfile(form,env);return reply(null,303,{"Location":"/?series="+encodeURIComponent(series)+"&profilePublished=1#series-settings"});}
      if(u.pathname==="/cms/teaser"){const series=await saveTeaser(form,env);return reply(null,303,{"Location":"/?series="+encodeURIComponent(series)+"&teaserSaved=1#teasers"});}
      if(u.pathname==="/cms/series"){const series=await saveSeries(form,env);return reply(null,303,{"Location":"/?series="+encodeURIComponent(series)+"&seriesSaved=1#series-settings"});}
      const {series,n}=await saveCMS(form,env);const music=form.get("section")==="soundtrack";return reply(null,303,{"Location":"/?series="+encodeURIComponent(series)+"&edit="+n+(music?"&soundtrackSaved=1#soundtrack":"&saved=1#cms")});
    }catch(e){if(u.pathname==="/cms/festive-theme")return html('<title>Theme error</title><h1>Unable to update festive theme</h1><p>'+esc(e.message)+'</p><a href="/#festive-theme">Return to Festive theme</a>',400);if(u.pathname==="/cms/site-status")return html('<title>Website status error</title><h1>Unable to update website status</h1><p>'+esc(e.message)+'</p><a href="/#site-status">Return to Site status</a>',400);if(u.pathname.startsWith("/cms/album/"))return html('<title>Album error</title><h1>Unable to update album</h1><p>'+esc(e.message)+'</p><a href="/?albums=1&amp;album='+encodeURIComponent(form.get("album")||"")+'">Return to album</a>',400);const series=form.get("series"),n=Number(form.get("episode")),back=seriesKey(series)?"/?series="+encodeURIComponent(series)+(episodeNumber(series,n)?"&edit="+n+(form.get("section")==="soundtrack"?"#soundtrack":"#cms"):"#series-settings"):"/";return html('<!doctype html><html lang="en"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Unable to save · Pluffy Studio</title><style>body{background:#100f16;color:#f6f2fc;font:16px/1.5 system-ui,sans-serif;padding:24px;max-width:680px;margin:40px auto}main{background:#1a1822;border:1px solid #393443;padding:24px;border-radius:12px}a{color:#ffdf42}p{overflow-wrap:anywhere}</style><main><h1>Unable to save</h1><p>'+esc(e.message)+'</p><a href="'+esc(back)+'">Return to Studio</a></main></html>',400);}
  }
  if(req.method==="POST"&&["/login","/logout"].includes(u.pathname)){
    const origin=req.headers.get("Origin");
    if((origin&&origin!=="null"&&origin!==u.origin)||req.headers.get("Sec-Fetch-Site")==="cross-site")
      return login("Open Pluffy Studio directly and try again.",403);
    if(!(req.headers.get("Content-Type")||"").startsWith("application/x-www-form-urlencoded"))return login("Invalid sign-in request.",400);
    const length=Number(req.headers.get("Content-Length")||0);
    if(length>8192)return login("Sign-in request too large.",400);
    const body=await req.text();
    if(body.length>8192)return login("Sign-in request too large.",400);
    const form=new URLSearchParams(body);
    const submitted=form.get("csrf")||"", stored=readCsrf(req);
    if(u.pathname==="/logout"){
      if(!await auth(req,env)||!await validStudioCsrf(req,env,submitted))return login("Your session has changed. Sign in again if needed.",403);
      return reply(null,303,{"Location":"/","Set-Cookie":cookie("",0)});
    }
    if(!/^[a-f0-9]{64}$/.test(submitted)||!/^[a-f0-9]{64}$/.test(stored)||!await same(submitted,stored))return login("Your sign-in form expired or cookies were blocked. Please try again with cookies enabled.",403);
    const result=await env.LOGIN_LIMITER.limit({key:req.headers.get("CF-Connecting-IP")||"unknown"});
    if(!result.success)return login("Too many login attempts. Try again in one minute.",429,{"Retry-After":"60"});
    const username=form.get("username")||"",password=form.get("password")||"";
    const [user,pass]=await Promise.all([same(username.trim(),env.ADMIN_USER.trim()),same(password,env.ADMIN_PASSWORD)]);
    if(!user||!pass)return login("Username or password does not match. Check the credentials saved in GitHub Secrets.",401);
    return reply(null,303,{"Location":"/","Set-Cookie":cookie(await session(env),TTL)});
  }
  if(u.pathname==="/payment-diagnostics"){
    if(!await auth(req,env))return login("Sign in to check live payments.",401);
    if(req.method!=="GET")return reply("Method not allowed",405);
    const result=await stripeLiveDiagnostics(env);
    if(req.headers.get("Accept")==="application/json")return reply(JSON.stringify(result),200,{"Content-Type":"application/json; charset=utf-8"});
    const rows=result.checks.map(c=>'<tr><td>'+esc(c.label)+'</td><td>'+ (c.ok?'<b class="ok">Read access OK</b>':'<b class="fail">Check required</b>')+'</td><td>'+esc(c.ok?(c.chargesEnabled===undefined?"Read-only request succeeded.":c.chargesEnabled?"Charges enabled.":"Charges disabled. Check account requirements."):[c.status?"HTTP "+c.status:"No confirmed response",c.code,c.permission,c.reference].filter(Boolean).join(" · "))+'</td></tr>').join("");
    return html('<!doctype html><html lang="en"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Payment diagnostics · Pluffy Studio</title><style>body{background:#100f16;color:#f6f2fc;font:16px/1.5 system-ui,sans-serif;padding:20px;max-width:850px;margin:30px auto}main{background:#1a1822;border:1px solid #393443;padding:20px;border-radius:12px}table{border-collapse:collapse;width:100%;overflow-wrap:anywhere}td,th{padding:12px 8px;border-bottom:1px solid #393443;text-align:left;vertical-align:top}a{color:#ffdf42}.ok{color:#84e2ad}.fail{color:#ffb9b9}small{color:#c7bcd8}</style><main><h1>Live payment diagnostics</h1><p>'+esc(result.configured?"Live checkout configuration is present.":"Live checkout is not fully configured.")+'</p><p>These checks use read-only Stripe requests. No checkout, customer, payment or refund is created. Read access does not establish write access.</p><table><thead><tr><th>Resource</th><th>Result</th><th>Detail</th></tr></thead><tbody>'+rows+'</tbody></table><p>If checkout still fails, inspect the returned Stripe reference in <a href="https://dashboard.stripe.com/workbench/logs" target="_blank" rel="noopener">Stripe Workbench logs</a>. Never share your secret keys.</p><p><a href="/#monetisation">Return to Monetisation</a></p></main></html>');
  }
  if(u.pathname==="/protect-episodes"){
    if(!await auth(req,env))return login("Sign in to manage episodes.",401);
    if(req.method!=="GET")return reply("File migration is disabled. Use Episode manager to change access.",405);
    return reply(null,303,{"Location":"/?series=ps#cms"});
  }
  if(u.pathname!=="/")return reply("Not found",404);
  if(req.method!=="GET")return reply("Method not allowed",405,{"Allow":"GET"});
  if(!await auth(req,env))return login();
  const albumView=u.searchParams.get("albums")==="1";
  if(albumView){
    const [settings,albums,visibility]=await Promise.all([seriesList(env).catch(()=>null),albumList(env).catch(()=>null),albumVisibility(env).catch(()=>null)]),token=await studioCsrf(req,env),albumOptions={visibility,selected:u.searchParams.get("album")||"",creating:u.searchParams.get("newAlbum")==="1",series:u.searchParams.get("forSeries")||"",message:u.searchParams.get("albumVisibility")==="visible"?"Albums are now visible.":u.searchParams.get("albumVisibility")==="hidden"?"Albums are now hidden.":u.searchParams.get("albumSaved")==="1"?"Album saved.":u.searchParams.get("albumPublished")==="1"?"Album published. It appears when Albums are enabled.":u.searchParams.get("albumUnpublished")==="1"?"Album unpublished.":u.searchParams.get("commentRemoved")==="1"?"Comment removed.":""};
    const cp=Number(u.searchParams.get("commentPage")||0);albumOptions.commentPage=Number.isSafeInteger(cp)&&cp>=0&&cp<=100000?cp:0;
    if(albums?.some(a=>a.id===albumOptions.selected))albumOptions.comments=await studioAlbumComments(env,albumOptions.selected,albumOptions.commentPage).catch(()=>null);
    return html(page({token,settings,albumView:true,albums,albumOptions}),200);
  }
  const days=[1,7,30].includes(Number(u.searchParams.get("days")))?Number(u.searchParams.get("days")):7;
  const settings=await seriesList(env).catch(()=>null),requested=u.searchParams.get("series"),creating=u.searchParams.get("new")==="1",candidate=seriesKey(requested)?requested:!requested&&u.searchParams.has("edit")?"ps":"",series=!creating&&settings&&Object.hasOwn(settings,candidate)?candidate:"";
  const [v,a,m,c,rx,t,eng]=await Promise.allSettled([
    series?videos(env,series):null,series==="ps"?assets(env):null,!series&&!creating?audience(env,days):null,
    series?studioEpisodes(env,series):null,!series&&!creating?reactionSummary(env):null,series?teaserList(env,true):null,!series&&!creating?engagementSummary(env):null
  ]);
  const val=r=>r.status==="fulfilled"?r.value:null;
  const token=await studioCsrf(req,env),[websiteLive,websiteTheme]=await Promise.all([siteLive(env).catch(()=>null),festiveTheme(env).catch(()=>null)]);
  let thumbnailEditor="",subtitleEditor="",subtitleInventory={};
  if(series==="ps")subtitleInventory=await studioCaptionInventory(env,series).catch(()=>({}));
  if(series&&settings[series].count){
    const requestedEp=u.searchParams.get("edit"),parsed=/^\d{1,3}$/.test(requestedEp||"")?Number(requestedEp):1;
    const n=Math.min(settings[series].count,Math.max(1,parsed||1));
    if(episodeNumber(series,n)){let mode=await thumbnailState(env,series,n).catch(()=>"pending");if(mode==="pending"&&series==="ps"&&val(a)?.has("assets/thumbs/ps-ep"+pad(n)+".jpg"))mode="legacy";thumbnailEditor=thumbnailPanel(series,n,mode);const caption=await captionRecord(env,series,n,{studio:true}).catch(()=>({state:"pending"}));subtitleEditor=subtitlePanel(series,n,caption.state);}
  }
  return html(page({thumbnailEditor,subtitleEditor,subtitleInventory,websiteLive,websiteTheme,themeSaved:u.searchParams.get("theme")==="saved",siteStatusSaved:u.searchParams.get("siteStatus")==="saved",storageLocked:legacyBucketPrivate(env),productionMode:liveMode(env),productionReady:liveReady(env),stripeConnected:/^(sk|rk)_test_/.test(env.STRIPE_SECRET_KEY||"")&&/^whsec_/.test(env.STRIPE_WEBHOOK_SECRET||""),token,v:val(v),a:val(a),analytics:val(m),engagement:val(eng),days,overrides:val(c),selected:u.searchParams.get("edit"),soundtrackMessage:u.searchParams.get("soundtrackSaved")==="1"?"Soundtrack changes saved.":"",message:u.searchParams.get("uploaded")==="1"?"Video uploaded to private Cloudflare storage. Viewer access saved.":u.searchParams.get("saved")==="1"?"Episode changes saved.":"",reactions:val(rx),teasers:val(t),teaserMessage:u.searchParams.get("teaserSaved")==="1"?(settings?.[series]?.published?"Teaser saved. Visitors will see it on their next page load.":"Teaser saved privately in Studio."):"",settings,series,creating,seriesMessage:u.searchParams.get("profilePublished")==="1"?"Series profile published.":u.searchParams.get("created")==="1"?"Series created as a private draft.":u.searchParams.get("seriesSaved")==="1"?"Series changes saved.":""}),200);
}};



