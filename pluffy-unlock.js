(()=>{"use strict";
const API="https://pluffy-studio.tonysigan.workers.dev/api/",CLIENT="537130988058-m8nk7l7ed010ioh3lbj83vr1vc40hti1.apps.googleusercontent.com",$=id=>document.getElementById(id),q=new URLSearchParams(location.search);
let ep=Number(q.get("ep")),token=null,ready=false,grants={series:false,episodes:[]},busy=false,availability={},session=q.get("session_id");
if(!(Number.isInteger(ep)&&ep>=9&&ep<=40))ep=9;
if(session&&!/^cs_test_[A-Za-z0-9_]{10,180}$/.test(session))session=null;
if(session){try{sessionStorage.setItem("pluffy-test-checkout-return",session)}catch{}}
else{try{session=sessionStorage.getItem("pluffy-test-checkout-return")}catch{}}
for(let n=9;n<=40;n++){const o=document.createElement("option");o.value=String(n);o.textContent="Episode "+n;$("episode").append(o)}$("episode").value=String(ep);
const message=s=>$("purchaseStatus").textContent=s,owned=()=>grants.series||grants.episodes.includes(ep);
function paint(){
 $("episodeTitle").textContent="Episode "+ep;
 const item=availability[ep];$("epAvailability").textContent=item?.released?"Episode "+ep+" · Released":item?.uploaded?"Episode "+ep+" · Upcoming":"Episode "+ep+" · Coming soon";
 $("buyEpisode").disabled=!token||!ready||busy||owned();$("buySeries").disabled=!token||!ready||busy||grants.series;
 $("buyEpisode").textContent=owned()?"Test unlocked":"Test episode unlock";$("buySeries").textContent=grants.series?"Test series unlocked":"Test series unlock";
 $("unlocked").textContent=grants.series?"Sandbox full series pass unlocked (EP09–40).":grants.episodes.length?"Sandbox unlocked: "+grants.episodes.map(n=>"EP"+String(n).padStart(2,"0")).join(", "):token?"No test purchases yet.":"";
 $("preview").hidden=!token||!ready||!owned();$("preview").disabled=busy;$("refresh").disabled=busy;
}
async function req(body){const r=await fetch(API+"payments",{method:"POST",credentials:"omit",headers:{"Content-Type":"application/json","Authorization":"Bearer "+token},body:JSON.stringify(body)});const data=await r.json().catch(()=>({}));if(!r.ok)throw Error(data.error||"Service unavailable.");return data;}
async function status(){const s=await req({action:"status"});grants={series:!!s.series,episodes:s.episodes||[]};ready=!!s.checkoutReady;paint();}
async function refresh(){if(!token||busy)return;busy=true;paint();try{await status();if(session&&ready){const s=await req({action:"confirm",session});grants={series:!!s.series,episodes:s.episodes||[]};session=null;try{sessionStorage.removeItem("pluffy-test-checkout-return")}catch{}const u=new URL(location.href);u.searchParams.delete("session_id");history.replaceState(null,"",u);message("Test payment verified. Your sandbox purchase has been unlocked!");}else{message(ready?"Your sandbox purchases are up to date.":"Stripe sandbox setup is pending. Checkout is not available yet.");}}catch(e){message(e.message)}finally{busy=false;paint()}}
$("episode").onchange=()=>{ep=Number($("episode").value);$("testPlayer").pause();$("testPlayer").removeAttribute("src");$("testPlayer").hidden=true;const u=new URL(location.href);u.searchParams.set("ep",ep);history.replaceState(null,"",u);paint()};
$("signIn").onclick=()=>{const b=$("signIn");b.disabled=true;message("Loading Google sign-in…");const s=document.createElement("script");s.src="https://accounts.google.com/gsi/client";s.async=true;s.onload=()=>{try{google.accounts.id.initialize({client_id:CLIENT,callback:async r=>{token=r.credential;$("signinNote").textContent="Signed in for this session.";$("googleButton").hidden=true;$("refresh").hidden=false;await refresh()}});google.accounts.id.renderButton($("googleButton"),{theme:"filled_black",size:"large",text:"signin_with"});b.hidden=true;message("Choose your Google account.")}catch{message("Google sign-in is unavailable.");b.disabled=false}};s.onerror=()=>{message("Google sign-in failed to load.");b.disabled=false};document.head.append(s)};
$("refresh").onclick=refresh;
async function checkout(plan){if(!token||!ready||busy)return;busy=true;paint();message("Opening Stripe sandbox checkout…");try{const s=await req({action:"checkout",plan,ep});const u=new URL(s.url);if(u.protocol!=="https:"||u.hostname!=="checkout.stripe.com")throw Error("Unexpected checkout URL");location.assign(u.href);}catch(e){message(e.message);busy=false;paint()}}
$("buyEpisode").onclick=()=>checkout("episode");$("buySeries").onclick=()=>checkout("series");
$("preview").onclick=async()=>{busy=true;paint();try{const s=await req({action:"preview",ep});const v=$("testPlayer");v.hidden=false;v.src=s.url;message("Playing dedicated sandbox sample, not a premium episode.");await v.play().catch(()=>{});}catch(e){message(e.message)}finally{busy=false;paint()}};
paint();if(session)message("Sign in with the same Google account to verify your test payment.");
fetch(API+"paid-availability",{cache:"no-store",credentials:"omit"}).then(r=>r.json()).then(s=>{availability=s.episodes||{};ready=!!s.checkoutReady;paint();if(!ready&&!token&&!session)message("Stripe sandbox connection is pending.")}).catch(()=>message("Availability could not be loaded. Please refresh."));
})();