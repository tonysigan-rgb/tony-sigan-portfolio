(()=>{"use strict";
const API="https://pluffy-studio.tonysigan.workers.dev/api/",A=window.PLUFFY_AUTH,$=id=>document.getElementById(id),q=new URLSearchParams(location.search);
if(q.get("watch")==="1")return;
const validKey=k=>k==="ps"||k==="i-dont-want-to-live-yet"||/^s-[a-f0-9]{32}$/.test(k||"");
let key=validKey(q.get("series"))?q.get("series"):"ps",ep=Number(q.get("ep")),person=null,verified=false,ready=false,catalogLoaded=false,catalog={},grants={purchases:{},pending:null},busy=false,availability={},seriesAvailability={},session=q.get("session_id"),mode=q.get("mode")==="live"?"live":"test";
if(session&&!/^cs_(?:test|live)_[A-Za-z0-9_]{10,180}$/.test(session))session=null;
if(session){try{sessionStorage.setItem("pluffy-checkout-return-v2",session)}catch{}}
else{try{session=sessionStorage.getItem("pluffy-checkout-return-v2")}catch{}}
if(session&&!/^cs_(?:test|live)_[A-Za-z0-9_]{10,180}$/.test(session))session=null;
const live=()=>mode==="live";
const selected=()=>catalog[key],own=()=>Object.hasOwn(grants.purchases,key)?grants.purchases[key]:{series:false,episodes:[]}; 
function titleFor(k){return catalog[k]?.title||(k==="ps"?"P.S. I Think, I Like You":"Other series");}
function stopPreview(){const v=$("testPlayer");v.pause();v.removeAttribute("src");v.hidden=true;}
const premiums=d=>Array.isArray(d?.premiumEpisodes)?d.premiumEpisodes.filter(n=>Number.isInteger(n)&&n>=1&&n<=d.count):Array.from({length:Math.max(0,(d?.count||0)-(d?.free||0))},(_,i)=>i+(d?.free||0)+1);
const availableForPurchase=d=>!!d?.enabled&&(!live()||d.liveSupported===true);
const sellable=d=>live()?(d?.sellableEpisodes||[]):premiums(d);
const passAvailable=d=>!!d?.enabled&&(!live()||d.passAvailable===true);
function modeCopy(){
 $("modeNotice").textContent=live()?"Stripe secure checkout · Real one-time payments. Pay only for released premium episodes.":"Stripe sandbox · Test checkout only. No real money is charged; test unlocks do not grant access to actual premium episodes.";
 $("oneTimeNotice").textContent=live()?"Pay once. Your purchase stays on your verified account. No subscription or recurring payments.":"Test a one-time purchase. Your test unlock stays on your account. No subscriptions or recurring payments.";
}
function changeSeries(k,n,writeURL=true){
 if(!Object.hasOwn(catalog,k))return;key=k;const d=selected();const list=premiums(d);ep=availableForPurchase(d)&&list.includes(n)?n:availableForPurchase(d)?(sellable(d)[0]||list[0]||0):0;
 $("seriesSelect").value=key;$("episode").replaceChildren();
 if(availableForPurchase(d))for(const i of list){const o=document.createElement("option");o.value=String(i);o.textContent="Episode "+i;$("episode").append(o)}
 $("episode").value=String(ep);
 $("seriesHero").hidden=false;$("seriesPoster").src=d.poster||"drama-icon.png";$("seriesPoster").alt=d.title+" poster";$("seriesTitle").textContent=d.title;
 $("seriesLink").href="app.html#/series/"+encodeURIComponent(key);
 const range=availableForPurchase(d)?(d.count-list.length)+" free · "+list.length+" premium episodes.":"Purchases are not open for this series yet.";
 $("seriesRange").textContent=range;$("payOptions").hidden=!availableForPurchase(d);
 $("passDescription").textContent=live()?"One payment covers all premium episodes of this series as they are released, including future episodes. Release dates can change.":"One test purchase covers all premium episodes in this series; actual premium playback is not enabled.";
 $("catalogStatus").textContent="";stopPreview();if(writeURL){const url=new URL(location.href);url.searchParams.set("series",key);if(live())url.searchParams.set("mode","live");if(ep)url.searchParams.set("ep",ep);else url.searchParams.delete("ep");history.replaceState(null,"",url);}paint();
}
const message=s=>$("purchaseStatus").textContent=s,owned=()=>own().series||own().episodes.includes(ep);
const matchesPending=plan=>!grants.pending||(grants.pending.seriesKey||"ps")===key&&grants.pending.plan===plan&&(plan==="series"||grants.pending.ep===ep);
function purchaseHistory(){
 $("purchaseHistory").hidden=!person;
 const list=$("purchaseItems");list.replaceChildren();
 $("unlocked").textContent=!verified?"Checking completed purchases…":!Object.keys(grants.purchases).length?(live()?"No completed purchases yet.":"No completed test purchases yet."):(live()?"Your real one-time purchases are linked to this account.":"Your one-time sandbox purchases are linked to this account.");
 if(!verified)return;
 function row(title,detail,amount){const li=document.createElement("li"),info=document.createElement("div"),name=document.createElement("strong"),sub=document.createElement("small"),price=document.createElement("span");name.textContent=title;sub.textContent=detail;price.textContent=amount;info.append(name,sub);li.append(info,price);list.append(li);}
 for(const [k,g] of Object.entries(grants.purchases)){if(g.series)row("Full series pass",titleFor(k)+" · Purchased","US$6.99");for(const n of g.episodes)row("Episode "+n,titleFor(k)+" · Purchased","US$0.99");}
}
function pendingResumable(){const p=grants.pending,d=p&&catalog[p.seriesKey||"ps"];return availableForPurchase(d)&&(p.plan==="series"?passAvailable(d):sellable(d).includes(p.ep));}
function paint(){
 for(const option of $("episode").options){const n=Number(option.value);option.textContent="Episode "+n+(own().episodes.includes(n)?" · Purchased":own().series?" · Included in pass":live()&&!sellable(selected()).includes(n)?" · Coming soon":"");}
 const item=key==="ps"?availability[ep]:seriesAvailability[key]?.[ep];$("epAvailability").textContent=item?.released?"Episode "+ep+" · Released":item?.uploaded?"Episode "+ep+" · Upcoming":"Episode "+ep+" · Coming soon";
 const canManage=!!person&&verified&&!busy,canBuy=canManage&&ready&&catalogLoaded&&availableForPurchase(selected());$("seriesSelect").disabled=!catalogLoaded||busy;$("episode").disabled=busy;
 $("buyEpisode").disabled=!canBuy||!sellable(selected()).includes(ep)||owned()||!matchesPending("episode");$("buySeries").disabled=!canBuy||!passAvailable(selected())||own().series||!matchesPending("series");
 $("buyEpisode").textContent=owned()?(own().episodes.includes(ep)?"Already purchased":"Included in your pass"):!matchesPending("episode")?"Finish pending checkout":grants.pending?"Resume episode checkout":live()?sellable(selected()).includes(ep)?"Buy episode · US$0.99":"Not released yet":"Test episode purchase";
 $("buySeries").textContent=own().series?"Already purchased":!matchesPending("series")?"Finish pending checkout":grants.pending?"Resume series checkout":live()?passAvailable(selected())?"Buy full series pass · US$6.99":"Not available yet":"Test series pass purchase";
 $("episodeDescription").textContent=owned()?"You already have this episode. No additional payment is needed.":"Unlock the selected episode once.";
 purchaseHistory();
 $("preview").textContent=live()?"Watch purchased episode":"Play private test sample";$("preview").hidden=(!live()&&key!=="ps")||!person||!verified||!owned()||(live()?!item?.released:!ready);$("preview").disabled=busy;$("refresh").disabled=busy;
 $("pendingCard").hidden=!person||!grants.pending;
 $("resumePending").disabled=!canManage||!ready||!catalogLoaded||!pendingResumable();$("cancelPending").disabled=!canManage;
 $("pendingStatus").textContent=grants.pending?titleFor(grants.pending.seriesKey||"ps")+" · "+(grants.pending.plan==="series"?"Full series pass · US$6.99":"Episode "+grants.pending.ep+" · US$0.99")+(pendingResumable()?". Payment not yet confirmed. Resume checkout or cancel it before starting another.":". Payment not yet confirmed. Cancel this checkout before choosing another purchase."):"";
 $("upgradeNote").hidden=!own().episodes.length||own().series;
 $("linkedEmail").textContent=person?.email?"Checkout email: "+person.email:"Sign in to purchase.";
 $("signIn").hidden=!!person;$("refresh").hidden=!person;$("signOut").hidden=!person;
}
async function req(body){return A.request(live()?"live-payments":"payments",body);}
function apply(s){grants={purchases:s.purchases||((s.series||s.episodes?.length)?{ps:{series:!!s.series,episodes:s.episodes||[]}}:{}),pending:s.pending||null};ready=!!s.checkoutReady;verified=true;paint();}
async function status(){const s=await req({action:"status"});apply(s);}
function guest(){person=null;verified=false;grants={purchases:{},pending:null};$("signinNote").textContent="Sign in with the same Google account you use for My account.";$("googleButton").hidden=true;$("signIn").disabled=false;const v=$("testPlayer");v.pause();v.removeAttribute("src");v.hidden=true;paint();}
async function connect(p){person=p;verified=false;$("signinNote").textContent="Signed in as "+p.email+". Your purchases and checkout use this verified account.";$("googleButton").hidden=true;paint();await refresh();}
async function restore(){try{const p=await A.restore();if(p)await connect(p);else guest()}catch{guest();message("Could not verify your saved session. Refresh to retry.");}}
async function refresh(){if(!person||busy)return;busy=true;verified=false;paint();try{await status();if(session&&(ready||live())){const s=await req({action:"confirm",session});apply(s);session=null;try{sessionStorage.removeItem("pluffy-checkout-return-v2")}catch{}const u=new URL(location.href);u.searchParams.delete("session_id");history.replaceState(null,"",u);message(live()?"Payment verification completed. If the purchase is active, select a released episode and press Watch purchased episode.":"Test payment verified. Your sandbox purchase has been unlocked!");}else{message(ready?(live()?"Your purchases are up to date.":"Your sandbox purchases are up to date."):(live()?"Real checkout is not open yet. Existing real purchases remain available.":"Stripe sandbox setup is pending. Checkout is not available yet."));}}catch(e){if(e.status===401)guest();message(e.message)}finally{busy=false;paint()}}
$("seriesSelect").onchange=()=>changeSeries($("seriesSelect").value,0);
$("episode").onchange=()=>{ep=Number($("episode").value);$("testPlayer").pause();$("testPlayer").removeAttribute("src");$("testPlayer").hidden=true;const u=new URL(location.href);u.searchParams.set("ep",ep);history.replaceState(null,"",u);paint()};
A.mount($("signIn"),$("googleButton"),connect,message);
$("signOut").onclick=async()=>{guest();const ok=await A.logout();message(ok?"Signed out on this browser. Purchases are saved to your account.":"Signed out locally. Server sign-out could not be reached.");};
window.addEventListener("storage",e=>{if(e.key===A.key||e.key===null){if(!A.hasSession()){guest();message("Signed out.");}else restore();}});
window.addEventListener("pageshow",e=>{if(e.persisted)restore();});
$("cancelPending").onclick=async()=>{if(!person||!verified||(!live()&&!ready)||!grants.pending||busy)return;busy=true;paint();try{const s=await req({action:"cancel"});apply(s);message(s.result==="paid"?"The payment was already completed. Your purchase was restored.":"Pending checkout cancelled. You can choose another purchase.");}catch(e){if(e.status===401)guest();message(e.message)}finally{busy=false;paint()}};
$("refresh").onclick=refresh;
async function checkout(plan){if(!person||!verified||!ready||!catalogLoaded||!availableForPurchase(selected())||busy||!matchesPending(plan)||(plan==="episode"?owned()||!sellable(selected()).includes(ep):own().series||!passAvailable(selected())))return;busy=true;paint();message(live()?"Opening secure Stripe checkout…":"Opening Stripe sandbox checkout…");try{const s=await req({action:"checkout",seriesKey:key,plan,ep});const u=new URL(s.url);if(u.protocol!=="https:"||u.hostname!=="checkout.stripe.com")throw Error("Unexpected checkout URL");location.assign(u.href);}catch(e){if(e.status===401)guest();else {try{await status()}catch{verified=false}}message(e.message);busy=false;paint()}}
$("resumePending").onclick=()=>{const pending=grants.pending;if(!pending||busy)return;const k=pending.seriesKey||"ps";if(!pendingResumable())return;changeSeries(k,pending.ep);checkout(pending.plan);};
$("buyEpisode").onclick=()=>checkout("episode");$("buySeries").onclick=()=>checkout("series");
$("preview").onclick=async()=>{busy=true;paint();try{const s=await req({action:live()?"watch":"preview",seriesKey:key,ep});const v=$("testPlayer");v.hidden=false;v.src=s.url;message(live()?"Playing your purchased episode. If your video session expires, press Watch purchased episode again.":"Playing dedicated sandbox sample, not a premium episode.");await v.play().catch(()=>{});}catch(e){message(e.message)}finally{busy=false;paint()}};
paint();if(session)message("Restoring your payment with the same Google account…");
fetch(API+"paid-availability",{cache:"no-store",credentials:"omit"}).then(r=>r.json()).then(s=>{availability=s.episodes||{};seriesAvailability=s.seriesEpisodes||{};mode=session?.startsWith("cs_live_")||q.get("mode")==="live"||s.paymentMode==="live"?"live":"test";if(session&&((live()&&!session.startsWith("cs_live_"))||(!live()&&!session.startsWith("cs_test_")))){session=null;try{sessionStorage.removeItem("pluffy-checkout-return-v2")}catch{}}modeCopy();ready=!!s.checkoutReady&&(!live()||s.paymentMode==="live");catalog=s.catalog||{};catalogLoaded=Object.keys(catalog).length>0;const select=$("seriesSelect");select.replaceChildren();for(const [k,d] of Object.entries(catalog)){const o=document.createElement("option");o.value=k;o.textContent=d.title+(availableForPurchase(d)?"":" · Not available yet");select.append(o)}select.disabled=!catalogLoaded;if(catalogLoaded){changeSeries(Object.hasOwn(catalog,key)?key:Object.keys(catalog)[0],ep,false);}else $("catalogStatus").textContent="Series catalogue is not available. Refresh to try again.";paint();if(!ready&&!person&&!session)message(live()?"Real checkout is not open yet.":"Stripe sandbox connection is pending.");restore()}).catch(()=>{$("catalogStatus").textContent="Could not load the series catalogue. Refresh to try again.";message("Availability could not be loaded. Please refresh.");modeCopy();});
})();

(()=>{
"use strict";
const $=id=>document.getElementById("watch-"+id),q=new URLSearchParams(location.search),key=q.get("series")||"ps",ep=Number(q.get("ep")),api="https://pluffy-studio.tonysigan.workers.dev/api/",A=window.PLUFFY_AUTH,ACCESS=window.PLUFFY_ACCESS;
if(q.get("watch")!=="1")return;
document.getElementById("purchaseMain").hidden=true;document.getElementById("watchMain").hidden=false;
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
