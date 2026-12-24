/* Caption delivery follows the current video access ticket. Existing P.S.
   static captions are a migration fallback only, not for changed source cuts. */
(function(){
 const API="https://pluffy-studio.tonysigan.workers.dev/api/subtitle";
 const langs=["en","ms","zh","ko","tl","th","vi","ja"];
 async function load(key,ep,lang,source,legacy){
  if(!langs.includes(lang))return "";
  const q=new URLSearchParams({series:key,ep:String(ep),lang});
  try{if(source){const u=new URL(source,location.href);if(u.origin==="https://pluffy-studio.tonysigan.workers.dev"&&["/api/free-video","/api/premium-video"].includes(u.pathname)&&u.searchParams.get("ticket"))q.set("ticket",u.searchParams.get("ticket"));}}catch{}
  try{
   const response=await fetch(API+"?"+q,{cache:"no-store",credentials:"omit",referrerPolicy:"no-referrer"});
   if(response.ok)return response.text();
   if(response.status!==404||key!=="ps"||!legacy)return "";
   const fallback=await fetch(legacy,{cache:"no-cache"});return fallback.ok?fallback.text():"";
  }catch{return "";}
 }
 window.PLUFFY_SUBTITLES={load};
})();