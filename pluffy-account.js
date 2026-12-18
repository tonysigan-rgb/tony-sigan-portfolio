(()=>{
const P=window.PLUFFY,F=window.PLUFFY_FEATURES,$=id=>document.getElementById(id),el=F.el;
if(new URLSearchParams(location.search).get("from")==="web")$("back").href="pluffyminis.html";
const format=at=>new Date(at).toLocaleString("en-MY",{timeZone:"Asia/Kuala_Lumpur",weekday:"short",day:"numeric",month:"short",year:"numeric",hour:"numeric",minute:"2-digit"}),epName=n=>"EP"+String(n).padStart(2,"0");
const A=window.PLUFFY_AUTH;let person=null,busy=false;const status=t=>$("accountStatus").textContent=t;function signedIn(p){person=p;$("accountActions").hidden=!p;$("googleSignIn").hidden=!!p;$("viewerState").textContent=p?"Signed-in viewer":"Guest viewer";$("viewerStateNote").textContent=p?p.email:"Your library is stored on this device.";$("purchaseEmail").textContent=p?"Purchases linked to "+p.email+".":"Sign in once to connect your purchases and library.";$("startSignIn").hidden=!!p;$("startSignIn").disabled=false;if(!p)$("googleButton").hidden=true;}
async function task(action,snapshot){if(busy)return;busy=true;for(const b of $("accountActions").querySelectorAll("button"))b.disabled=true;try{return await A.request("viewer-sync",{action,snapshot})}catch(e){if(e.status===401)signedIn(null);status(e.message);return null}finally{busy=false;for(const b of $("accountActions").querySelectorAll("button"))b.disabled=false}}
function local(){return {watch:F.read("pluffy-watchlist-v1",[]),progress:F.read("pluffy-progress-v1",{eps:{}})}}
async function connect(p){signedIn(p);const r=await task("get");if(r)status(r.snapshot?"Cloud copy available from "+format(r.snapshot.savedAt):"You are signed in. Your purchases use this same verified email.");}
async function restore(){try{const p=await A.restore();if(p)await connect(p);else signedIn(null)}catch{signedIn(null);status("Could not verify your saved session. Refresh to retry.");}}
A.mount($("startSignIn"),$("googleButton"),connect,status);
window.addEventListener("storage",e=>{if(e.key===A.key||e.key===null){if(!A.hasSession()){signedIn(null);status("Signed out.");}else restore();}});
window.addEventListener("pageshow",e=>{if(e.persisted)restore();});
$("cloudSave").addEventListener("click",async()=>{if(!confirm("Replace your cloud copy with this device's Watchlist and progress?"))return;const r=await task("save",local());if(r)status("Cloud copy saved.")});
$("cloudRestore").addEventListener("click",async()=>{const r=await task("get");if(!r)return;if(!r.snapshot){status("No cloud copy saved yet.");return}if(!confirm("Replace this device's Watchlist and progress with the cloud copy?"))return;const s=r.snapshot,old=local();if(!F.write("pluffy-watchlist-v1",s.watch)||!F.write("pluffy-progress-v1",s.progress)){F.write("pluffy-watchlist-v1",old.watch);F.write("pluffy-progress-v1",old.progress);status("Restore failed: storage unavailable.");return}refreshCounts();status("Restored. Open All Series to continue watching.")});
$("cloudDelete").addEventListener("click",async()=>{if(!confirm("Delete your cloud copy? Local Watchlist and progress will remain."))return;const r=await task("delete");if(r)status("Cloud data deleted.")});$("signOut").addEventListener("click",async()=>{signedIn(null);const ok=await A.logout();status(ok?"Signed out on this browser. Your purchases are saved to your account.":"Signed out locally. Server sign-out could not be reached.");});

function refreshCounts(){const saved=F.read("pluffy-watchlist-v1",[]);$("accountSaved").textContent=Array.isArray(saved)?saved.length:0;$("accountHistory").textContent=P.seriesHistory?.().length||0;}
refreshCounts();restore();window.addEventListener("storage",refreshCounts);window.addEventListener("pageshow",refreshCounts);
})();
