(()=>{
"use strict";
const $=id=>document.getElementById(id);
const q=new URLSearchParams(location.search),key=q.get("series")||"ps",ep=Number(q.get("ep"));
const A=window.PLUFFY_AUTH,ACCESS=window.PLUFFY_ACCESS,api="https://pluffy-studio.tonysigan.workers.dev/api/";
const valid=ACCESS.valid(key,ep),play=q.get("play")==="1",at=q.has("at")?Number(q.get("at")):undefined,app=q.get("app")==="1";
const video=$("video"),player=$("player"),ccMenu=$("ccMenu"),sheet=$("episodeSheet"),musicPanel=$("musicPanel");
const buffering=window.PLUFFY_BUFFERING.mount(player,[video],()=>video);
const seriesLink=valid?"app.html#/series/"+encodeURIComponent(key):"app.html#/";
$("back").href=$("playerBack").href=seriesLink;
$("badge").textContent="EP"+String(Number.isInteger(ep)?ep:1).padStart(2,"0");
const status=message=>{const el=$("status");el.textContent=message;el.hidden=!message;};
const clock=t=>{t=Number.isFinite(t)?Math.max(0,t):0;return Math.floor(t/60)+":"+String(Math.floor(t%60)).padStart(2,"0");};
const safeText=t=>String(t??"");
let cfg=null,availability=null,ready=false,auto=true,landscapeVideo=player.classList.contains("landscape"),controlsTimer=null;
let engagement;
const tvCast=window.PLUFFY_TV?.mount({player,button:$("tvBtn"),videos:[video],active:()=>video,available:v=>ready&&!!v.getAttribute("src")&&!v.error&&!player.classList.contains("upcoming"),onOpen:()=>{closePanels();controls(true);}});
let ccLang="off",cues=[],cueToken=0,lastCaption="",page=0;
try{auto=localStorage.getItem("pluffy-autonext-v1")!=="0";ccLang=localStorage.getItem("pluffy-cc")||"off";}catch{}
const LANGS=[["off","Off","CC"],["en","English","EN"],["ms","Bahasa Melayu","BM"],["zh","中文（简体）","中文"],["ko","한국어","KR"],["tl","Tagalog / Filipino","PH"],["th","ภาษาไทย / Thai","TH"],["vi","Tiếng Việt / Vietnamese","VI"],["ja","日本語 / Japanese","JPN"]];
if(!LANGS.some(x=>x[0]===ccLang))ccLang="off";
// Never crop footage: all video uses object-fit contain.
$("autoBtn").setAttribute("aria-pressed",String(auto));$("autoLabel").textContent=auto?"AUTO ON":"AUTO OFF";
function normalPortraitPhone(){return !landscapeVideo&&window.matchMedia("(max-width:820px) and (orientation:portrait)").matches&&!player.classList.contains("fullscreen")&&!player.classList.contains("immersive")&&document.fullscreenElement!==player;}
function controls(show=true){
 player.classList.remove("portrait-transport-hidden");
 player.classList.toggle("quiet",!show);
 $("tap").setAttribute("aria-label",show?"Hide player controls":"Show player controls");
 clearTimeout(controlsTimer);
 if(show&&!video.paused&&(sheet.hidden||sheet.classList.contains("desktop-playlist"))&&ccMenu.hidden&&musicPanel.hidden&&!engagement?.open())controlsTimer=setTimeout(()=>{if(normalPortraitPhone())player.classList.add("portrait-transport-hidden");else controls(false);},3500);
}
function setEpisodeSheetOpen(open){sheet.hidden=!open;$("episodesBtn").setAttribute("aria-expanded",String(open));}
function closePanels(){engagement?.hide();if(!sheet.classList.contains("desktop-playlist"))setEpisodeSheetOpen(false);musicPanel.hidden=ccMenu.hidden=true;$("musicBtn").setAttribute("aria-expanded","false");$("ccBtn").setAttribute("aria-expanded","false");}

// Keep one episode panel and move it into normal document flow only on a
// portrait phone with a landscape video, so it cannot cover the video.
const playlistEnabled=document.documentElement.dataset.pluffyEpisodeLayout==="mobile-list";
const playlistMedia=window.matchMedia("(max-width: 600px) and (orientation: portrait)");
const desktopPlaylistMedia=window.matchMedia("(min-width: 900px) and (hover: hover) and (pointer: fine)");
let desktopCinemaEntered=false;
let playlistTouched=false,playlistAutoOpened=player.dataset.initialPlaylist==="1",desktopListOpen=true,mobileListWasOpen=false;
function syncEpisodeSheet(){
 if(!playlistEnabled)return;
 const stage=player.closest(".stage");
 if(!stage)return;
 const full=player.classList.contains("immersive")||player.classList.contains("fullscreen")||document.fullscreenElement===player;
 const normal=landscapeVideo&&!full;
 const desktop=normal&&desktopPlaylistMedia.matches,below=normal&&playlistMedia.matches;
 const wasDesktop=sheet.classList.contains("desktop-playlist"),wasFull=sheet.classList.contains("fullscreen-playlist");
 if(full&&!wasFull)mobileListWasOpen=sheet.classList.contains("episode-playlist")&&!wasDesktop&&!sheet.hidden;
 const parent=(below||desktop)?stage:player;
 if(sheet.parentNode!==parent)parent.appendChild(sheet);
 sheet.classList.toggle("episode-playlist",below||desktop||full);
 sheet.classList.toggle("fullscreen-playlist",full);
 sheet.classList.toggle("desktop-playlist",desktop);
 sheet.setAttribute("role",desktop?"complementary":"dialog");
 if(full&&!wasFull)setEpisodeSheetOpen(false);
 else if(desktop&&!wasDesktop)setEpisodeSheetOpen(desktopListOpen);
 else if(wasFull&&!full)setEpisodeSheetOpen(below&&mobileListWasOpen);
 else if(wasDesktop&&!desktop)setEpisodeSheetOpen(false);
}

function maybeOpenLandscapePlaylist(){
 syncEpisodeSheet();
 if(playlistTouched||playlistAutoOpened||!landscapeVideo||!sheet.classList.contains("episode-playlist")||sheet.classList.contains("desktop-playlist")||sheet.classList.contains("fullscreen-playlist")||!ccMenu.hidden||!musicPanel.hidden)return;
 playlistAutoOpened=true;player.dataset.initialPlaylist="1";sheet.hidden=false;
 $("episodesBtn").setAttribute("aria-expanded","true");controls(true);
}
function togglePanel(node,button){
 if(node===sheet){syncEpisodeSheet();if(sheet.classList.contains("desktop-playlist")){desktopListOpen=sheet.hidden;setEpisodeSheetOpen(desktopListOpen);controls(true);return;}if(!desktopPlaylistMedia.matches)playlistTouched=true;}
 const open=node.hidden;closePanels();node.hidden=!open;button.setAttribute("aria-expanded",String(open));if(open&&node===sheet&&sheet.classList.contains("fullscreen-playlist")){const grid=$("episodesGrid"),active=grid.querySelector(".active");if(active)grid.scrollTop=Math.max(0,active.offsetTop-8);}controls(true);
}
$("episodesBtn").onclick=()=>togglePanel(sheet,$("episodesBtn"));
if($("portraitEpisodeChip"))$("portraitEpisodeChip").onclick=$("episodesBtn").onclick;
$("musicBtn").onclick=()=>togglePanel(musicPanel,$("musicBtn"));
$("ccBtn").onclick=()=>togglePanel(ccMenu,$("ccBtn"));
$("sheetClose").onclick=()=>{if(sheet.classList.contains("desktop-playlist")){desktopListOpen=false;setEpisodeSheetOpen(false);}else{if(!desktopPlaylistMedia.matches)playlistTouched=true;closePanels();}controls(true);};
$("musicClose").onclick=$("ccClose").onclick=()=>{closePanels();controls(true);};
// Background taps change only control visibility. Play/pause is explicit.
$("tap").onclick=(event)=>{
 if(episodeSwipe?.suppressClick())return;
 if(engagement?.doubleTap(event))return;
 const show=player.classList.contains("quiet");
 if(!show&&!(sheet.classList.contains("episode-playlist")&&!sheet.classList.contains("fullscreen-playlist")&&!sheet.hidden))closePanels();
 controls(show);
};
$("center").onclick=()=>{togglePlay();controls(true);};
function togglePlay(){if(!ready){if(!player.classList.contains("upcoming"))status("This episode is not ready to play.");controls(true);return;}if(video.paused)buffering.requestPlay(video).catch(()=>status("Playback was blocked. Tap play again."));else video.pause();}
$("back10").onclick=()=>{if(ready)video.currentTime=Math.max(0,video.currentTime-10);controls(true);};
$("forward10").onclick=()=>{if(ready)video.currentTime=Math.min(video.duration||Infinity,video.currentTime+10);controls(true);};
$("autoBtn").onclick=()=>{auto=!auto;$("autoBtn").setAttribute("aria-pressed",String(auto));$("autoLabel").textContent=auto?"AUTO ON":"AUTO OFF";try{localStorage.setItem("pluffy-autonext-v1",auto?"1":"0");}catch{}controls(true);};
function updateAspectRatio(){
 if(!video.videoWidth||!video.videoHeight)return;
 landscapeVideo=video.videoWidth>video.videoHeight;
 player.classList.toggle("landscape",landscapeVideo);
 player.classList.toggle("portrait",!landscapeVideo);
 player.closest(".stage")?.classList.toggle("landscape",landscapeVideo);
 try{localStorage.setItem("pluffy-aspect:"+key+":"+ep,landscapeVideo?"landscape":"portrait");}catch{}
 if(!landscapeVideo&&player.dataset.initialPlaylist==="1"){delete player.dataset.initialPlaylist;closePanels();}
 maybeOpenLandscapePlaylist();
}

// Apple's optional system video fullscreen is separate from our custom
// fullscreen, and only offered on Apple mobile devices supporting the API.
const nativeFsButton=$("nativeFsBtn");
const isAppleMobile=/iPhone|iPad|iPod/.test(navigator.userAgent)||(navigator.platform==="MacIntel"&&navigator.maxTouchPoints>1);
function nativeFsMethod(){return typeof video.webkitEnterFullscreen==="function"?video.webkitEnterFullscreen:typeof video.webkitEnterFullScreen==="function"?video.webkitEnterFullScreen:null;}
function canEnterNativeFs(){return isAppleMobile&&ready&&video.readyState>=1&&!!nativeFsMethod()&&video.webkitSupportsFullscreen!==false;}
function syncNativeFsButton(){if(nativeFsButton)nativeFsButton.hidden=!canEnterNativeFs();}
if(nativeFsButton){
 nativeFsButton.onclick=()=>{
  if(!canEnterNativeFs()){status("iPhone fullscreen is unavailable for this video. Use the regular fullscreen button.");return;}
  try{
   const result=nativeFsMethod().call(video);
   if(result?.catch)result.catch(()=>status("iPhone fullscreen could not open. Use the regular fullscreen button."));
  }catch{status("iPhone fullscreen could not open. Use the regular fullscreen button.");}
 };
 ["loadedmetadata","canplay","playing","emptied","error","webkitendfullscreen"].forEach(event=>video.addEventListener(event,syncNativeFsButton));
 video.addEventListener("webkitbeginfullscreen",()=>{closePanels();});
 syncNativeFsButton();
}
function setFullscreenButton(on){
 $("fsBtn").setAttribute("aria-label",on?"Exit full screen":"Full screen");
 $("fsBtn").querySelector("path")?.setAttribute("d",on?"M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5":"M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5");
}

// The custom landscape fullscreen follows the actual drawable iPhone viewport,
 // not the larger layout viewport behind Safari's bars or the Dynamic Island.
 // Fit the natural video rectangle in the middle, with symmetric side margins.
 function landscapeFit(viewWidth,viewHeight,videoWidth=16,videoHeight=9){
  const rotated=viewHeight>viewWidth;
  const width=rotated?viewHeight:viewWidth,height=rotated?viewWidth:viewHeight;
  const scale=Math.min(width/videoWidth,height/videoHeight);
  return {rotated,width,height,videoWidth:videoWidth*scale,videoHeight:videoHeight*scale};
 }
 let immersiveLayoutFrame=0;
 const immersiveVars=["--visible-view-width","--visible-view-height","--visible-view-left","--visible-view-top","--centered-video-width","--centered-video-height"];
 function clearLandscapeFit(){delete player.dataset.visibleRotation;for(const name of immersiveVars)player.style.removeProperty(name);}
 function fitImmersiveLandscape(){
  if(!player.classList.contains("immersive")||!landscapeVideo||player.classList.contains("desktop-cinema")){clearLandscapeFit();return;}
  const vv=window.visualViewport,w=vv?.width||window.innerWidth,h=vv?.height||window.innerHeight;
  if(!(w>0&&h>0))return;
  const vw=video.videoWidth>0&&video.videoHeight>0?video.videoWidth:16;
  const vh=video.videoWidth>0&&video.videoHeight>0?video.videoHeight:9;
  const fit=landscapeFit(w,h,vw,vh);
  [w,h,vv?.offsetLeft||0,vv?.offsetTop||0,fit.videoWidth,fit.videoHeight].forEach((n,i)=>player.style.setProperty(immersiveVars[i],n+"px"));
  player.dataset.visibleRotation=fit.rotated?"portrait":"landscape";
 }
 function scheduleImmersiveLayout(){
  if(immersiveLayoutFrame)return;
  immersiveLayoutFrame=requestAnimationFrame(()=>{immersiveLayoutFrame=0;fitImmersiveLandscape();});
 }
 window.addEventListener("resize",scheduleImmersiveLayout);
 window.visualViewport?.addEventListener("resize",scheduleImmersiveLayout);
 window.visualViewport?.addEventListener("scroll",scheduleImmersiveLayout);
 window.addEventListener("orientationchange",()=>{scheduleImmersiveLayout();setTimeout(scheduleImmersiveLayout,300);});
 video.addEventListener("loadedmetadata",scheduleImmersiveLayout);
 video.addEventListener("resize",scheduleImmersiveLayout);
 function enterImmersive(){
 player.classList.add("immersive","fullscreen");
 document.body.classList.add("pluffy-immersive-open");
 fitImmersiveLandscape();scheduleImmersiveLayout();
 syncEpisodeSheet();
 setFullscreenButton(true);
 controls(true);
}
function exitImmersive(){
 player.classList.remove("immersive","fullscreen","desktop-cinema");
 document.body.classList.remove("pluffy-immersive-open");
 clearLandscapeFit();
 syncEpisodeSheet();
 setFullscreenButton(false);
 controls(true);
}
// Landscape episodes enter an edge-to-edge browser viewport once actual PC
// playback starts. The existing fullscreen icon or Escape exits this mode;
// a later click on the fullscreen icon can still use native browser fullscreen.
function maybeEnterDesktopCinema(){
 if(desktopCinemaEntered||!ready||!landscapeVideo||!desktopPlaylistMedia.matches||
    video.paused||!video.videoWidth||!video.videoHeight)return;
 desktopCinemaEntered=true;
 if(document.fullscreenElement||player.classList.contains("immersive"))return;
 player.classList.add("desktop-cinema");
 enterImmersive();
}
video.addEventListener("playing",maybeEnterDesktopCinema);
desktopPlaylistMedia.addEventListener?.("change",()=>{
 if(!desktopPlaylistMedia.matches&&player.classList.contains("desktop-cinema"))exitImmersive();
});
player.addEventListener("mousemove",()=>{
 if(player.classList.contains("desktop-cinema"))controls(true);
});
function mobileFullscreen(){return window.matchMedia?.("(pointer: coarse)")?.matches||!player.requestFullscreen;}
$("fsBtn").onclick=async()=>{
 if(player.classList.contains("immersive")){exitImmersive();return;}
 if(document.fullscreenElement){try{await document.exitFullscreen();}catch{exitImmersive();}return;}
 // iOS and in-app browsers can reject element fullscreen. Keep the player UI and
 // rotate landscape media with CSS when the physical device stays portrait.
 if(mobileFullscreen()){enterImmersive();return;}
 try{await player.requestFullscreen();controls(true);}
 catch{enterImmersive();}
};
document.addEventListener("fullscreenchange",()=>{
 const active=document.fullscreenElement===player;
 player.classList.toggle("fullscreen",active||player.classList.contains("immersive"));
 syncEpisodeSheet();
 setFullscreenButton(active||player.classList.contains("immersive"));
 controls(true);
});
document.addEventListener("keydown",e=>{if(e.key==="Escape"){closePanels();if(player.classList.contains("immersive"))exitImmersive();}else if(e.target===document.body&&ready&&e.key===" "){e.preventDefault();togglePlay();}});
$("retry").onclick=()=>location.reload();
function sourceURL(url){const u=new URL(url);if(u.origin!=="https://pluffy-studio.tonysigan.workers.dev"||!["/api/free-video","/api/premium-video"].includes(u.pathname))throw Error("Unexpected playback link.");if(location.hostname==="tonysigan-rgb.github.io")u.searchParams.set("site","backup");else if(location.hostname==="pluffyminis.tonysiganlapok.com"||location.hostname.endsWith(".pluffyminis.pages.dev")||location.hostname==="pluffyminis.pages.dev")u.searchParams.set("site","primary");return u.href;}
function signIn(paid){video.pause();video.removeAttribute("src");ready=false;$("login").hidden=false;status("Sign in to continue this episode.");if(!$("loginStart").dataset.mounted){$("loginStart").dataset.mounted="1";A.mount($("loginStart"),$("googleButton"),person=>{if(person?.persistent===false){status("Enable browser storage and try again.");$("loginStart").disabled=false;$("loginStart").hidden=false;return;}location.replace(ACCESS.watchURL(key,ep,{paid,play:true,at,app}));},status);}}
function checkout(){location.replace("pluffy-unlock.html?series="+encodeURIComponent(key)+"&ep="+ep);}
const episodeHref=n=>ACCESS.episodeURL(key,n,{config:cfg,app,play:true,paid:!!cfg?.premiumEpisodes?.includes(n)});
const currentItem=n=>key==="ps"?availability?.episodes?.[n]:availability?.seriesEpisodes?.[key]?.[n];
let swipeHintTimer;
function showEpisodeSwipeHint(message){const el=$("episodeSwipeHint");if(!el)return;clearTimeout(swipeHintTimer);el.textContent=message;el.hidden=false;swipeHintTimer=setTimeout(()=>{el.hidden=true;},1500);}
const episodeSwipe=window.PLUFFY_EPISODE_SWIPE?.bind($("tap"),{
 enabled:()=>!!cfg&&(!landscapeVideo)&&(normalPortraitPhone()||player.classList.contains("fullscreen")||player.classList.contains("immersive")||document.fullscreenElement===player)&&sheet.hidden&&ccMenu.hidden&&musicPanel.hidden&&!engagement?.open(),
 onSwipe:dir=>{
  const next=window.PLUFFY_EPISODE_SWIPE.findReleased(ep,dir,cfg.count,n=>currentItem(n)?.released===true);
  if(next>0){saveProgress();location.assign(episodeHref(next));}
  else showEpisodeSwipeHint(dir>0?"No more released episodes yet.":"You’re on the first released episode.");
 }
});
function buildEpisodes(){
 if(!cfg)return;
 const size=40,count=cfg.count,begin=page*size+1,end=Math.min(count,begin+size-1);
 $("sheetHeading").textContent=cfg.title+" · "+count+" EPISODES";
 const grid=$("episodesGrid");grid.replaceChildren();
 for(let n=begin;n<=end;n++){
  const a=document.createElement("a"),item=currentItem(n),paid=!!cfg.premiumEpisodes?.includes(n),login=!!cfg.loginEpisodes?.includes(n);
  a.href=episodeHref(n);a.className=(n===ep?"active ":"")+(paid?"premium ":"")+(item?.released?"":"unreleased");
  const name=document.createElement("strong"),tag=document.createElement("small"),num=String(n).padStart(2,"0");
  name.textContent=num;tag.textContent=!item?.released?"SOON":paid?"PAID":login?"LOGIN":"PLAY";
  a.append(name,tag);
  if(playlistEnabled){
   name.className="episode-grid-number";tag.className="episode-grid-tag";
   const thumb=document.createElement("span"),copy=document.createElement("span"),title=document.createElement("strong"),sub=document.createElement("small");
   thumb.className="episode-list-thumb";thumb.textContent="EP"+num;thumb.setAttribute("aria-hidden","true");
   if(item?.released){
    const img=document.createElement("img");img.alt="";img.loading="lazy";img.decoding="async";
    img.src=api+"thumbnail?series="+encodeURIComponent(key)+"&ep="+encodeURIComponent(n);img.onerror=()=>img.remove();thumb.append(img);
   }
   copy.className="episode-list-info";const info=cfg.episodeInfo?.[n];
   const label=String(info?.name||"").replace(/^Episode\s*0*\d+\s*(?:[-–—:·]\s*)?/i,"").trim();
   title.textContent="Episode "+num+(label?" · "+label:"");
   const labels=[];if(n===ep)labels.push("Current episode");if(!item?.released)labels.push("Coming soon");else if(paid)labels.push("Paid");else if(login)labels.push("Sign in to watch");else labels.push("Free to watch");
   sub.textContent=labels.join(" · ");copy.append(title,sub);a.append(thumb,copy);
   a.setAttribute("aria-label",title.textContent+" — "+sub.textContent);
   if(n===ep)a.setAttribute("aria-current","true");
  }
  grid.append(a);
 }
 $("pageNum").textContent=(page+1)+" / "+Math.ceil(count/size);
 $("prevPage").disabled=page===0;$("nextPage").disabled=end>=count;
 if(playlistEnabled)grid.nextElementSibling?.toggleAttribute("hidden",count<=size);
 syncEpisodeSheet();
}
$("prevPage").onclick=()=>{if(page>0)page--;buildEpisodes();};
$("nextPage").onclick=()=>{if(cfg&&page<Math.ceil(cfg.count/40)-1)page++;buildEpisodes();};
$("nextBtn").onclick=()=>{if(cfg&&ep<cfg.count)location.assign(episodeHref(ep+1));else status("You're on the latest episode.");};
$("shareBtn").onclick=async()=>{const link=new URL("pluffy-watch.html",location.href);link.search="";link.searchParams.set("series",key);link.searchParams.set("ep",ep);try{if(navigator.share)await navigator.share({title:cfg?.title||"pluffyminis",url:link.href});else if(navigator.clipboard) {await navigator.clipboard.writeText(link.href);status("Episode link copied.");}else prompt("Copy the episode link",link.href);}catch{}};
function music(){const list=$("musicList");list.replaceChildren();const tracks=cfg?.episodeInfo?.[ep]?.tracks||(key==="ps"?window.PLUFFY?.soundtrack?.[ep]:null)||[];if(!Array.isArray(tracks)||!tracks.length){const p=document.createElement("p");p.textContent="Soundtrack credits have not been added for this episode.";list.append(p);return;}for(const track of tracks){const item=document.createElement("div"),name=document.createElement("strong"),artist=document.createElement("small");name.textContent=safeText(track.title);artist.textContent=Array.isArray(track.by)?track.by.map(x=>x[0]).join(", "):safeText(track.artist);item.append(name,artist);for(const {provider,url} of window.PLUFFY?.musicLinks?.(track)||[]){const a=document.createElement("a");a.href=url;a.textContent=provider+" ↗";a.target="_blank";a.rel="noopener noreferrer";item.append(a);}list.append(item);}}

const ccList=$("ccLanguages");LANGS.forEach(([l,name])=>{const b=document.createElement("button");b.type="button";b.dataset.lang=l;b.textContent=name;b.onclick=()=>{ccLang=l;try{localStorage.setItem("pluffy-cc",l);}catch{}updateLanguage();loadCues();};ccList.append(b);});
function updateLanguage(){$("ccLabel").textContent=LANGS.find(x=>x[0]===ccLang)?.[2]||"CC";$("ccBtn").setAttribute("aria-pressed",String(ccLang!=="off"));ccList.querySelectorAll("button").forEach(b=>b.setAttribute("aria-pressed",String(b.dataset.lang===ccLang)));}
const fmt=t=>{const p=t.trim().split(":").map(Number);return p.length===3?p[0]*3600+p[1]*60+p[2]:p[0]*60+p[1];};
function parseVtt(t){return t.replace(/\r/g,"").split(/\n\n+/).map(block=>{const lines=block.split("\n"),i=lines.findIndex(x=>x.includes("-->"));if(i<0)return null;const parts=lines[i].split("-->");return {s:fmt(parts[0]),e:fmt(parts[1].trim().split(/\s+/)[0]),t:lines.slice(i+1).join(" ").replace(/<[^>]*>/g,"").trim()};}).filter(x=>x&&x.t&&Number.isFinite(x.s)&&Number.isFinite(x.e)&&x.e>x.s);}
async function loadCues(){const token=++cueToken;cues=[];lastCaption="";$("subs").replaceChildren();$("ccStatus").textContent="";if(ccLang==="off")return;const n=String(ep).padStart(2,"0"),file=key==="ps"?"ps-ep"+n:key+"-ep"+n;try{const payload=await window.PLUFFY_SUBTITLES.load(key,ep,ccLang,video.src,key==="ps"?"subs/"+file+"."+ccLang+".vtt":"");if(!payload)throw Error("missing");const parsed=parseVtt(payload);if(token!==cueToken)return;cues=parsed;$("ccStatus").textContent=parsed.length?"Subtitles ready.":"No subtitles available for this episode.";}catch{if(token!==cueToken)return;$("ccStatus").textContent="This language has no subtitles for this episode yet.";}}
let pageCache=new WeakMap(),captionWidth=0;
function captionPages(c){
 const width=Math.max(80,$("subs").clientWidth-18);
 if(width!==captionWidth){captionWidth=width;pageCache=new WeakMap();}
 if(pageCache.has(c))return pageCache.get(c);
 const text=c.t,canvas=document.createElement("canvas"),ctx=canvas.getContext("2d");
 if(!ctx){pageCache.set(c,[text]);return [text];}
 ctx.font="600 15px system-ui";
 const fits=s=>ctx.measureText(s).width<=width;
 if(fits(text)){pageCache.set(c,[text]);return [text];}
 let segments;
 try{segments=[...new Intl.Segmenter(ccLang==="tl"?"fil":ccLang,{granularity:"word"}).segment(text)].map(x=>x.segment);}
 catch{segments=text.includes(" ")?text.split(/(\s+)/):[...text];}
 const pages=[];let current="";
 for(const segment of segments){
  if(fits(current+segment)){current+=segment;continue;}
  if(current.trim()){pages.push(current.trim());current="";}
  if(fits(segment)){current=segment;continue;}
  for(const ch of segment){if(!fits(current+ch)&&current){pages.push(current.trim());current="";}current+=ch;}
 }
 if(current.trim())pages.push(current.trim());
 const result=pages.length?pages:[text];pageCache.set(c,result);return result;
}
window.addEventListener("resize",()=>{pageCache=new WeakMap();lastCaption="";maybeOpenLandscapePlaylist();});
function caption(){
 if(!cues.length||!ready){if(lastCaption){$("subs").replaceChildren();lastCaption="";}return;}
 const t=video.currentTime,c=cues.find(x=>t>=x.s&&t<x.e),pages=c?captionPages(c):[];
 const index=c?Math.min(pages.length-1,Math.floor((t-c.s)/(c.e-c.s)*pages.length)):0;
 const out=c?pages[index]||"":"";
 if(out===lastCaption)return;lastCaption=out;$("subs").replaceChildren();
 if(out){const span=document.createElement("span");span.textContent=out;$("subs").append(span);}
}
function saveProgress(){if(!ready||!Number.isFinite(video.duration)||video.duration<=0)return;if(key==="ps"){window.PLUFFY?.saveProgress?.(ep,video.currentTime,video.duration);}else{try{const k="pluffy-series-progress-v1",data=JSON.parse(localStorage.getItem(k)||"{}");data[key]={ep,t:Math.floor(video.currentTime),dur:Math.floor(video.duration),at:Date.now()};localStorage.setItem(k,JSON.stringify(data));}catch{}}}
function timeUpdate(){const t=video.currentTime,d=video.duration||0;$("elapsed").textContent=clock(t);$("duration").textContent=clock(d);$("seek").value=d>0?String(Math.floor(t/d*1000)):"0";updateSeekTint();caption();}
function updateSeekTint(){$("seek").style.setProperty("--fs-progress",Math.max(0,Math.min(100,Number($("seek").value)/10))+"%");}
$("seek").oninput=()=>{if(ready&&Number.isFinite(video.duration))video.currentTime=video.duration*Number($("seek").value)/1000;updateSeekTint();controls(true);};
video.addEventListener("timeupdate",timeUpdate);
video.addEventListener("loadedmetadata",()=>{updateAspectRatio();timeUpdate();});
video.addEventListener("play",()=>{status("");player.classList.remove("paused");$("playIcon").innerHTML='<rect x="6" y="4" width="4" height="16" rx="1"/><rect x="14" y="4" width="4" height="16" rx="1"/>';controls(true);});
video.addEventListener("pause",()=>{player.classList.add("paused");$("playIcon").innerHTML='<path d="M7 4.5v15l12-7.5z"/>';controls(true);saveProgress();});
video.addEventListener("ended",()=>{saveProgress();controls(true);if(auto&&cfg&&ep<cfg.count){const next=ep+1,item=currentItem(next),paid=!!cfg.premiumEpisodes?.includes(next),login=!!cfg.loginEpisodes?.includes(next);if(item?.released&&!paid&&(!login||ACCESS.signedIn()))location.assign(episodeHref(next));else status("Episode finished. Choose the next episode from Episodes.");}});
video.addEventListener("error",()=>{if(player.classList.contains("upcoming"))return;if(player.classList.contains("desktop-cinema"))exitImmersive();status("Video playback failed. The uploaded MP4 may be unavailable or unsupported. Retry without leaving this player.");$("retry").hidden=false;});
setInterval(()=>{if(!video.paused)saveProgress();},5000);

// Preserve the existing episode thumbnail while the first video frame loads.
const artwork=$("loadingArtwork");
let artworkDismissed=false;
function showLoadingArtwork(){
 if(!artwork||artworkDismissed)return;
 const url=api+"thumbnail?series="+encodeURIComponent(key)+"&ep="+encodeURIComponent(ep);
 artwork.onload=()=>{if(!artworkDismissed)artwork.hidden=false;};
 artwork.onerror=()=>{artwork.hidden=true;video.removeAttribute("poster");};
 video.poster=url;artwork.src=url;
}
function dismissLoadingArtwork(){artworkDismissed=true;if(artwork)artwork.hidden=true;video.removeAttribute("poster");}
video.addEventListener("playing",dismissLoadingArtwork);
video.addEventListener("seeked",()=>{if(video.readyState>=2&&video.currentTime>0)dismissLoadingArtwork();});
video.addEventListener("timeupdate",()=>{if(!artworkDismissed&&!video.paused&&video.readyState>=2&&video.currentTime>0)dismissLoadingArtwork();});

function setVideo(url){video.src=sourceURL(url);ready=true;tvCast?.sync();engagement?.refresh();status("");video.load();loadCues();if(Number.isFinite(at)&&at>=0)video.addEventListener("loadedmetadata",()=>{if(at<video.duration)video.currentTime=at;},{once:true});if(play)buffering.requestPlay(video).catch(()=>{status("Tap the Play button to begin watching.");controls(true);});}
async function start(){if(!valid){status("Unknown episode.");return;}$("episode").textContent="EPISODE "+String(ep).padStart(2,"0");try{
 const response=await fetch(api+"paid-availability",{cache:"no-store",credentials:"omit"});if(!response.ok)throw Error("Availability unavailable.");
 const data=await response.json();availability=data;cfg=data.catalog?.[key];if(!cfg){status("Series catalogue is temporarily unavailable. Retry without leaving this player.");$("retry").hidden=false;return;}if(ep>cfg.count){status("Episode "+ep+" is not enabled yet. Check the planned episode count in Pluffy Studio.");$("retry").hidden=false;return;}
 $("desktopWatchTitle").textContent=$("title").textContent=$("seriesName").textContent=cfg.title;window.PLUFFY_PLAYER_LOGO?.apply($("playerTitleLogo"),cfg.playerLogo,key);document.title=cfg.title+" · EP"+ep+" · pluffyminis";
 const details=cfg.episodeInfo?.[ep],episodeLabel=String(details?.name||"").replace(/^Episode\s*0*\d+\s*(?:[-–—:·]\s*)?/i,"").trim();
 $("desktopWatchEpisode").textContent=$("episode").textContent="EPISODE "+String(ep).padStart(2,"0")+(episodeLabel?" · "+episodeLabel:"");
 $("plot").textContent=details?.plot||"";
 page=Math.floor((ep-1)/40);buildEpisodes();const ostList=$("episodeOstList");if(ostList?.dataset)ostList.dataset.cover=cfg.soundtrackCover||cfg.poster||"drama-icon.png";music();updateLanguage();
 const item=currentItem(ep),paid=Array.isArray(cfg.premiumEpisodes)?cfg.premiumEpisodes.includes(ep):ep>cfg.free;
 if(!item?.released){player.classList.add("upcoming");status("Coming soon");$("retry").hidden=true;$("login").hidden=true;return;}
 showLoadingArtwork();
 if(ACCESS.requiresAccount(ep,paid,key,cfg)&&!ACCESS.signedIn()){signIn(paid);return;}
 if(!paid&&key==="ps"&&q.get("layout")!=="landscape"){location.replace(ACCESS.episodeURL(key,ep,{config:cfg,app,play,at}));return;}
 if(paid){
  if(data.paymentMode!=="live"){checkout();return;}
  try{const result=await A.request("live-payments",{action:"status"}),owned=result.purchases?.[key];if(!owned?.series&&!owned?.episodes?.includes(ep)){checkout();return;}const ticket=await A.request("live-payments",{action:"watch",seriesKey:key,ep});setVideo(ticket.url);return;}
  catch(err){if(err.status===401){signIn(true);return;}throw err;}
 }
 let url=key==="ps"?api+"free-video?ep="+ep:api+"free-video?series="+encodeURIComponent(key)+"&ep="+ep;
 if(ACCESS.requiresAccount(ep,false,key,cfg)){try{const d=key==="ps"?await A.request("free-watch",{action:"watch"}):await A.request("free-watch",{action:"watch",seriesKey:key});if(!d.urls?.[ep])throw Error("Playback unavailable.");url=d.urls[ep];}catch(err){if(err.status===401){signIn(false);return;}throw err;}}
 setVideo(url);
}catch(err){status("Unable to load this episode. Retry or return to the series.");$("retry").hidden=false;}}
window.addEventListener("storage",e=>{if(e.key===A.key||e.key===null){video.pause();video.removeAttribute("src");location.reload();}});
window.addEventListener("pageshow",e=>{if(e.persisted){video.pause();video.removeAttribute("src");location.reload();}});
document.addEventListener("visibilitychange",()=>{if(document.hidden&&ready)saveProgress();});
engagement=window.PLUFFY_ENGAGEMENT?.mount({player,series:key,episode:()=>ep,available:()=>ready,portrait:()=>!landscapeVideo,closeOthers:closePanels,showControls:()=>controls(true)});
updateLanguage();controls(true);start();
})();


