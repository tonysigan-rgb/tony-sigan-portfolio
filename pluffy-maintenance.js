// Viewer-side gate for already-open pages and static GitHub Pages / Android WebView.
(()=>{
 "use strict";
 const API="https://pluffy-studio.tonysigan.workers.dev/api/site-status",KEY="pluffy-maintenance-return";
 const root=document.documentElement,checking=document.createElement("style");
 checking.textContent="html[data-pluffy-status-checking] body{visibility:hidden!important}";
 root.setAttribute("data-pluffy-status-checking","");(document.head||root).appendChild(checking);
 let busy=false,gone=false;
 function maintenance(){
  if(gone)return;gone=true;
  // Stop buffered playback as soon as the offline state arrives.
  document.querySelectorAll("video,audio").forEach(media=>{try{media.pause();media.removeAttribute("src");media.querySelectorAll("source").forEach(x=>x.removeAttribute("src"));media.load();}catch{}});
  document.querySelectorAll("iframe").forEach(frame=>{frame.src="about:blank";});
  root.setAttribute("data-pluffy-status-checking","");
  try{sessionStorage.setItem(KEY,location.href);}catch{}
  location.replace(new URL("maintenance.html",location.href).href);
 }
 async function check(){
  if(busy||gone)return;busy=true;
  const controller=new AbortController(),timeout=setTimeout(()=>controller.abort(),6000);
  try{
   const response=await fetch(API,{cache:"no-store",credentials:"omit",signal:controller.signal});
   if(!response.ok||(await response.json()).live!==true){maintenance();return;}
   root.removeAttribute("data-pluffy-status-checking");
  }catch{maintenance();}
  finally{clearTimeout(timeout);busy=false;}
 }
 check();setInterval(check,15000);
 window.addEventListener("pageshow",check);
 document.addEventListener("visibilitychange",()=>{if(!document.hidden)check();});
})();
