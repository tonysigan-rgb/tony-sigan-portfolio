(()=>{"use strict";
const API="https://pluffy-studio.tonysigan.workers.dev/api/",A=window.PLUFFY_AUTH,$=id=>document.getElementById(id),q=new URLSearchParams(location.search);
let ep=Number(q.get("ep")),person=null,verified=false,ready=false,grants={series:false,episodes:[],pending:null},busy=false,availability={},session=q.get("session_id");
if(!(Number.isInteger(ep)&&ep>=9&&ep<=40))ep=9;
if(session&&!/^cs_test_[A-Za-z0-9_]{10,180}$/.test(session))session=null;
if(session){try{sessionStorage.setItem("pluffy-test-checkout-return",session)}catch{}}
else{try{session=sessionStorage.getItem("pluffy-test-checkout-return")}catch{}}
for(let n=9;n<=40;n++){const o=document.createElement("option");o.value=String(n);o.textContent="Episode "+n;$("episode").append(o)}$("episode").value=String(ep);
const message=s=>$("purchaseStatus").textContent=s,owned=()=>grants.series||grants.episodes.includes(ep);
function paint(){
 $("episodeTitle").textContent="Episode "+ep;
 const item=availability[ep];$("epAvailability").textContent=item?.released?"Episode "+ep+" · Released":item?.uploaded?"Episode "+ep+" · Upcoming":"Episode "+ep+" · Coming soon";
 $("buyEpisode").disabled=!person||!verified||!ready||busy||owned();$("buySeries").disabled=!person||!verified||!ready||busy||grants.series;
 $("buyEpisode").textContent=owned()?"Test unlocked":"Test episode unlock";$("buySeries").textContent=grants.series?"Test series unlocked":"Test series unlock";
 $("unlocked").textContent=grants.series?"Sandbox full series pass unlocked (EP09–40).":grants.episodes.length?"Sandbox unlocked: "+grants.episodes.map(n=>"EP"+String(n).padStart(2,"0")).join(", "):person?"No test purchases yet.":"";
 $("preview").hidden=!person||!verified||!ready||!owned();$("preview").disabled=busy;$("refresh").disabled=busy;$("cancelPending").disabled=busy;
 $("cancelPending").hidden=!person||!grants.pending;
 $("pendingStatus").textContent=grants.pending?"Pending checkout: "+(grants.pending.plan==="series"?"Full series pass":"Episode "+grants.pending.ep)+". Resume the same purchase or cancel it before choosing another.":"";
 $("upgradeNote").hidden=!grants.episodes.length||grants.series;
 $("linkedEmail").textContent=person?.email?"Checkout email: "+person.email:"Sign in to purchase.";
 $("signIn").hidden=!!person;$("refresh").hidden=!person;$("signOut").hidden=!person;
}
async function req(body){return A.request("payments",body);}
function apply(s){grants={series:!!s.series,episodes:s.episodes||[],pending:s.pending||null};ready=!!s.checkoutReady;verified=true;paint();}
async function status(){const s=await req({action:"status"});apply(s);}
function guest(){person=null;verified=false;grants={series:false,episodes:[],pending:null};$("signinNote").textContent="Sign in once with Google. Purchases use the same account as My account.";$("googleButton").hidden=true;$("signIn").disabled=false;const v=$("testPlayer");v.pause();v.removeAttribute("src");v.hidden=true;paint();}
async function connect(p){person=p;verified=false;$("signinNote").textContent="Signed in as "+p.email+". Your purchases and checkout use this verified account.";$("googleButton").hidden=true;paint();await refresh();}
async function restore(){try{const p=await A.restore();if(p)await connect(p);else guest()}catch{guest();message("Could not verify your saved session. Refresh to retry.");}}
async function refresh(){if(!person||busy)return;busy=true;verified=false;paint();try{await status();if(session&&ready){const s=await req({action:"confirm",session});apply(s);session=null;try{sessionStorage.removeItem("pluffy-test-checkout-return")}catch{}const u=new URL(location.href);u.searchParams.delete("session_id");history.replaceState(null,"",u);message("Test payment verified. Your sandbox purchase has been unlocked!");}else{message(ready?"Your sandbox purchases are up to date.":"Stripe sandbox setup is pending. Checkout is not available yet.");}}catch(e){if(e.status===401)guest();message(e.message)}finally{busy=false;paint()}}
$("episode").onchange=()=>{ep=Number($("episode").value);$("testPlayer").pause();$("testPlayer").removeAttribute("src");$("testPlayer").hidden=true;const u=new URL(location.href);u.searchParams.set("ep",ep);history.replaceState(null,"",u);paint()};
A.mount($("signIn"),$("googleButton"),connect,message);
$("signOut").onclick=async()=>{guest();const ok=await A.logout();message(ok?"Signed out on this browser. Purchases are saved to your account.":"Signed out locally. Server sign-out could not be reached.");};
window.addEventListener("storage",e=>{if(e.key===A.key||e.key===null){if(!A.hasSession()){guest();message("Signed out.");}else restore();}});
window.addEventListener("pageshow",e=>{if(e.persisted)restore();});
$("cancelPending").onclick=async()=>{if(!person||busy)return;busy=true;paint();try{const s=await req({action:"cancel"});apply(s);message(s.result==="paid"?"The payment was already completed. Your purchase was restored.":"Pending checkout cancelled. You can choose another purchase.");}catch(e){if(e.status===401)guest();message(e.message)}finally{busy=false;paint()}};
$("refresh").onclick=refresh;
async function checkout(plan){if(!person||!verified||!ready||busy)return;busy=true;paint();message("Opening Stripe sandbox checkout…");try{const s=await req({action:"checkout",plan,ep});const u=new URL(s.url);if(u.protocol!=="https:"||u.hostname!=="checkout.stripe.com")throw Error("Unexpected checkout URL");location.assign(u.href);}catch(e){if(e.status===401)guest();else {try{await status()}catch{verified=false}}message(e.message);busy=false;paint()}}
$("buyEpisode").onclick=()=>checkout("episode");$("buySeries").onclick=()=>checkout("series");
$("preview").onclick=async()=>{busy=true;paint();try{const s=await req({action:"preview",ep});const v=$("testPlayer");v.hidden=false;v.src=s.url;message("Playing dedicated sandbox sample, not a premium episode.");await v.play().catch(()=>{});}catch(e){message(e.message)}finally{busy=false;paint()}};
paint();if(session)message("Restoring your payment with the same Google account…");restore();
fetch(API+"paid-availability",{cache:"no-store",credentials:"omit"}).then(r=>r.json()).then(s=>{availability=s.episodes||{};ready=!!s.checkoutReady;paint();if(!ready&&!person&&!session)message("Stripe sandbox connection is pending.")}).catch(()=>message("Availability could not be loaded. Please refresh."));
})();