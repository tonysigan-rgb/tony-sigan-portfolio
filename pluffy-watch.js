(()=>{
"use strict";
const $=id=>document.getElementById(id),q=new URLSearchParams(location.search),key=q.get("series"),ep=Number(q.get("ep")),api="https://pluffy-studio.tonysigan.workers.dev/api/",A=window.PLUFFY_AUTH;
const valid=key==="i-dont-want-to-live-yet"||/^s-[a-f0-9]{32}$/.test(key||"");
const status=t=>$("status").textContent=t;
const seriesLink=valid?"app.html#/series/"+encodeURIComponent(key):"app.html#/";
$("back").href=$("other").href=seriesLink;
$("retry").onclick=()=>location.reload();
async function start(){
 if(!valid||!Number.isInteger(ep)||ep<1||ep>999){status("Unknown episode.");return;}
 $("episode").textContent="Episode "+ep;
 try{
  const r=await fetch(api+"paid-availability",{cache:"no-store"});if(!r.ok)throw Error("Availability unavailable.");
  const data=await r.json(),cfg=data.catalog?.[key],item=data.seriesEpisodes?.[key]?.[ep];
  if(!cfg||ep>cfg.count){status("This episode is not listed yet.");return;}
  $("title").textContent=cfg.title;document.title=cfg.title+" · EP"+ep+" · pluffyminis";
  const details=cfg.episodeInfo?.[ep];$("plot").textContent=details?.plot||"";
  if(details?.name)$("episode").textContent="Episode "+ep+" — "+details.name;
  if(cfg.premiumEpisodes.includes(ep)){location.replace("pluffy-unlock.html?series="+encodeURIComponent(key)+"&ep="+ep);return;}
  if(!item?.released){status("This episode has not been released yet.");return;}
  let url=api+"free-video?series="+encodeURIComponent(key)+"&ep="+ep;
  const signIn=()=>location.replace("pluffy-login.html?series="+encodeURIComponent(key)+"&ep="+ep);
  if(ep>=4){
   if(!A.hasSession()){signIn();return;}
   try{const response=await A.request("free-watch",{action:"watch",seriesKey:key});if(!response.urls?.[ep])throw Error("Playback not available.");url=response.urls[ep];}
   catch(e){if(e.status===401){signIn();return;}throw e;}
  }
  const video=$("video");video.src=url;video.hidden=false;status("");video.onerror=()=>{status("Video could not load. Refresh to retry.");$("retry").hidden=false;};
  if(q.get("play")==="1")await video.play().catch(()=>{});
 }catch(e){status("Unable to load episode. Please retry.");$("retry").hidden=false;}
}
start();
})();
