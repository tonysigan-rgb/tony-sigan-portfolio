(()=>{
 "use strict";
 const A=window.PLUFFY_AUTH,$=id=>document.getElementById(id),q=new URLSearchParams(location.search);
 const ep=Number(q.get("ep")),valid=Number.isInteger(ep)&&ep>=4&&ep<=40;
 const status=t=>$("loginStatus").textContent=t;
 const destination=new URLSearchParams({ep:String(valid?ep:4),play:"1"});
 if(q.get("app")==="1")destination.set("app","1");
 const at=Number(q.get("at"));if(q.has("at")&&Number.isFinite(at)&&at>=0&&at<=36000)destination.set("at",String(at));
 if(valid)$("episodeCopy").textContent="Sign in to watch EP"+String(ep).padStart(2,"0")+" for free. No payment required.";
 function continueWatching(p){
   if(p?.persistent===false){status("Please enable browser site storage, then try again.");$("loginStart").hidden=false;$("loginStart").disabled=false;return;}
   location.replace(valid?"drama.html?"+destination:"app.html#/series/ps");
 }
 A.mount($("loginStart"),$("googleButton"),continueWatching,status);
 A.restore().then(p=>{if(p)continueWatching(p);else{status("");$("loginStart").disabled=false;}}).catch(()=>{status("Could not verify your saved session. Please try signing in.");$("loginStart").disabled=false;});
})();
