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
 function mount(button,container,onLogin,message){
  button.addEventListener("click",async()=>{button.disabled=true;message("Loading Google sign-in…");try{await getGoogle();container.hidden=false;container.replaceChildren();google.accounts.id.initialize({client_id:CLIENT,auto_select:false,callback:async r=>{message("Verifying your Google account…");try{const p=await login(r.credential);container.hidden=true;button.hidden=true;await onLogin(p);}catch(e){button.hidden=false;button.disabled=false;message(e.message)}}});google.accounts.id.renderButton(container,{theme:"filled_black",size:"large",text:"signin_with"});button.hidden=true;message("Choose your Google account.")}catch(e){button.disabled=false;message(e.message)}});
 }
 window.PLUFFY_AUTH={request,restore,logout,mount,hasSession:()=>!!read(),key:KEY};
})();