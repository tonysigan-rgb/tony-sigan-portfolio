import { DurableObject } from "cloudflare:workers";
const ORIGIN="https://tonysigan-rgb.github.io";
const DEFAULTS=[{"name":"","plot":"A drunken mistake involving secret love letters and an unexpected kiss turns Theo's academic rivalry with Raymond into something far more complicated.","release":"","tracks":[{"title":"Shut Your Mouth (and Kiss Me)","link":"https://www.epidemicsound.com/music/tracks/648d695c-02ac-4e99-b59b-52c7a2bc8efb/","by":[["Loving Caliber","https://www.epidemicsound.com/artists/loving-caliber/"]]},{"title":"Like It Like That","link":"https://www.epidemicsound.com/music/tracks/f942b50a-f928-46e7-afb3-78fe41186b85/","by":[["Mindme","https://www.epidemicsound.com/artists/mindme/"]],"feat":[["Le June","https://www.epidemicsound.com/artists/le-june/"]]}]},{"name":"","plot":"Theo struggles with the consequences of his confession as his longtime crush, Owen, and his academic rival, Raymond, begin competing for his affection.","release":"","tracks":[{"title":"A Letter to Buddy","link":"https://www.epidemicsound.com/music/tracks/c00df26c-a8eb-437a-917f-a3a575d00a47/","by":[["Holy See","https://www.epidemicsound.com/artists/holy-see/"]]},{"title":"In Love","link":"https://www.epidemicsound.com/music/tracks/6fa0f12c-9285-3148-80c3-e3c629b16ac3/","by":[["Gamma Skies","https://www.epidemicsound.com/artists/gamma-skies/"]]}]},{"name":"","plot":"As Owen and Raymond grow closer to Theo, their increasingly romantic gestures leave him questioning his true feelings.","release":"","tracks":[{"title":"Why I Try","link":"https://www.epidemicsound.com/music/tracks/42c886c7-0545-3c98-9e83-9785dd6c8f15/","by":[["Loving Caliber","https://www.epidemicsound.com/artists/loving-caliber/"]]},{"title":"Skip the Small Talk","link":"https://www.epidemicsound.com/music/tracks/87fe8bef-def0-457b-9907-788016c7f86d/","by":[["Gamma Skies","https://www.epidemicsound.com/artists/gamma-skies/"]]}]},{"name":"","plot":"Kristovian's unexpected affection complicates Theo's already tangled love life, turning a love triangle into a competition between three hearts.","release":"2026-11-09","tracks":[{"title":"Fire","link":"https://www.epidemicsound.com/music/tracks/ca5077b3-661b-46ab-b0f2-bd7cb12a9b24/","by":[["Tilden Parc","https://www.epidemicsound.com/artists/tilden-parc/"]]},{"title":"Life of the Party","link":"https://www.epidemicsound.com/music/tracks/ad98eae7-2705-4190-bdff-b2fe50b455c8/","by":[["Maybe","https://www.epidemicsound.com/artists/maybe-2/"]]},{"title":"Number One","link":"https://www.epidemicsound.com/music/tracks/5b7d1e23-e612-37f5-92c4-bf8f923fbc14/","by":[["Romaro","https://www.epidemicsound.com/artists/romaro/"]],"feat":[["Elena Persson","https://www.epidemicsound.com/artists/elena-persson/"]]}]},{"name":"","plot":"Jealousy and misunderstandings push Raymond away as Theo's growing closeness with Kristovian threatens their fragile relationship.","release":"2026-11-23","tracks":[{"title":"I Do Believe","link":"https://www.epidemicsound.com/music/tracks/6e34314d-2bbf-3115-8d35-31f5ac1c6db6/","by":[["Craig Reever","https://www.epidemicsound.com/artists/craig-reever/"]],"feat":[["Mia Niles","https://www.epidemicsound.com/artists/mia-niles/"]]},{"title":"Stay with Me","link":"https://www.epidemicsound.com/music/tracks/34ed1964-6c8c-4bb6-9633-d405f2b55e09/","by":[["IFCHAN","https://www.epidemicsound.com/artists/ifchan/"],["SCENE","https://www.epidemicsound.com/artists/scene/"]]}]},{"name":"The Wrong Person to Love","plot":"A seemingly innocent house party turns into an emotional confrontation when Raymond forces Theo to face the hearts he has unknowingly hurt.","release":"2026-11-30","tracks":[{"title":"Bad for You","link":"https://www.epidemicsound.com/music/tracks/73f51609-8331-4e98-a43f-e2ed49241b89/","by":[["Vicki Vox","https://www.epidemicsound.com/artists/vicki-vox/"]]},{"title":"Not Gonna Wake Up","link":"https://www.epidemicsound.com/music/tracks/1b4dcdcb-62e9-4d59-9103-f762b718fce6/","by":[["Mindme","https://www.epidemicsound.com/artists/mindme/"]],"feat":[["Mia Pfirrman","https://www.epidemicsound.com/artists/mia-pfirrman/"]]},{"title":"Safe and Sound","link":"https://www.epidemicsound.com/music/tracks/ec0a9f93-8587-3314-98fe-f9b9844f323d/","by":[["CLNGR","https://www.epidemicsound.com/artists/clngr/"]]}]},{"name":"","plot":"Owen feels like kissing Theo isn’t right.","release":"2026-12-07","tracks":[{"title":"Pandemonium (Tribute Version)","link":"https://www.epidemicsound.com/music/tracks/fc3c3991-66b1-3144-8790-a5fca2e75481/","by":[["Mondays","https://www.epidemicsound.com/artists/mondays/"]],"feat":[["Hanna Stone","https://www.epidemicsound.com/artists/hanna-stone/"]]},{"title":"I’ll Do It All over Again","link":"https://www.epidemicsound.com/music/tracks/a7fe5f30-0723-4181-a74a-db3d344c3ee3/","by":[["Mindme","https://www.epidemicsound.com/artists/mindme/"]]}]},{"name":"","plot":"","release":"2026-12-14","tracks":[]},{"name":"","plot":"","release":"2026-12-21","tracks":[]},{"name":"","plot":"","release":"2026-12-28","tracks":[]},{"name":"","plot":"","release":"2027-01-04","tracks":[]},{"name":"","plot":"","release":"2027-01-11","tracks":[]},{"name":"","plot":"","release":"2027-01-18","tracks":[]},{"name":"","plot":"","release":"2027-01-25","tracks":[]},{"name":"","plot":"","release":"2027-02-01","tracks":[]},{"name":"","plot":"","release":"2027-02-08","tracks":[]},{"name":"","plot":"","release":"2027-02-15","tracks":[]},{"name":"","plot":"","release":"2027-02-22","tracks":[]},{"name":"","plot":"","release":"2027-03-01","tracks":[]},{"name":"","plot":"","release":"2027-03-08","tracks":[]},{"name":"","plot":"","release":"2027-03-15","tracks":[]},{"name":"","plot":"","release":"2027-03-22","tracks":[]},{"name":"","plot":"","release":"2027-03-29","tracks":[]},{"name":"","plot":"","release":"2027-04-05","tracks":[]},{"name":"","plot":"","release":"2027-04-12","tracks":[]},{"name":"","plot":"","release":"2027-04-19","tracks":[]},{"name":"","plot":"","release":"2027-04-26","tracks":[]},{"name":"","plot":"","release":"2027-05-03","tracks":[]},{"name":"","plot":"","release":"2027-05-10","tracks":[]},{"name":"","plot":"","release":"2027-05-17","tracks":[]},{"name":"","plot":"","release":"2027-05-24","tracks":[]},{"name":"","plot":"","release":"2027-05-31","tracks":[]},{"name":"","plot":"","release":"2027-06-07","tracks":[]},{"name":"","plot":"","release":"2027-06-14","tracks":[]},{"name":"","plot":"","release":"2027-06-21","tracks":[]},{"name":"","plot":"","release":"2027-06-28","tracks":[]},{"name":"","plot":"","release":"2027-07-05","tracks":[]},{"name":"","plot":"","release":"2027-07-12","tracks":[]},{"name":"","plot":"","release":"2027-07-19","tracks":[]},{"name":"","plot":"","release":"2027-07-26","tracks":[]}];
const TEASER_DEFAULTS={ps:{title:"P.S. I Think, I Like You",id:"3OxIWTSi5Rs"},"i-dont-want-to-live-yet":{title:"I Don't Want to Live (Yet)",id:""}};
export const SERIES={
  ps:{title:TEASER_DEFAULTS.ps.title,poster:"assets/projects/ps-i-like-you-poster.jpg",count:40,status:"ongoing"},
  "i-dont-want-to-live-yet":{title:TEASER_DEFAULTS["i-dont-want-to-live-yet"].title,poster:"assets/projects/i-dont-want-to-live-yet-poster.webp",count:0,status:"upcoming"}
};
export const MAX_EPISODES=999;
const STATUSES={publish:"Publish",ongoing:"Ongoing",upcoming:"Upcoming",completed:"Completed"};
export const seriesKey=k=>typeof k==="string"&&Object.hasOwn(SERIES,k);
const teaserKey=seriesKey;
const validStatus=k=>typeof k==="string"&&Object.hasOwn(STATUSES,k);
const statusBadge=k=>'<span class="production-status st-'+k+'">'+STATUSES[k]+'</span>';
const statusOptions=(current,automatic="")=>(automatic?'<option value=""'+(!current?' selected':'')+'>Automatic ('+STATUSES[automatic]+')</option>':'')+Object.entries(STATUSES).map(([k,v])=>'<option value="'+k+'"'+(current===k?' selected':'')+'>'+v+'</option>').join("");
const defaultEpisode=(series,n)=>series==="ps"&&DEFAULTS[n-1]?DEFAULTS[n-1]:{name:"",plot:"",release:"",tracks:[]};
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
const episode=x=>/^\d{1,3}$/.test(String(x))&&Number(x)>=1&&Number(x)<=MAX_EPISODES?Number(x):0;
const validCount=x=>Number.isInteger(x)&&x>=0&&x<=MAX_EPISODES;
const readCount=x=>typeof x==="string"&&/^\d{1,3}$/.test(x)&&validCount(Number(x))?Number(x):null;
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
  const status=form.get("production_status")||"";if(status&&!validStatus(status))throw Error("Invalid production status.");
  return {n,name,plot,release,tracks,status};
}
function songRow(t={}){
  return '<fieldset class="song-row"><legend>Song</legend><label>Title<input name="song_title" maxlength="200" value="'+esc(t.title||"")+'" placeholder="Song title"></label><label>Singer / artist<input name="song_singer" maxlength="1000" value="'+esc(singer(t))+'" placeholder="Singer or artist name"></label><label>Song link<input name="song_link" type="url" maxlength="2000" value="'+esc(t.link||"")+'" placeholder="https://www.epidemicsound.com/music/tracks/..."></label><button type="button" class="remove-song">Remove song</button></fieldset>';
}
export const cmsFormScript = '(()=>{const list=document.getElementById("songs"),add=document.getElementById("add-song"),template=document.getElementById("song-template");if(!list||!add||!template)return;const sync=()=>{add.disabled=list.children.length>=25;};add.addEventListener("click",()=>{if(list.children.length>=25)return;list.append(template.content.cloneNode(true));list.lastElementChild.querySelector("input").focus();sync();});list.addEventListener("click",e=>{const b=e.target.closest(".remove-song");if(b){b.closest(".song-row").remove();sync();add.focus();}});sync();})();';
export class PluffyCMS extends DurableObject{
  constructor(ctx,env){super(ctx,env);this.sql=ctx.storage.sql;this.sql.exec("CREATE TABLE IF NOT EXISTS episode_overrides (ep INTEGER PRIMARY KEY, value TEXT NOT NULL, updated TEXT NOT NULL)");this.sql.exec("CREATE TABLE IF NOT EXISTS series_teasers (series TEXT PRIMARY KEY, video_id TEXT NOT NULL, updated TEXT NOT NULL)");this.sql.exec("CREATE TABLE IF NOT EXISTS series_settings (series TEXT PRIMARY KEY, episode_count INTEGER NOT NULL, status TEXT NOT NULL, updated TEXT NOT NULL)");this.sql.exec("CREATE TABLE IF NOT EXISTS series_episode_overrides (series TEXT NOT NULL, ep INTEGER NOT NULL, value TEXT NOT NULL, updated TEXT NOT NULL, PRIMARY KEY(series,ep))");}
  settings(){
    const settings=Object.fromEntries(Object.entries(SERIES).map(([key,v])=>[key,{count:v.count,status:v.status}]));
    for(const row of this.sql.exec("SELECT series,episode_count,status FROM series_settings").toArray())if(seriesKey(row.series)&&validCount(row.episode_count)&&validStatus(row.status))settings[row.series]={count:row.episode_count,status:row.status};
    return settings;
  }
  episodes(series){
    const rows=series==="ps"?this.sql.exec("SELECT ep,value FROM episode_overrides ORDER BY ep").toArray():this.sql.exec("SELECT ep,value FROM series_episode_overrides WHERE series=? ORDER BY ep",series).toArray();
    return Object.fromEntries(rows.map(r=>[r.ep,JSON.parse(r.value)]));
  }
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
    if(p==="/series"&&req.method==="GET")return Response.json(this.settings());
    if(p==="/series/save"&&req.method==="POST"){
      const b=await req.json();if(!seriesKey(b.series)||!validCount(b.count)||!validStatus(b.status))return Response.json({error:"Invalid series settings"},{status:400});
      this.sql.exec("INSERT INTO series_settings VALUES(?,?,?,?) ON CONFLICT(series) DO UPDATE SET episode_count=excluded.episode_count,status=excluded.status,updated=excluded.updated",b.series,b.count,b.status,new Date().toISOString());
      return Response.json({ok:true});
    }
    if(p==="/episodes"&&req.method==="GET"){
      const series=new URL(req.url).searchParams.get("series");if(!seriesKey(series))return Response.json({error:"Unknown series"},{status:400});
      return Response.json(this.episodes(series));
    }
    if(p==="/list"&&req.method==="GET"){
      // Keep creator-only production notes out of the public metadata API.
      return Response.json(Object.fromEntries(Object.entries(this.episodes("ps")).filter(([n])=>Number(n)<=40).map(([n,{status,series,...data}])=>[n,data])));
    }
    if((p==="/save"||p==="/reset")&&req.method==="POST"){
      const b=await req.json(),series=b.series||"ps";
      if(!seriesKey(series)||!episode(b.n)||b.n>this.settings()[series].count)return Response.json({error:"Invalid episode"},{status:400});
      if(p==="/reset"){
        if(series==="ps")this.sql.exec("DELETE FROM episode_overrides WHERE ep=?",b.n);
        else this.sql.exec("DELETE FROM series_episode_overrides WHERE series=? AND ep=?",series,b.n);
      }else{
        if(b.status&&!validStatus(b.status))return Response.json({error:"Invalid status"},{status:400});
        const value=JSON.stringify(b),updated=new Date().toISOString();
        if(series==="ps")this.sql.exec("INSERT INTO episode_overrides VALUES(?,?,?) ON CONFLICT(ep) DO UPDATE SET value=excluded.value,updated=excluded.updated",b.n,value,updated);
        else this.sql.exec("INSERT INTO series_episode_overrides VALUES(?,?,?,?) ON CONFLICT(series,ep) DO UPDATE SET value=excluded.value,updated=excluded.updated",series,b.n,value,updated);
      }
      return Response.json({ok:true});
    }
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
export function teaserPanel(ids,token,message="",selected=""){
  if(!ids)return '<section id="teasers" class="panel cms"><h2>Teaser manager</h2><p class="notice">Teaser storage unavailable. Refresh and try again.</p></section>';
  return '<section id="teasers" class="panel cms"><h2>Teaser manager</h2><p class="muted">Replace the YouTube teaser for each series. Paste a public or unlisted video link with embedding enabled, then save to publish it on pluffyminis.</p>'+(message?'<p role="status" class="notice">'+esc(message)+'</p>':'')+Object.entries(TEASER_DEFAULTS).filter(([key])=>!selected||selected===key).map(([key,series])=>{
    const id=ids[key]||"";
    return '<form class="song-row" method="post" action="/cms/teaser"><h3>'+esc(series.title)+'</h3><input type="hidden" name="csrf" value="'+esc(token)+'"><input type="hidden" name="series" value="'+esc(key)+'"><label for="teaser-'+esc(key)+'">YouTube teaser link</label><input id="teaser-'+esc(key)+'" name="teaser" type="text" maxlength="2000" placeholder="https://www.youtube.com/shorts/..." value="'+(id?'https://www.youtube.com/watch?v='+esc(id):'')+'"'+(key==="ps"?' required':'')+'><p class="muted">'+(id?'Published · '+esc(id):'No teaser published yet')+(key!=="ps"?' · Leave empty to remove the teaser.':'')+'</p><div class="actions"><button type="submit">Save &amp; publish teaser</button>'+(id?'<a href="https://tonysigan-rgb.github.io/tony-sigan-portfolio/teaser.html?series='+esc(key)+'" target="_blank" rel="noopener">Preview current teaser ↗</a>':'')+'</div></form>';
  }).join("")+'</section>';
}
export async function publicCMS(req,env){const headers={"Access-Control-Allow-Origin":ORIGIN,"Cache-Control":"no-store","Content-Type":"application/json; charset=utf-8","X-Content-Type-Options":"nosniff"};if(req.method!=="GET")return new Response(null,{status:405,headers});try{return new Response(JSON.stringify({episodes:await cmsList(env),teasers:await teaserList(env)}),{headers});}catch{return new Response("{}",{status:503,headers});}}
export async function seriesList(env){const r=await stub(env).fetch("https://cms.internal/series");if(!r.ok)throw Error("Series storage unavailable.");return r.json();}
export async function studioEpisodes(env,series){if(!seriesKey(series))throw Error("Unknown series.");const r=await stub(env).fetch("https://cms.internal/episodes?series="+encodeURIComponent(series));if(!r.ok)throw Error("Episode storage unavailable.");return r.json();}
export async function saveSeries(form,env){
  const series=form.get("series"),count=readCount(form.get("episode_count")),status=form.get("production_status");
  if(!seriesKey(series)||count===null||!validStatus(status))throw Error("Choose a valid episode count (0–999) and production status.");
  const r=await stub(env).fetch("https://cms.internal/series/save",{method:"POST",body:JSON.stringify({series,count,status})});if(!r.ok)throw Error("Series settings could not be saved.");
  return series;
}
export async function saveCMS(form,env){
  const series=form.get("series")||"ps",n=episode(form.get("episode"));if(!seriesKey(series)||!n)throw Error("Invalid episode.");
  const settings=await seriesList(env);if(n>settings[series].count)throw Error("This episode is outside the planned episode count. Update your series first.");
  const reset=form.get("action")==="reset";
  const b=reset?{n,series}:{...validate(form,((await studioEpisodes(env,series))[n]||defaultEpisode(series,n)).tracks),series};
  const r=await stub(env).fetch("https://cms.internal/"+(reset?"reset":"save"),{method:"POST",body:JSON.stringify(b)});if(!r.ok)throw Error("Storage write failed.");return {series,n};
}
const seriesURL=series=>"/?series="+encodeURIComponent(series);
const episodeURL=(series,n)=>seriesURL(series)+"&edit="+n+"#cms";
export function seriesCards(settings){
  if(!settings)return '<section id="series" class="panel"><h2>Series update</h2><p class="notice">Series settings unavailable. Refresh to try again.</p></section>';
  return '<section id="series"><h2>Series update</h2><div class="series-grid">'+Object.entries(SERIES).map(([key,series])=>{
    const d=settings[key]||series;
    return '<a class="series-card" href="'+seriesURL(key)+'"><img src="'+ORIGIN+'/tony-sigan-portfolio/'+esc(series.poster)+'" alt=""><div><h3>'+esc(series.title)+'</h3><p class="muted">'+d.count+' planned episode'+(d.count===1?'':'s')+'</p>'+statusBadge(d.status)+'</div><span class="series-arrow" aria-hidden="true">›</span></a>';
  }).join("")+'</div></section>';
}
export function seriesSettingsPanel(series,settings,token,message=""){
  if(!settings)return '<section id="series-settings" class="panel cms"><h2>Series settings</h2><p class="notice">Series settings unavailable. Refresh to try again.</p></section>';
  const d=settings[series]||SERIES[series];
  return '<section id="series-settings" class="panel cms"><div class="section-head"><h2>Series settings</h2>'+statusBadge(d.status)+'</div>'+(message?'<p role="status" class="notice">'+esc(message)+'</p>':'')+'<form method="post" action="/cms/series"><input type="hidden" name="csrf" value="'+esc(token)+'"><input type="hidden" name="series" value="'+esc(series)+'"><div class="settings-grid"><div><label for="episode-count">Planned number of episodes</label><input id="episode-count" name="episode_count" type="number" min="0" max="'+MAX_EPISODES+'" step="1" value="'+d.count+'" required></div><div><label for="series-status">Series status</label><select id="series-status" name="production_status">'+statusOptions(d.status)+'</select></div></div><p class="muted">The count controls the number of episodes in Studio. Reducing it hides items from this list without deleting saved details. Status is a creator note; it does not release or hide videos on the public platform.</p><button type="submit">Save series settings</button></form></section>';
}
function autoEpisodeStatus(series,n,d,videos){
  if(series!=="ps"||!videos)return "upcoming";
  const available=videos.has("P.S. I Think, I Like You/ps-ep"+String(n).padStart(2,"0")+".mp4");
  const release=d.release?Date.parse(d.release+"T08:00:00+08:00"):0;
  return available&&release<=Date.now()?"publish":"upcoming";
}
export function cmsPanel(series,settings,overrides,selected,token,message="",videos=null){
  if(!settings||!overrides)return '<section id="cms" class="panel cms"><h2>Episode manager</h2><p class="notice">Episode storage unavailable. Try refreshing.</p></section>';
  const count=settings[series].count;
  if(!count)return '<section id="cms" class="panel cms"><h2>Episode manager</h2><p>No episodes planned yet.</p><a href="#series-settings">Set the number of episodes in Series settings →</a></section>';
  const n=Math.min(episode(selected)||1,count),d=overrides[n]||defaultEpisode(series,n),custom=!!overrides[n];
  const automatic=autoEpisodeStatus(series,n,d,videos),chosen=validStatus(d.status)?d.status:automatic;
  const size=48,start=Math.floor((n-1)/size)*size+1,end=Math.min(start+size-1,count);
  const nav=Array.from({length:end-start+1},(_,i)=>{
    const num=start+i,ep=overrides[num]||defaultEpisode(series,num),state=validStatus(ep.status)?ep.status:autoEpisodeStatus(series,num,ep,videos);
    return '<a class="ep-pick st-'+state+(num===n?' selected':'')+'" href="'+episodeURL(series,num)+'" title="'+STATUSES[state]+'" aria-label="Episode '+num+' — '+STATUSES[state]+'"'+(num===n?' aria-current="page"':'')+'>'+num+'</a>';
  }).join("");
  const paging=(start>1?'<a href="'+episodeURL(series,start-1)+'">‹ Previous</a>':'')+(end<count?'<a href="'+episodeURL(series,end+1)+'">Next ›</a>':'');
  const available=series==="ps"&&videos?videos.has("P.S. I Think, I Like You/ps-ep"+String(n).padStart(2,"0")+".mp4"):null;
  const actual=series!=="ps"?"Public episode playback is not connected for this series yet.":n>40?"Episode "+n+" is saved as a Studio planning entry; the current public player supports episodes 1–40.":available===null?"Video availability unknown.":available?"Video uploaded. Release still follows its date.":"Video not uploaded.";
  const canPublish=series==="ps"&&n<=40;
  return '<section id="cms" class="panel cms"><div class="section-head"><h2>Episode manager</h2><span class="muted">'+count+' planned</span></div><div class="episode-picker-layout"><div><form method="get" action="/#cms" class="jump-form"><input type="hidden" name="series" value="'+esc(series)+'"><label for="jump-episode">Go to episode</label><div class="jump-row"><input type="number" id="jump-episode" name="edit" min="1" max="'+count+'" value="'+n+'" required><button type="submit">Go</button></div></form><div class="ep-picks">'+nav+'</div><div class="pager"><span>'+start+'–'+end+' of '+count+'</span>'+paging+'</div></div><aside class="status-legend" aria-label="Episode status legend"><h3>Status guide</h3>'+Object.keys(STATUSES).map(k=>statusBadge(k)).join("")+'<p class="muted">Select a number to edit its details and status.</p></aside></div><div class="section-head episode-edit-title"><h3>Episode '+n+'</h3>'+statusBadge(chosen)+'</div><p class="muted">'+esc(actual)+' '+(custom?'Saved details.':'Default details.')+'</p>'+(message?'<p role="status" class="notice">'+esc(message)+'</p>':'')+'<form method="post" action="/cms/save"><input type="hidden" name="csrf" value="'+esc(token)+'"><input type="hidden" name="series" value="'+esc(series)+'"><input type="hidden" name="episode" value="'+n+'"><label for="episode-status">Episode status</label><select id="episode-status" name="production_status">'+statusOptions(validStatus(d.status)?d.status:"",automatic)+'</select><label>Episode name (optional)</label><input name="name" maxlength="160" value="'+esc(d.name)+'"><label>Episode plot</label><textarea name="plot" rows="4" maxlength="2000">'+esc(d.plot)+'</textarea><label>Release date (08:00 MYT; empty = immediate, if uploaded)</label><input type="date" name="release" value="'+esc(d.release)+'"><p class="muted">'+(canPublish?'Saving title, plot, date and music updates public metadata.':'Episode details are saved privately in Studio.')+' Status is a planning note, not access control.</p><h3>Soundtrack credits</h3><p class="muted">Enter the title, singer and official Epidemic Sound song link.</p><input type="hidden" name="song_form" value="1"><div id="songs">'+(d.tracks.length?d.tracks.map(songRow).join(""):songRow())+'</div><template id="song-template">'+songRow()+'</template><p><button type="button" id="add-song">+ Add another song</button></p><script src="/cms-form.js" defer></script><div class="actions"><button name="action" value="save">'+(canPublish?'Save &amp; publish metadata':'Save episode')+'</button><button name="action" value="reset" formnovalidate>Restore defaults</button></div></form></section>';
}
