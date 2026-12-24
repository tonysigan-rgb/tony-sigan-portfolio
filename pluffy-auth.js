(()=>{"use strict";
 const API="https://pluffy-studio.tonysigan.workers.dev/api/",CLIENT="537130988058-m8nk7l7ed010ioh3lbj83vr1vc40hti1.apps.googleusercontent.com",KEY="pluffy-viewer-session-v1",valid=t=>typeof t==="string"&&/^pv1\.[a-f0-9]{64}\.[a-f0-9]{64}$/.test(t);
 let memory=null,storageOK=true;
 function read(){try{const v=localStorage.getItem(KEY);return valid(v)?v:null}catch{storageOK=false;return memory}}
 function save(t){memory=t;try{if(t)localStorage.setItem(KEY,t);else localStorage.removeItem(KEY);storageOK=true}catch{storageOK=false}}
 function clearIf(t){if(read()===t)save(null)}
 async function request(path,body,token=read()){
  if(!token){const e=new Error("Sign in with Google.");e.status=401;throw e}
  const r=await fetch(API+path,{method:"POST",credentials:"omit",cache:"no-store",headers:{"Content-Type":"application/json","Authorization":"Bearer "+token},body:JSON.stringify(body)});
  const d=await r.json().catch(()=>({}));if(!r.ok){if(r.status===401&&valid(token))clearIf(token);const e=new Error(d.error||"Service unavailable.");e.status=r.status;throw e}if(valid(token)&&body.action!=="logout"&&read()!==token){const e=new Error("Account changed. Refresh to continue.");e.status=409;throw e}return d;
 }
 async function restore(){const t=read();if(!t)return null;try{const d=await request("viewer-session",{action:"status"},t);return read()===t?{email:d.email}:null}catch(e){if(e.status===401)return null;throw e}}
 async function login(credential){const d=await request("viewer-session",{action:"login"},credential);if(!valid(d.session)||typeof d.email!=="string")throw Error("Invalid session response");save(d.session);return {email:d.email,persistent:storageOK}}
 async function logout(){const t=read();save(null);try{window.google?.accounts?.id?.disableAutoSelect()}catch{}if(!t)return true;try{await request("viewer-session",{action:"logout"},t);return true}catch{return false}}
 let googleLoading;
 function getGoogle(){if(window.google?.accounts?.id)return Promise.resolve();if(!googleLoading)googleLoading=new Promise((resolve,reject)=>{const s=document.createElement("script");s.src="https://accounts.google.com/gsi/client";s.async=true;s.onload=resolve;s.onerror=()=>{googleLoading=null;reject(Error("Google sign-in failed to load."))};document.head.append(s)});return googleLoading}
 /* Optional invitation only: never writes to YouTube or gates viewer access. */
 async function welcomeSubscription(person){
  if(!person?.persistent||!person.email||typeof HTMLDialogElement==="undefined")return;
  let seenKey;
  try{
   const digest=await crypto.subtle.digest("SHA-256",new TextEncoder().encode(person.email.trim().toLowerCase()));
   seenKey="pluffy-youtube-welcome-v1:"+Array.from(new Uint8Array(digest),v=>v.toString(16).padStart(2,"0")).join("");
   if(localStorage.getItem(seenKey))return;
  }catch{return;}
  await new Promise(resolve=>{
   const dialog=document.createElement("dialog"),style=document.createElement("style");
   dialog.id="pluffyYoutubeWelcome";
   dialog.setAttribute("aria-labelledby","pluffyYoutubeWelcomeTitle");
   dialog.setAttribute("aria-describedby","pluffyYoutubeWelcomeCopy");
   style.textContent=`
    #pluffyYoutubeWelcome{box-sizing:border-box;position:fixed;inset:0;margin:auto;width:min(360px,calc(100vw - 32px));max-width:none;max-height:calc(100dvh - 32px);padding:26px 22px 18px;border:1px solid #46434b;border-radius:22px;background:#18171c;color:#f8f7fb;text-align:center;font:400 15px/1.5 system-ui,-apple-system,sans-serif;box-shadow:0 24px 90px #0008}
    #pluffyYoutubeWelcome::backdrop{background:rgba(0,0,0,.65);backdrop-filter:blur(4px)}
    #pluffyYoutubeWelcome .pyw-mark{display:grid;place-items:center;width:54px;height:38px;border-radius:12px;background:#f03;color:white;margin:0 auto 16px}
    #pluffyYoutubeWelcome h2{margin:0 0 8px;font:750 22px/1.2 system-ui,-apple-system,sans-serif;color:#fff}
    #pluffyYoutubeWelcome p{margin:0 0 18px;font:400 14px/1.5 system-ui,-apple-system,sans-serif;color:#d3d0d8}
    #pluffyYoutubeWelcome .pyw-sub,#pluffyYoutubeWelcome .pyw-skip{box-sizing:border-box;display:flex;align-items:center;justify-content:center;width:100%;min-height:46px;border-radius:13px;font:700 14px system-ui,-apple-system,sans-serif;text-decoration:none;cursor:pointer}
    #pluffyYoutubeWelcome .pyw-sub{border:1px solid transparent;background:#f03;color:#fff}
    #pluffyYoutubeWelcome .pyw-skip{margin-top:8px;border:1px solid #49464f;background:transparent;color:#f4f2f7}
    #pluffyYoutubeWelcome :focus-visible{outline:2px solid #ffe900;outline-offset:3px}
    #pluffyYoutubeWelcome .pyw-timer{display:block;color:#b3afb9;font:400 12px system-ui,-apple-system,sans-serif;margin:13px 0 0}
    #pluffyYoutubeWelcome .pyw-track{height:3px;background:#3b3942;border-radius:4px;overflow:hidden;margin-top:8px}
    #pluffyYoutubeWelcome .pyw-progress{height:100%;width:100%;background:#ffe900;transform-origin:left;animation:pywCountdown 5s linear forwards}
    @keyframes pywCountdown{to{transform:scaleX(0)}}
    @media(prefers-reduced-motion:reduce){#pluffyYoutubeWelcome .pyw-progress{animation:none}}
   `;
   dialog.innerHTML='<div class="pyw-mark" aria-hidden="true"><svg width="24" height="24" viewBox="0 0 24 24"><path d="M9 5v14l11-7z" fill="currentColor"/></svg></div><h2 id="pluffyYoutubeWelcomeTitle">Welcome to pluffyminis!</h2><p id="pluffyYoutubeWelcomeCopy">Enjoy our stories? Support our channel, <strong>itsmetslFilms</strong>, on YouTube.</p><a class="pyw-sub" href="https://www.youtube.com/@itsmetslFilms?sub_confirmation=1" target="_blank" rel="noopener noreferrer">Subscribe on YouTube</a><button type="button" class="pyw-skip" autofocus>Skip</button><span class="pyw-timer">Continuing in <span>5</span>s</span><div class="pyw-track" aria-hidden="true"><div class="pyw-progress"></div></div>';
   let done=false,timer,interval;
   const finish=()=>{if(done)return;done=true;clearTimeout(timer);clearInterval(interval);if(dialog.open)dialog.close();dialog.remove();style.remove();resolve();};
   dialog.querySelector(".pyw-skip").addEventListener("click",finish);
   dialog.querySelector(".pyw-sub").addEventListener("click",()=>setTimeout(finish,0));
   dialog.addEventListener("cancel",e=>{e.preventDefault();finish();});
   dialog.addEventListener("close",finish);
   try{
    document.head.append(style);document.body.append(dialog);dialog.showModal();
    try{localStorage.setItem(seenKey,"1");}catch{}
    let left=5;
    const count=dialog.querySelector(".pyw-timer span");
    interval=setInterval(()=>{count.textContent=String(Math.max(0,--left));},1000);
    timer=setTimeout(finish,5000);
   }catch{finish();}
  });
 }
 function mount(button,container,onLogin,message){
  button.addEventListener("click",async()=>{button.disabled=true;message("Loading Google sign-in…");try{await getGoogle();container.hidden=false;container.replaceChildren();google.accounts.id.initialize({client_id:CLIENT,auto_select:false,callback:async r=>{message("Verifying your Google account…");try{const p=await login(r.credential);container.hidden=true;button.hidden=true;try{await welcomeSubscription(p)}catch{}await onLogin(p);}catch(e){button.hidden=false;button.disabled=false;message(e.message)}}});google.accounts.id.renderButton(container,{theme:"filled_black",size:"large",text:"signin_with"});button.hidden=true;message("Choose your Google account.")}catch(e){button.disabled=false;message(e.message)}});
 }
 window.PLUFFY_AUTH={request,restore,logout,mount,hasSession:()=>!!read(),key:KEY};
})();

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
 const loginURL=(key,n,opt)=>valid(key,n)?"pluffy-watch.html?"+params(key,n,opt):"app.html#/";
 const watchURL=(key,n,opt)=>valid(key,n)?"pluffy-watch.html?"+params(key,n,opt):"app.html#/";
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
