(()=>{
 "use strict";
 const A=window.PLUFFY_AUTH,$=id=>document.getElementById(id),q=new URLSearchParams(location.search);
 const key=q.get("series")||"ps",allowed=key==="ps"||key==="i-dont-want-to-live-yet"||/^s-[a-f0-9]{32}$/.test(key),ep=Number(q.get("ep")),valid=allowed&&Number.isInteger(ep)&&ep>=4&&ep<=(key==="ps"?40:999);
 if(allowed&&key!=="ps"){
   $("seriesBack").href="app.html#/series/"+encodeURIComponent(key);
   $("guestLink").href="pluffy-watch.html?series="+encodeURIComponent(key)+"&ep=1";
 }
 const status=t=>$("loginStatus").textContent=t;
 const destination=new URLSearchParams({ep:String(valid?ep:4),play:"1"});
 if(key!=="ps")destination.set("series",key);
 if(q.get("app")==="1")destination.set("app","1");
 const at=Number(q.get("at"));if(q.has("at")&&Number.isFinite(at)&&at>=0&&at<=36000)destination.set("at",String(at));
 if(valid)$("episodeCopy").textContent="Sign in to watch EP"+String(ep).padStart(2,"0")+" for free. No payment required.";
 function continueWatching(p){
   if(p?.persistent===false){status("Please enable browser site storage, then try again.");$("loginStart").hidden=false;$("loginStart").disabled=false;return;}
   location.replace(valid?(key==="ps"?"drama.html?":"pluffy-watch.html?")+destination:"app.html#/");
 }
 A.mount($("loginStart"),$("googleButton"),continueWatching,status);
 A.restore().then(p=>{if(p)continueWatching(p);else{status("");$("loginStart").disabled=false;}}).catch(()=>{status("Could not verify your saved session. Please try signing in.");$("loginStart").disabled=false;});
})();
