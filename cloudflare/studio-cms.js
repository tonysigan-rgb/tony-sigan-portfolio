import { DurableObject } from "cloudflare:workers";
const ORIGIN="https://tonysigan-rgb.github.io";
const DEFAULTS=[{"name":"","plot":"A drunken mistake involving secret love letters and an unexpected kiss turns Theo's academic rivalry with Raymond into something far more complicated.","release":"","tracks":[{"title":"Shut Your Mouth (and Kiss Me)","link":"https://www.epidemicsound.com/music/tracks/648d695c-02ac-4e99-b59b-52c7a2bc8efb/","by":[["Loving Caliber","https://www.epidemicsound.com/artists/loving-caliber/"]]},{"title":"Like It Like That","link":"https://www.epidemicsound.com/music/tracks/f942b50a-f928-46e7-afb3-78fe41186b85/","by":[["Mindme","https://www.epidemicsound.com/artists/mindme/"]],"feat":[["Le June","https://www.epidemicsound.com/artists/le-june/"]]}]},{"name":"","plot":"Theo struggles with the consequences of his confession as his longtime crush, Owen, and his academic rival, Raymond, begin competing for his affection.","release":"","tracks":[{"title":"A Letter to Buddy","link":"https://www.epidemicsound.com/music/tracks/c00df26c-a8eb-437a-917f-a3a575d00a47/","by":[["Holy See","https://www.epidemicsound.com/artists/holy-see/"]]},{"title":"In Love","link":"https://www.epidemicsound.com/music/tracks/6fa0f12c-9285-3148-80c3-e3c629b16ac3/","by":[["Gamma Skies","https://www.epidemicsound.com/artists/gamma-skies/"]]}]},{"name":"","plot":"As Owen and Raymond grow closer to Theo, their increasingly romantic gestures leave him questioning his true feelings.","release":"","tracks":[{"title":"Why I Try","link":"https://www.epidemicsound.com/music/tracks/42c886c7-0545-3c98-9e83-9785dd6c8f15/","by":[["Loving Caliber","https://www.epidemicsound.com/artists/loving-caliber/"]]},{"title":"Skip the Small Talk","link":"https://www.epidemicsound.com/music/tracks/87fe8bef-def0-457b-9907-788016c7f86d/","by":[["Gamma Skies","https://www.epidemicsound.com/artists/gamma-skies/"]]}]},{"name":"","plot":"Kristovian's unexpected affection complicates Theo's already tangled love life, turning a love triangle into a competition between three hearts.","release":"2026-11-09","tracks":[{"title":"Fire","link":"https://www.epidemicsound.com/music/tracks/ca5077b3-661b-46ab-b0f2-bd7cb12a9b24/","by":[["Tilden Parc","https://www.epidemicsound.com/artists/tilden-parc/"]]},{"title":"Life of the Party","link":"https://www.epidemicsound.com/music/tracks/ad98eae7-2705-4190-bdff-b2fe50b455c8/","by":[["Maybe","https://www.epidemicsound.com/artists/maybe-2/"]]},{"title":"Number One","link":"https://www.epidemicsound.com/music/tracks/5b7d1e23-e612-37f5-92c4-bf8f923fbc14/","by":[["Romaro","https://www.epidemicsound.com/artists/romaro/"]],"feat":[["Elena Persson","https://www.epidemicsound.com/artists/elena-persson/"]]}]},{"name":"","plot":"Jealousy and misunderstandings push Raymond away as Theo's growing closeness with Kristovian threatens their fragile relationship.","release":"2026-11-23","tracks":[{"title":"I Do Believe","link":"https://www.epidemicsound.com/music/tracks/6e34314d-2bbf-3115-8d35-31f5ac1c6db6/","by":[["Craig Reever","https://www.epidemicsound.com/artists/craig-reever/"]],"feat":[["Mia Niles","https://www.epidemicsound.com/artists/mia-niles/"]]},{"title":"Stay with Me","link":"https://www.epidemicsound.com/music/tracks/34ed1964-6c8c-4bb6-9633-d405f2b55e09/","by":[["IFCHAN","https://www.epidemicsound.com/artists/ifchan/"],["SCENE","https://www.epidemicsound.com/artists/scene/"]]}]},{"name":"The Wrong Person to Love","plot":"A seemingly innocent house party turns into an emotional confrontation when Raymond forces Theo to face the hearts he has unknowingly hurt.","release":"2026-11-30","tracks":[{"title":"Bad for You","link":"https://www.epidemicsound.com/music/tracks/73f51609-8331-4e98-a43f-e2ed49241b89/","by":[["Vicki Vox","https://www.epidemicsound.com/artists/vicki-vox/"]]},{"title":"Not Gonna Wake Up","link":"https://www.epidemicsound.com/music/tracks/1b4dcdcb-62e9-4d59-9103-f762b718fce6/","by":[["Mindme","https://www.epidemicsound.com/artists/mindme/"]],"feat":[["Mia Pfirrman","https://www.epidemicsound.com/artists/mia-pfirrman/"]]},{"title":"Safe and Sound","link":"https://www.epidemicsound.com/music/tracks/ec0a9f93-8587-3314-98fe-f9b9844f323d/","by":[["CLNGR","https://www.epidemicsound.com/artists/clngr/"]]}]},{"name":"","plot":"Owen feels like kissing Theo isn’t right.","release":"2026-12-07","tracks":[{"title":"Pandemonium (Tribute Version)","link":"https://www.epidemicsound.com/music/tracks/fc3c3991-66b1-3144-8790-a5fca2e75481/","by":[["Mondays","https://www.epidemicsound.com/artists/mondays/"]],"feat":[["Hanna Stone","https://www.epidemicsound.com/artists/hanna-stone/"]]},{"title":"I’ll Do It All over Again","link":"https://www.epidemicsound.com/music/tracks/a7fe5f30-0723-4181-a74a-db3d344c3ee3/","by":[["Mindme","https://www.epidemicsound.com/artists/mindme/"]]}]},{"name":"","plot":"","release":"2026-12-14","tracks":[]},{"name":"","plot":"","release":"2026-12-21","tracks":[]},{"name":"","plot":"","release":"2026-12-28","tracks":[]},{"name":"","plot":"","release":"2027-01-04","tracks":[]},{"name":"","plot":"","release":"2027-01-11","tracks":[]},{"name":"","plot":"","release":"2027-01-18","tracks":[]},{"name":"","plot":"","release":"2027-01-25","tracks":[]},{"name":"","plot":"","release":"2027-02-01","tracks":[]},{"name":"","plot":"","release":"2027-02-08","tracks":[]},{"name":"","plot":"","release":"2027-02-15","tracks":[]},{"name":"","plot":"","release":"2027-02-22","tracks":[]},{"name":"","plot":"","release":"2027-03-01","tracks":[]},{"name":"","plot":"","release":"2027-03-08","tracks":[]},{"name":"","plot":"","release":"2027-03-15","tracks":[]},{"name":"","plot":"","release":"2027-03-22","tracks":[]},{"name":"","plot":"","release":"2027-03-29","tracks":[]},{"name":"","plot":"","release":"2027-04-05","tracks":[]},{"name":"","plot":"","release":"2027-04-12","tracks":[]},{"name":"","plot":"","release":"2027-04-19","tracks":[]},{"name":"","plot":"","release":"2027-04-26","tracks":[]},{"name":"","plot":"","release":"2027-05-03","tracks":[]},{"name":"","plot":"","release":"2027-05-10","tracks":[]},{"name":"","plot":"","release":"2027-05-17","tracks":[]},{"name":"","plot":"","release":"2027-05-24","tracks":[]},{"name":"","plot":"","release":"2027-05-31","tracks":[]},{"name":"","plot":"","release":"2027-06-07","tracks":[]},{"name":"","plot":"","release":"2027-06-14","tracks":[]},{"name":"","plot":"","release":"2027-06-21","tracks":[]},{"name":"","plot":"","release":"2027-06-28","tracks":[]},{"name":"","plot":"","release":"2027-07-05","tracks":[]},{"name":"","plot":"","release":"2027-07-12","tracks":[]},{"name":"","plot":"","release":"2027-07-19","tracks":[]},{"name":"","plot":"","release":"2027-07-26","tracks":[]}];
const TEASER_DEFAULTS={ps:{title:"P.S. I Think, I Like You",id:"3OxIWTSi5Rs"},"i-dont-want-to-live-yet":{title:"I Don't Want to Live (Yet)",id:""}};
const teaserKey=k=>typeof k==="string"&&Object.hasOwn(TEASER_DEFAULTS,k);
const videoId=/^[A-Za-z0-9_-]{11}$/;
export function parseTeaser(value){
  const v=text(value,2000);
  if(!v)return "";
  if(videoId.test(v))return v;
  let u;try{u=new URL(v);}catch{throw Error("Enter a valid YouTube video URL or 11-character video ID.");}
  if(u.protocol!=="https:"||u.username||u.password||u.port)throw Error("Use an HTTPS YouTube link.");
  const parts=u.pathname.split("/").filter(Boolean);
  let id="";
  if(u.hostname==="youtu.be"&&parts.length===1)id=parts[0];
  else if(["youtube.com","www.youtube.com","m.youtube.com","www.youtube-nocookie.com","youtube-nocookie.com"].includes(u.hostname)){
    if(u.pathname==="/watch")id=u.searchParams.get("v")||"";
    else if(parts.length===2&&["shorts","embed","live"].includes(parts[0]))id=parts[1];
  }
  if(!videoId.test(id))throw Error("Use a YouTube watch, Shorts, share or embed link.");
  return id;
}
const esc=v=>String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const episode=x=>Number.isInteger(+x)&&+x>=1&&+x<=40?+x:0;
const stub=env=>env.CMS.get(env.CMS.idFromName("pluffy-cms-v1"));
const text=(v,max)=>{if(typeof v!=="string"||v.length>max)throw Error("Text is too long or invalid.");return v.trim();};
function link(v,kind){
  if(!v)return "";
  const u=new URL(v);
  if(u.protocol!=="https:"||!["www.epidemicsound.com","epidemicsound.com"].includes(u.hostname)||u.username||u.password||u.port||!u.pathname.startsWith("/"+kind+"/"))throw Error("Use an official Epidemic Sound URL.");
  return u.href;
}
function singer(t){
  const names=items=>(items||[]).map(a=>a[0]).join(", ");
  const by=names(t.by),feat=names(t.feat);
  return by+(feat?(by?" feat. ":"")+feat:"");
}
function validate(form,previous){
  const n=episode(form.get("episode"));
  if(!n)throw Error("Invalid episode.");
  const name=text(form.get("name")||"",160),plot=text(form.get("plot")||"",2000),release=text(form.get("release")||"",10);
  if(release&&(!/^\d{4}-\d{2}-\d{2}$/.test(release)||!Number.isFinite(Date.parse(release))||new Date(release).toISOString().slice(0,10)!==release))throw Error("Invalid release date.");
  const titles=form.getAll("song_title"),singers=form.getAll("song_singer"),links=form.getAll("song_link");
  if(form.get("song_form")!=="1")throw Error("Please reload Studio before saving.");
  if(titles.length!==singers.length||titles.length!==links.length||titles.length>25)throw Error("Invalid soundtrack form (maximum 25 songs).");
  const tracks=[];
  for(let i=0;i<titles.length;i++){
    const title=text(titles[i],200),artist=text(singers[i],1000),raw=text(links[i],2000);
    if(!title&&!artist&&!raw)continue;
    const old=(previous||[]).find(t=>t.title===title&&singer(t)===artist&&(t.link||"")===raw);
    if(old){tracks.push(old);continue;}
    if(!title||!artist||!raw)throw Error("Please enter the title, singer and song link for song "+(i+1)+".");
    tracks.push({title,link:link(raw,"music/tracks"),by:[[artist,""]]});
  }
  return {n,name,plot,release,tracks};
}
function songRow(t={}){
  return '<fieldset class="song-row"><legend>Song</legend><label>Title<input name="song_title" maxlength="200" value="'+esc(t.title||"")+'" placeholder="Song title"></label><label>Singer / artist<input name="song_singer" maxlength="1000" value="'+esc(singer(t))+'" placeholder="Singer or artist name"></label><label>Song link<input name="song_link" type="url" maxlength="2000" value="'+esc(t.link||"")+'" placeholder="https://www.epidemicsound.com/music/tracks/..."></label><button type="button" class="remove-song">Remove song</button></fieldset>';
}
export const cmsFormScript = '(()=>{const list=document.getElementById("songs"),add=document.getElementById("add-song"),template=document.getElementById("song-template");if(!list||!add||!template)return;const sync=()=>{add.disabled=list.children.length>=25;};add.addEventListener("click",()=>{if(list.children.length>=25)return;list.append(template.content.cloneNode(true));list.lastElementChild.querySelector("input").focus();sync();});list.addEventListener("click",e=>{const b=e.target.closest(".remove-song");if(b){b.closest(".song-row").remove();sync();add.focus();}});sync();})();';
export class PluffyCMS extends DurableObject{
  constructor(ctx,env){super(ctx,env);this.sql=ctx.storage.sql;this.sql.exec("CREATE TABLE IF NOT EXISTS episode_overrides (ep INTEGER PRIMARY KEY, value TEXT NOT NULL, updated TEXT NOT NULL)");this.sql.exec("CREATE TABLE IF NOT EXISTS series_teasers (series TEXT PRIMARY KEY, video_id TEXT NOT NULL, updated TEXT NOT NULL)");}
  async fetch(req){
    const p=new URL(req.url).pathname;
    if(p==="/teasers"&&req.method==="GET"){
      const ids=Object.fromEntries(Object.entries(TEASER_DEFAULTS).map(([key,v])=>[key,v.id]));
      for(const r of this.sql.exec("SELECT series,video_id FROM series_teasers").toArray())if(teaserKey(r.series)&&(r.video_id===""||videoId.test(r.video_id)))ids[r.series]=r.video_id;
      return Response.json(ids);
    }
    if(p==="/teaser"&&req.method==="POST"){
      const b=await req.json();
      if(!teaserKey(b.series)||typeof b.id!=="string"||(!videoId.test(b.id)&&(b.id!==""||b.series==="ps")))return Response.json({error:"Invalid teaser"}, {status:400});
      this.sql.exec("INSERT INTO series_teasers VALUES(?,?,?) ON CONFLICT(series) DO UPDATE SET video_id=excluded.video_id,updated=excluded.updated",b.series,b.id,new Date().toISOString());
      return Response.json({ok:true});
    }
    if(p==="/list"&&req.method==="GET")return Response.json(Object.fromEntries(this.sql.exec("SELECT ep,value FROM episode_overrides ORDER BY ep").toArray().map(r=>[r.ep,JSON.parse(r.value)])));
    if(p==="/save"&&req.method==="POST"){const b=await req.json();this.sql.exec("INSERT INTO episode_overrides VALUES(?,?,?) ON CONFLICT(ep) DO UPDATE SET value=excluded.value,updated=excluded.updated",b.n,JSON.stringify(b),new Date().toISOString());return Response.json({ok:true});}
    if(p==="/reset"&&req.method==="POST"){const b=await req.json();this.sql.exec("DELETE FROM episode_overrides WHERE ep=?",b.n);return Response.json({ok:true});}
    return new Response(null,{status:404});
  }
}
export async function cmsList(env){const r=await stub(env).fetch("https://cms.internal/list");if(!r.ok)throw Error("CMS storage unavailable");return r.json();}
export async function teaserList(env){const r=await stub(env).fetch("https://cms.internal/teasers");if(!r.ok)throw Error("Teaser storage unavailable.");return r.json();}
export async function saveTeaser(form,env){
  const series=form.get("series");if(!teaserKey(series))throw Error("Unknown series.");
  const id=parseTeaser(form.get("teaser")||"");
  if(series==="ps"&&!id)throw Error("Please provide a teaser for the streaming series.");
  const r=await stub(env).fetch("https://cms.internal/teaser",{method:"POST",body:JSON.stringify({series,id})});
  if(!r.ok)throw Error("Teaser could not be saved.");
  return series;
}
export function teaserPanel(ids,token,message=""){
  if(!ids)return '<section id="teasers" class="panel cms"><h2>Teaser manager</h2><p class="notice">Teaser storage unavailable. Refresh and try again.</p></section>';
  return '<section id="teasers" class="panel cms"><h2>Teaser manager</h2><p class="muted">Replace the YouTube teaser for each series. Paste a public or unlisted video link with embedding enabled, then save to publish it on pluffyminis.</p>'+(message?'<p role="status" class="notice">'+esc(message)+'</p>':'')+Object.entries(TEASER_DEFAULTS).map(([key,series])=>{
    const id=ids[key]||"";
    return '<form class="song-row" method="post" action="/cms/teaser"><h3>'+esc(series.title)+'</h3><input type="hidden" name="csrf" value="'+esc(token)+'"><input type="hidden" name="series" value="'+esc(key)+'"><label for="teaser-'+esc(key)+'">YouTube teaser link</label><input id="teaser-'+esc(key)+'" name="teaser" type="text" maxlength="2000" placeholder="https://www.youtube.com/shorts/..." value="'+(id?'https://www.youtube.com/watch?v='+esc(id):'')+'"'+(key==="ps"?' required':'')+'><p class="muted">'+(id?'Published · '+esc(id):'No teaser published yet')+(key!=="ps"?' · Leave empty to remove the teaser.':'')+'</p><div class="actions"><button type="submit">Save &amp; publish teaser</button>'+(id?'<a href="https://tonysigan-rgb.github.io/tony-sigan-portfolio/teaser.html?series='+esc(key)+'" target="_blank" rel="noopener">Preview current teaser ↗</a>':'')+'</div></form>';
  }).join("")+'</section>';
}
export async function publicCMS(req,env){const headers={"Access-Control-Allow-Origin":ORIGIN,"Cache-Control":"no-store","Content-Type":"application/json; charset=utf-8","X-Content-Type-Options":"nosniff"};if(req.method!=="GET")return new Response(null,{status:405,headers});try{return new Response(JSON.stringify({episodes:await cmsList(env),teasers:await teaserList(env)}),{headers});}catch{return new Response("{}",{status:503,headers});}}
export async function saveCMS(form,env){const n=episode(form.get("episode"));if(!n)throw Error("Invalid episode.");const reset=form.get("action")==="reset";const b=reset?{n}:validate(form,((await cmsList(env))[n]||DEFAULTS[n-1]).tracks);const r=await stub(env).fetch("https://cms.internal/"+(reset?"reset":"save"),{method:"POST",body:JSON.stringify(b)});if(!r.ok)throw Error("Storage write failed.");return n;}
export function cmsPanel(overrides,selected,token,message="",videos=null){
  const n=episode(selected)||1,d=overrides?.[n]||DEFAULTS[n-1],custom=!!overrides?.[n];
  const nav=Array.from({length:40},(_,i)=>{
    const num=i+1,nn=String(num).padStart(2,"0"),ep=overrides?.[num]||DEFAULTS[i];
    const available=videos?.has("P.S. I Think, I Like You/ps-ep"+nn+".mp4");
    const release=ep.release?Date.parse(ep.release+"T08:00:00+08:00"):0;
    const released=available===true&&release<=Date.now();
    const state=available==null?"Availability unknown":released?"Released":available?"Scheduled":"Not uploaded";
    return '<a class="ep-pick'+(released?' released':'')+(num===n?' selected':'')+'" href="/?edit='+num+'#cms" title="'+state+'" aria-label="Episode '+nn+' — '+state+'"'+(num===n?' aria-current="page"':'')+'>EP'+nn+(overrides?.[num]?' •':'')+'</a>';
  }).join("");
  if(!overrides)return '<h2 id="cms">Episode manager</h2><p class="notice">CMS storage unavailable. Try refreshing.</p>';
  return '<section id="cms" class="panel cms"><h2>Episode manager</h2><p class="muted">P.S. I Think, I Like You · Edit title, synopsis, release date and music. Saving publishes metadata to the public platform. Video files are unchanged.</p><p class="release-legend"><span class="legend-released"></span> Released <span class="legend-pending"></span> Unreleased / scheduled'+(videos===null?' · Upload status unavailable':'')+'</p><div class="ep-picks">'+nav+'</div><h3>Episode '+String(n).padStart(2,"0")+'</h3><p class="muted">'+(custom?'CMS override active':'Repository baseline (snapshot at CMS setup)')+'</p>'+(message?'<p role="status" class="notice">'+esc(message)+'</p>':'')+'<form method="post" action="/cms/save"><input type="hidden" name="csrf" value="'+esc(token)+'"><input type="hidden" name="episode" value="'+n+'"><label>Episode name (optional)</label><input name="name" maxlength="160" value="'+esc(d.name)+'"><label>Episode plot</label><textarea name="plot" rows="4" maxlength="2000">'+esc(d.plot)+'</textarea><label>Release date (08:00 MYT; empty = immediate, if uploaded)</label><input type="date" name="release" value="'+esc(d.release)+'"><p class="muted">Only this episode changes. Other episodes retain their original release schedule. This is player metadata, not secure access control.</p><h3>Soundtrack credits</h3><p class="muted">Enter the title, singer and official Epidemic Sound song link. Add or remove songs as needed.</p><input type="hidden" name="song_form" value="1"><div id="songs">'+(d.tracks.length?d.tracks.map(songRow).join(""):songRow())+'</div><template id="song-template">'+songRow()+'</template><p><button type="button" id="add-song">+ Add another song</button></p><script src="/cms-form.js" defer></script><div class="actions"><button name="action" value="save">Save &amp; publish</button><button name="action" value="reset">Restore repository defaults</button></div></form></section>';
}
