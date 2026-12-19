(()=>{
"use strict";
const $=id=>document.getElementById(id),q=new URLSearchParams(location.search),key=q.get("series")||"ps",ep=Number(q.get("ep")),api="https://pluffy-studio.tonysigan.workers.dev/api/",A=window.PLUFFY_AUTH,ACCESS=window.PLUFFY_ACCESS;
const valid=ACCESS.valid(key,ep),play=q.get("play")==="1",at=q.has("at")?Number(q.get("at")):undefined,app=q.get("app")==="1";
const status=t=>$("status").textContent=t;
const seriesLink=valid?"app.html#/series/"+encodeURIComponent(key):"app.html#/";
$("back").href=$("other").href=seriesLink;
$("retry").onclick=()=>location.reload();
const signIn=paid=>{
 $("video").hidden=true;
 $("login").hidden=false;
 $("title").textContent="Sign in or register";
 $("episode").textContent="Continue to episode "+ep;
 status("Free episodes remain free. Premium episodes require a purchase.");
 $("guest").href=ACCESS.episodeURL(key,1,{app:true,play:true});
 if(!$("loginStart").dataset.mounted){
  $("loginStart").dataset.mounted="1";
  A.mount($("loginStart"),$("googleButton"),person=>{
   if(person?.persistent===false){status("Enable browser site storage, then try again.");$("loginStart").hidden=false;$("loginStart").disabled=false;return;}
   location.replace(ACCESS.watchURL(key,ep,{paid,play:true,at,app}));
  },status);
 }
};
const checkout=()=>location.replace("pluffy-unlock.html?series="+encodeURIComponent(key)+"&ep="+ep);
function setVideo(url){
 const u=new URL(url);if(u.origin!=="https://pluffy-studio.tonysigan.workers.dev"||!["/api/free-video","/api/premium-video"].includes(u.pathname))throw Error("Unexpected playback link.");
 const video=$("video");video.src=u.href;video.hidden=false;status("");
 video.onerror=()=>{status("Video could not load. Refresh to retry.");$("retry").hidden=false;};
 if(Number.isFinite(at)&&at>=0)video.addEventListener("loadedmetadata",()=>{if(at<video.duration)video.currentTime=at;},{once:true});
 if(play)video.play().catch(()=>{});
}
async function start(){
 if(!valid){status("Unknown episode.");return;}
 $("episode").textContent="Episode "+ep;
 // A visitor who opens an EP04+ link directly always encounters the account page.
 if(ACCESS.requiresAccount(ep,q.get("premium")==="1")&&!ACCESS.signedIn()){signIn(q.get("premium")==="1");return;}
 try{
  const r=await fetch(api+"paid-availability",{cache:"no-store"});if(!r.ok)throw Error("Availability unavailable.");
  const data=await r.json(),cfg=data.catalog?.[key],item=key==="ps"?data.episodes?.[ep]:data.seriesEpisodes?.[key]?.[ep];
  if(!cfg||ep>cfg.count){status("This episode is not listed yet.");return;}
  $("title").textContent=cfg.title;document.title=cfg.title+" · EP"+ep+" · pluffyminis";
  const details=cfg.episodeInfo?.[ep];$("plot").textContent=details?.plot||"";
  if(details?.name)$("episode").textContent="Episode "+ep+" — "+details.name;
  const paid=Array.isArray(cfg.premiumEpisodes)?cfg.premiumEpisodes.includes(ep):ep>cfg.free;
  if(ACCESS.requiresAccount(ep,paid)&&!ACCESS.signedIn()){signIn(paid);return;}
  if(!paid&&key==="ps"){location.replace(ACCESS.episodeURL(key,ep,{app,play,at}));return;}
  // Never show checkout for an unreleased episode or bypass real entitlement.
  if(!item?.released){status("This episode has not been released yet.");return;}
  if(paid){
   if(data.paymentMode!=="live"){checkout();return;}
   try{
    const result=await A.request("live-payments",{action:"status"}),owned=result.purchases?.[key];
    if(!owned?.series&&!owned?.episodes?.includes(ep)){checkout();return;}
    const ticket=await A.request("live-payments",{action:"watch",seriesKey:key,ep});
    setVideo(ticket.url);return;
   }catch(e){if(e.status===401){signIn(true);return;}throw e;}
  }
  let url=api+"free-video?series="+encodeURIComponent(key)+"&ep="+ep;
  if(ep>=4){
   try{const response=await A.request("free-watch",{action:"watch",seriesKey:key});if(!response.urls?.[ep])throw Error("Playback not available.");url=response.urls[ep];}
   catch(e){if(e.status===401){signIn(false);return;}throw e;}
  }
  setVideo(url);
 }catch(e){status("Unable to load episode. Please retry.");$("retry").hidden=false;}
}
// Stop authorized playback on sign-out or account change, and re-check on browser return.
window.addEventListener("storage",e=>{if(e.key===A.key||e.key===null){$("video").pause();$("video").removeAttribute("src");location.reload();}});
window.addEventListener("pageshow",e=>{if(e.persisted){$("video").pause();$("video").removeAttribute("src");location.reload();}});
start();
})();
