(() => {
const P=window.PLUFFY,F=window.PLUFFY_FEATURES,$=id=>document.getElementById(id),el=F.el;
if(new URLSearchParams(location.search).get("from")==="web")$("back").href="pluffyminis.html";
function route(){const k=location.hash.slice(1)||"notifications";const key=["notifications","characters","pluffyverse","extras","account","support"].includes(k)?k:"notifications";document.querySelectorAll(".panel").forEach(p=>p.hidden=p.id!==key);document.querySelectorAll(".tabs a").forEach(a=>a.hash==="#"+key?a.setAttribute("aria-current","page"):a.removeAttribute("aria-current"))}
window.addEventListener("hashchange",route);route();
const format=at=>new Date(at).toLocaleString("en-MY",{timeZone:"Asia/Kuala_Lumpur",weekday:"short",day:"numeric",month:"short",year:"numeric",hour:"numeric",minute:"2-digit"}),epName=n=>"EP"+String(n).padStart(2,"0");
function renderAlerts(){const s=F.read(F.notificationKey,{seen:[],unread:[],enabled:false}),root=$("notificationList");root.replaceChildren();$("enableAlerts").textContent=s.enabled?"Disable browser alerts":"Enable browser alerts";$("markRead").disabled=!s.unread.length;$("alertStatus").textContent=s.unread.length?s.unread.length+" unread release(s)":"No unread releases.";for(const n of F.releases().slice().reverse().slice(0,8)){const r=el("div",undefined,"row"),b=el("div"),a=el("a","Watch","action");b.append(el("h3","P.S. I Think, I Like You · "+epName(n)),el("p",s.unread.includes(n)?"New · Now streaming":"Now streaming"));a.href="drama.html?ep="+n;r.append(b,a);root.append(r)}}
$("enableAlerts").addEventListener("click",async()=>{const s=F.read(F.notificationKey,{seen:F.releases(),unread:[],enabled:false});if(s.enabled){F.write(F.notificationKey,{...s,enabled:false});renderAlerts();return}if(typeof Notification==="undefined"){$("alertStatus").textContent="Browser alerts are not supported here. The inbox still works.";return}try{if(await Notification.requestPermission()!=="granted"){$("alertStatus").textContent="Permission not granted. Your inbox still works.";return}if(!F.write(F.notificationKey,{...s,enabled:true}))throw Error("Browser storage unavailable");renderAlerts()}catch(e){$("alertStatus").textContent=e.message}});
$("markRead").addEventListener("click",()=>{const s=F.read(F.notificationKey,null);if(s&&F.write(F.notificationKey,{...s,unread:[]}))renderAlerts()});function renderCharacters(){
 const root=$("characters"),profiles=P.seriesProfiles||{};
 for(const [key,profile] of Object.entries(profiles)){
   let row=Array.from(root.querySelectorAll("[data-character-heading]")).find(node=>node.dataset.characterHeading===key);
   let grid=Array.from(root.querySelectorAll("[data-character-cards]")).find(node=>node.dataset.characterCards===key);
   if(!row||!grid){row=el("div",undefined,"row");row.dataset.characterHeading=key;row.style.marginTop="1.1rem";grid=el("div",undefined,"cards");grid.dataset.characterCards=key;root.append(row,grid);}
   row.replaceChildren();const poster=el("img");poster.src=profile.poster||"drama-icon.png";poster.alt="";const info=el("div");info.append(el("h3",profile.title));row.append(poster,info);grid.replaceChildren();
   for(const ch of profile.characters){
     const person=el("article",undefined,"person");
     if(ch.photo){const img=el("img",undefined,"character-portrait");img.alt=ch.name;img.loading="lazy";img.decoding="async";img.addEventListener("error",()=>img.remove(),{once:true});img.src=ch.photo;person.append(img);}
     person.append(el("h3",ch.name),el("p",ch.bio));grid.append(person);
   }
   if(!profile.characters.length)grid.append(el("p","Characters will be announced.","muted"));
 }
}
let charactersReady=false,characterRefresh=null;
function refreshCharacters(){
 if(!charactersReady||document.hidden||location.hash!=="#characters"||characterRefresh)return;
 characterRefresh=P.loadCMS().then(renderCharacters).finally(()=>{characterRefresh=null;});
}
document.addEventListener("visibilitychange",refreshCharacters);
window.addEventListener("pageshow",e=>{if(e.persisted)refreshCharacters();});
window.addEventListener("hashchange",refreshCharacters);
P.whenReady(()=>{F.scan();renderAlerts();renderCharacters();charactersReady=true;});
let token=null,busy=false;const status=t=>$("accountStatus").textContent=t;function signedIn(on){$("accountActions").hidden=!on;$("googleSignIn").hidden=on}
async function task(action,snapshot){if(busy)return;busy=true;for(const b of $("accountActions").querySelectorAll("button"))b.disabled=true;try{return await F.request("viewer-sync",{action,snapshot},token)}catch(e){status(e.message);return null}finally{busy=false;for(const b of $("accountActions").querySelectorAll("button"))b.disabled=false}}
function local(){return {watch:F.read("pluffy-watchlist-v1",[]),progress:F.read("pluffy-progress-v1",{eps:{}})}}
$("startSignIn").addEventListener("click",()=>{const b=$("startSignIn");b.disabled=true;status("Loading Google sign-in…");const script=document.createElement("script");script.src="https://accounts.google.com/gsi/client";script.async=true;script.onload=()=>{try{google.accounts.id.initialize({client_id:P.googleClientId,callback:async res=>{token=res.credential;const r=await task("get");if(!r){token=null;return}signedIn(true);status(r.snapshot?"Cloud copy available from "+format(r.snapshot.savedAt):"No cloud copy yet. Save your library when ready.")}});google.accounts.id.renderButton($("googleButton"),{theme:"filled_black",size:"large",text:"signin_with"});b.hidden=true;status("Choose your Google account.")}catch(e){status("Google sign-in unavailable. Check configuration.");b.disabled=false}};script.onerror=()=>{status("Google sign-in failed to load.");b.disabled=false};document.head.append(script)});
$("cloudSave").addEventListener("click",async()=>{if(!confirm("Replace your cloud copy with this device's Watchlist and progress?"))return;const r=await task("save",local());if(r)status("Cloud copy saved.")});
$("cloudRestore").addEventListener("click",async()=>{const r=await task("get");if(!r)return;if(!r.snapshot){status("No cloud copy saved yet.");return}if(!confirm("Replace this device's Watchlist and progress with the cloud copy?"))return;const s=r.snapshot,old=local();if(!F.write("pluffy-watchlist-v1",s.watch)||!F.write("pluffy-progress-v1",s.progress)){F.write("pluffy-watchlist-v1",old.watch);F.write("pluffy-progress-v1",old.progress);status("Restore failed: storage unavailable.");return}status("Restored. Open All Series to continue watching.")});
$("cloudDelete").addEventListener("click",async()=>{if(!confirm("Delete your cloud copy? Local Watchlist and progress will remain."))return;const r=await task("delete");if(r)status("Cloud data deleted.")});$("signOut").addEventListener("click",()=>{token=null;google.accounts.id.disableAutoSelect();signedIn(false);status("Signed out. Local viewing remains available.")});
})();
