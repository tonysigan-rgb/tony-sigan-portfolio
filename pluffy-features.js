(() => {
 const API="https://pluffy-studio.tonysigan.workers.dev/api/";
 const read=(k,d)=>{try{return JSON.parse(localStorage.getItem(k)||"null")??d}catch{return d}};
 const write=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v));return true}catch{return false}};
 const el=(tag,text,cls)=>{const n=document.createElement(tag);if(text!==undefined)n.textContent=text;if(cls)n.className=cls;return n};
 async function request(path,body,token){const r=await fetch(API+path,{method:"POST",credentials:"omit",headers:{"Content-Type":"application/json",...(token?{"Authorization":"Bearer "+token}:{})},body:JSON.stringify(body)});let d;try{d=await r.json()}catch{throw Error("Service unavailable. Try again later.")}if(!r.ok)throw Error(d.error||"Service unavailable");return d}
 const reactions=[["love","❤️","Love"],["cry","😭","Emotional"],["laugh","😂","Funny"],["heart-eyes","😍","Adore"]];
 let generation=0;
 function react(host,ep,available=true){
  if(!host)return;const version=++generation;host.replaceChildren();host.hidden=!available;if(!available)return;
  const title=el("h3","How did this episode make you feel?"),bar=el("div",undefined,"pluffy-reaction-buttons"),status=el("p","Choose one reaction. Tap again to remove.","pluffy-reaction-status");status.setAttribute("role","status");
  let id=read("pluffy-reaction-id",null),chosen=null,busy=false;const buttons=[];
  const paint=()=>buttons.forEach((b,i)=>{b.setAttribute("aria-pressed",String(reactions[i][0]===chosen));b.disabled=busy});
  async function send(value){if(busy)return;busy=true;paint();try{
   if(!id){id=Array.from(crypto.getRandomValues(new Uint8Array(16)),x=>x.toString(16).padStart(2,"0")).join("");if(!write("pluffy-reaction-id",id))throw Error("Browser storage unavailable.")}
   const r=await request("reactions",{id,ep,reaction:value});if(version!==generation)return;chosen=r.reaction;status.textContent=value==="get"?"Choose one reaction. Tap again to remove.":chosen?"Reaction saved.":"Reaction removed.";
  }catch(e){if(version===generation)status.textContent=e.message}finally{if(version===generation){busy=false;paint()}}}
  for(const [key,emoji,label] of reactions){const b=el("button",emoji);b.type="button";b.title=label;b.setAttribute("aria-label",label);b.addEventListener("click",()=>send(chosen===key?null:key));buttons.push(b);bar.append(b)}
  host.append(title,bar,status);paint();if(id)send("get")
 }
 const nk="pluffy-release-alerts-v1", releases=()=>window.PLUFFY.episodes.flatMap((e,i)=>e.uploaded&&window.PLUFFY.releaseAt(e)<=Date.now()?[i+1]:[]);
 function scan(){if(!window.PLUFFY?.checked)return;const current=releases(),old=read(nk,null);if(!old){write(nk,{seen:current,unread:[],enabled:false});return}
 const fresh=current.filter(n=>!old.seen.includes(n));if(!fresh.length)return;
 if(!write(nk,{...old,seen:[...new Set([...old.seen,...current])],unread:[...new Set([...fresh,...old.unread])]}))return;
 if(old.enabled&&typeof Notification!=="undefined"&&Notification.permission==="granted"){try{const n=new Notification("New on pluffyminis",{body:"P.S. I Think, I Like You · "+fresh.map(x=>"EP"+String(x).padStart(2,"0")).join(", "),icon:"drama-icon.png"});n.onclick=()=>{window.focus();location.href="drama.html?ep="+fresh.at(-1)}}catch{}}
 }
 const count=()=>read(nk,{unread:[]}).unread.length;
 function badges(){document.querySelectorAll("[data-release-badge]").forEach(n=>{const c=count();n.textContent=c?(n.classList.contains("pluffy-notification-badge")?(c>99?"99+":String(c)):" ("+c+")"):"";if(n.classList.contains("pluffy-notification-badge"))n.parentElement.setAttribute("aria-label",c?"Notifications, "+c+" unread":"Notifications")})}
 window.PLUFFY_FEATURES={request,read,write,el,react,releases,scan,count,badges,notificationKey:nk};
 window.PLUFFY?.whenReady(()=>{scan();badges();document.addEventListener("visibilitychange",()=>{if(!document.hidden){scan();badges()}});window.addEventListener("pageshow",badges);window.addEventListener("storage",e=>{if(e.key===nk)badges()});});
})();
