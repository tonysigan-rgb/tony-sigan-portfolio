/* Shared viewer navigation only; the Worker independently verifies release, session and payment. */
(()=>{
 "use strict";
 const seriesKey=k=>k==="ps"||k==="i-dont-want-to-live-yet"||typeof k==="string"&&/^s-[a-f0-9]{32}$/.test(k);
 const valid=(k,n)=>seriesKey(k)&&Number.isInteger(n)&&n>=1&&n<=(k==="ps"?40:999);
 const signedIn=()=>!!window.PLUFFY_AUTH?.hasSession();
 const requiresAccount=(n,paid=false,key="ps",cfg=window.PLUFFY?.catalog?.[key])=>!!paid||!!cfg?.premiumEpisodes?.includes(n)||(Array.isArray(cfg?.loginEpisodes)?cfg.loginEpisodes.includes(n):n>=4);
 const params=(key,n,opt={})=>{
  const q=new URLSearchParams({series:key,ep:String(n)});
  if(opt.app)q.set("app","1");
  if(opt.play)q.set("play","1");
  if(Number.isFinite(opt.at)&&opt.at>=0&&opt.at<=36000)q.set("at",String(opt.at));
  if(opt.paid)q.set("premium","1");
  return q.toString();
 };
 const loginURL=(key,n,opt)=>valid(key,n)?"pluffy-unlock.html?watch=1&login=1&"+params(key,n,opt):"app.html#/";
 const watchURL=(key,n,opt)=>valid(key,n)?"pluffy-unlock.html?watch=1&"+params(key,n,opt):"app.html#/";
 const episodeURL=(key,n,opt={})=>{
  if(!valid(key,n))return "app.html#/";
  const cfg=opt.config||window.PLUFFY?.catalog?.[key];
  const paid=!!opt.paid||!!cfg?.premiumEpisodes?.includes(n);
  opt={...opt,paid};
  if(requiresAccount(n,paid,key,cfg)&&!signedIn())return loginURL(key,n,opt);
  if(key!=="ps"||paid)return watchURL(key,n,opt);
  return "drama.html?"+params(key,n,opt);
 };
 window.PLUFFY_ACCESS={valid,signedIn,requiresAccount,loginURL,watchURL,episodeURL};
})();
