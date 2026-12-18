(()=>{"use strict";
const API="https://pluffy-studio.tonysigan.workers.dev/api/",A=window.PLUFFY_AUTH,$=id=>document.getElementById(id),q=new URLSearchParams(location.search);
const validKey=k=>k==="ps"||k==="i-dont-want-to-live-yet"||/^s-[a-f0-9]{32}$/.test(k||"");
let key=validKey(q.get("series"))?q.get("series"):"ps",ep=Number(q.get("ep")),person=null,verified=false,ready=false,catalogLoaded=false,catalog={},grants={purchases:{},pending:null},busy=false,availability={},session=q.get("session_id");
if(session&&!/^cs_test_[A-Za-z0-9_]{10,180}$/.test(session))session=null;
if(session){try{sessionStorage.setItem("pluffy-test-checkout-return",session)}catch{}}
else{try{session=sessionStorage.getItem("pluffy-test-checkout-return")}catch{}}
if(session&&!/^cs_test_[A-Za-z0-9_]{10,180}$/.test(session))session=null;
const selected=()=>catalog[key],own=()=>Object.hasOwn(grants.purchases,key)?grants.purchases[key]:{series:false,episodes:[]}; 
function titleFor(k){return catalog[k]?.title||(k==="ps"?"P.S. I Think, I Like You":"Other series");}
function stopPreview(){const v=$("testPlayer");v.pause();v.removeAttribute("src");v.hidden=true;}
const premiums=d=>Array.isArray(d?.premiumEpisodes)?d.premiumEpisodes.filter(n=>Number.isInteger(n)&&n>=1&&n<=d.count):Array.from({length:Math.max(0,(d?.count||0)-(d?.free||0))},(_,i)=>i+(d?.free||0)+1);
function changeSeries(k,n,writeURL=true){
 if(!Object.hasOwn(catalog,k))return;key=k;const d=selected();const list=premiums(d);ep=d.enabled&&list.includes(n)?n:d.enabled?list[0]||0:0;
 $("seriesSelect").value=key;$("episode").replaceChildren();
 if(d.enabled)for(const i of list){const o=document.createElement("option");o.value=String(i);o.textContent="Episode "+i;$("episode").append(o)}
 $("episode").value=String(ep);
 $("seriesHero").hidden=false;$("seriesPoster").src=d.poster||"drama-icon.png";$("seriesPoster").alt=d.title+" poster";$("seriesTitle").textContent=d.title;
 $("seriesLink").href="app.html#/series/"+encodeURIComponent(key);
 const range=d.enabled?(d.count-list.length)+" free · "+list.length+" premium episodes.":"Purchases are not open for this series yet.";
 $("seriesRange").textContent=range;$("payOptions").hidden=!d.enabled;
 $("passDescription").textContent="One test purchase covers all premium episodes in this series, including future episodes; actual premium playback is not enabled.";
 $("catalogStatus").textContent="";stopPreview();if(writeURL){const url=new URL(location.href);url.searchParams.set("series",key);if(ep)url.searchParams.set("ep",ep);else url.searchParams.delete("ep");history.replaceState(null,"",url);}paint();
}
const message=s=>$("purchaseStatus").textContent=s,owned=()=>own().series||own().episodes.includes(ep);
const matchesPending=plan=>!grants.pending||(grants.pending.seriesKey||"ps")===key&&grants.pending.plan===plan&&(plan==="series"||grants.pending.ep===ep);
function purchaseHistory(){
 $("purchaseHistory").hidden=!person;
 const list=$("purchaseItems");list.replaceChildren();
 $("unlocked").textContent=!verified?"Checking completed purchases…":!Object.keys(grants.purchases).length?"No completed test purchases yet.":"Your one-time sandbox purchases are linked to this account.";
 if(!verified)return;
 function row(title,detail,amount){const li=document.createElement("li"),info=document.createElement("div"),name=document.createElement("strong"),sub=document.createElement("small"),price=document.createElement("span");name.textContent=title;sub.textContent=detail;price.textContent=amount;info.append(name,sub);li.append(info,price);list.append(li);}
 for(const [k,g] of Object.entries(grants.purchases)){if(g.series)row("Full series pass",titleFor(k)+" · Purchased","US$6.99");for(const n of g.episodes)row("Episode "+n,titleFor(k)+" · Purchased","US$0.99");}
}
function pendingResumable(){const p=grants.pending,d=p&&catalog[p.seriesKey||"ps"];return !!d?.enabled&&(p.plan==="series"||premiums(d).includes(p.ep));}
function paint(){
 for(const option of $("episode").options){const n=Number(option.value);option.textContent="Episode "+n+(own().episodes.includes(n)?" · Purchased":own().series?" · Included in pass":"");}
 const item=key==="ps"?availability[ep]:null;$("epAvailability").textContent=item?.released?"Episode "+ep+" · Released":item?.uploaded?"Episode "+ep+" · Upcoming":"Episode "+ep+" · Coming soon";
 const canManage=!!person&&verified&&ready&&!busy,canBuy=canManage&&catalogLoaded&&!!selected()?.enabled;$("seriesSelect").disabled=!catalogLoaded||busy;$("episode").disabled=busy;
 $("buyEpisode").disabled=!canBuy||!premiums(selected()).includes(ep)||owned()||!matchesPending("episode");$("buySeries").disabled=!canBuy||own().series||!matchesPending("series");
 $("buyEpisode").textContent=owned()?(own().episodes.includes(ep)?"Already purchased":"Included in your pass"):!matchesPending("episode")?"Finish pending checkout":grants.pending?"Resume episode checkout":"Test episode purchase";
 $("buySeries").textContent=own().series?"Already purchased":!matchesPending("series")?"Finish pending checkout":grants.pending?"Resume series checkout":"Test series pass purchase";
 $("episodeDescription").textContent=owned()?"You already have this episode. No additional payment is needed.":"Unlock the selected episode once.";
 purchaseHistory();
 $("preview").hidden=key!=="ps"||!person||!verified||!ready||!owned();$("preview").disabled=busy;$("refresh").disabled=busy;
 $("pendingCard").hidden=!person||!grants.pending;
 $("resumePending").disabled=!canManage||!catalogLoaded||!pendingResumable();$("cancelPending").disabled=!canManage;
 $("pendingStatus").textContent=grants.pending?titleFor(grants.pending.seriesKey||"ps")+" · "+(grants.pending.plan==="series"?"Full series pass · US$6.99":"Episode "+grants.pending.ep+" · US$0.99")+(pendingResumable()?". Payment not yet confirmed. Resume checkout or cancel it before starting another.":". Payment not yet confirmed. Cancel this checkout before choosing another purchase."):"";
 $("upgradeNote").hidden=!own().episodes.length||own().series;
 $("linkedEmail").textContent=person?.email?"Checkout email: "+person.email:"Sign in to purchase.";
 $("signIn").hidden=!!person;$("refresh").hidden=!person;$("signOut").hidden=!person;
}
async function req(body){return A.request("payments",body);}
function apply(s){grants={purchases:s.purchases||((s.series||s.episodes?.length)?{ps:{series:!!s.series,episodes:s.episodes||[]}}:{}),pending:s.pending||null};ready=!!s.checkoutReady;verified=true;paint();}
async function status(){const s=await req({action:"status"});apply(s);}
function guest(){person=null;verified=false;grants={purchases:{},pending:null};$("signinNote").textContent="Sign in with the same Google account you use for My account.";$("googleButton").hidden=true;$("signIn").disabled=false;const v=$("testPlayer");v.pause();v.removeAttribute("src");v.hidden=true;paint();}
async function connect(p){person=p;verified=false;$("signinNote").textContent="Signed in as "+p.email+". Your purchases and checkout use this verified account.";$("googleButton").hidden=true;paint();await refresh();}
async function restore(){try{const p=await A.restore();if(p)await connect(p);else guest()}catch{guest();message("Could not verify your saved session. Refresh to retry.");}}
async function refresh(){if(!person||busy)return;busy=true;verified=false;paint();try{await status();if(session&&ready){const s=await req({action:"confirm",session});apply(s);session=null;try{sessionStorage.removeItem("pluffy-test-checkout-return")}catch{}const u=new URL(location.href);u.searchParams.delete("session_id");history.replaceState(null,"",u);message("Test payment verified. Your sandbox purchase has been unlocked!");}else{message(ready?"Your sandbox purchases are up to date.":"Stripe sandbox setup is pending. Checkout is not available yet.");}}catch(e){if(e.status===401)guest();message(e.message)}finally{busy=false;paint()}}
$("seriesSelect").onchange=()=>changeSeries($("seriesSelect").value,0);
$("episode").onchange=()=>{ep=Number($("episode").value);$("testPlayer").pause();$("testPlayer").removeAttribute("src");$("testPlayer").hidden=true;const u=new URL(location.href);u.searchParams.set("ep",ep);history.replaceState(null,"",u);paint()};
A.mount($("signIn"),$("googleButton"),connect,message);
$("signOut").onclick=async()=>{guest();const ok=await A.logout();message(ok?"Signed out on this browser. Purchases are saved to your account.":"Signed out locally. Server sign-out could not be reached.");};
window.addEventListener("storage",e=>{if(e.key===A.key||e.key===null){if(!A.hasSession()){guest();message("Signed out.");}else restore();}});
window.addEventListener("pageshow",e=>{if(e.persisted)restore();});
$("cancelPending").onclick=async()=>{if(!person||!verified||!ready||!grants.pending||busy)return;busy=true;paint();try{const s=await req({action:"cancel"});apply(s);message(s.result==="paid"?"The payment was already completed. Your purchase was restored.":"Pending checkout cancelled. You can choose another purchase.");}catch(e){if(e.status===401)guest();message(e.message)}finally{busy=false;paint()}};
$("refresh").onclick=refresh;
async function checkout(plan){if(!person||!verified||!ready||!catalogLoaded||!selected()?.enabled||busy||!matchesPending(plan)||(plan==="episode"?owned()||!premiums(selected()).includes(ep):own().series))return;busy=true;paint();message("Opening Stripe sandbox checkout…");try{const s=await req({action:"checkout",seriesKey:key,plan,ep});const u=new URL(s.url);if(u.protocol!=="https:"||u.hostname!=="checkout.stripe.com")throw Error("Unexpected checkout URL");location.assign(u.href);}catch(e){if(e.status===401)guest();else {try{await status()}catch{verified=false}}message(e.message);busy=false;paint()}}
$("resumePending").onclick=()=>{const pending=grants.pending;if(!pending||busy)return;const k=pending.seriesKey||"ps";if(!pendingResumable())return;changeSeries(k,pending.ep);checkout(pending.plan);};
$("buyEpisode").onclick=()=>checkout("episode");$("buySeries").onclick=()=>checkout("series");
$("preview").onclick=async()=>{busy=true;paint();try{const s=await req({action:"preview",seriesKey:key,ep});const v=$("testPlayer");v.hidden=false;v.src=s.url;message("Playing dedicated sandbox sample, not a premium episode.");await v.play().catch(()=>{});}catch(e){message(e.message)}finally{busy=false;paint()}};
paint();if(session)message("Restoring your payment with the same Google account…");restore();
fetch(API+"paid-availability",{cache:"no-store",credentials:"omit"}).then(r=>r.json()).then(s=>{availability=s.episodes||{};ready=!!s.checkoutReady;catalog=s.catalog||{};catalogLoaded=Object.keys(catalog).length>0;const select=$("seriesSelect");select.replaceChildren();for(const [k,d] of Object.entries(catalog)){const o=document.createElement("option");o.value=k;o.textContent=d.title+(d.enabled?"":" · Not available yet");select.append(o)}select.disabled=!catalogLoaded;if(catalogLoaded){changeSeries(Object.hasOwn(catalog,key)?key:Object.keys(catalog)[0],ep,false);}else $("catalogStatus").textContent="Series catalogue is not available. Refresh to try again.";paint();if(!ready&&!person&&!session)message("Stripe sandbox connection is pending.")}).catch(()=>{$("catalogStatus").textContent="Could not load the series catalogue. Refresh to try again.";message("Availability could not be loaded. Please refresh.");});
})();
