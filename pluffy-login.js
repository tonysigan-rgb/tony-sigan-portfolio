(()=>{
 "use strict";
 const A=window.PLUFFY_AUTH,$=id=>document.getElementById(id),q=new URLSearchParams(location.search);
 const key=q.get("series")||"ps",ep=Number(q.get("ep")),ACCESS=window.PLUFFY_ACCESS,valid=ACCESS.valid(key,ep),allowed=ACCESS.valid(key,1);
 if(allowed&&key!=="ps"){
   $("seriesBack").href="app.html#/series/"+encodeURIComponent(key);
   $("guestLink").href="pluffy-watch.html?series="+encodeURIComponent(key)+"&ep=1";
 }
 const status=t=>$("loginStatus").textContent=t;
 const at=q.has("at")?Number(q.get("at")):undefined;
 const destination=ACCESS.watchURL(key,ep,{play:true,app:q.get("app")==="1",at,paid:q.get("premium")==="1"});
 if(valid)$("episodeCopy").textContent="Sign in or create your account to continue to EP"+String(ep).padStart(2,"0")+". Free episodes remain free; premium episodes require a purchase.";
 function continueWatching(p){
   if(p?.persistent===false){status("Please enable browser site storage, then try again.");$("loginStart").hidden=false;$("loginStart").disabled=false;return;}
   location.replace(valid?destination:"app.html#/");
 }
 A.mount($("loginStart"),$("googleButton"),continueWatching,status);
 A.restore().then(p=>{if(p)continueWatching(p);else{status("");$("loginStart").disabled=false;}}).catch(()=>{status("Could not verify your saved session. Please try signing in.");$("loginStart").disabled=false;});
})();
