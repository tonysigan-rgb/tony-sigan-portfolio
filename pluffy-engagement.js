/* Shared authenticated episode likes + comments. No playback or access changes. */
(()=>{
"use strict";
const heart='<path d="M20.5 4.8a5.5 5.5 0 0 0-7.8 0L12 5.5l-.7-.7a5.5 5.5 0 1 0-7.8 7.8L12 21l8.5-8.4a5.5 5.5 0 0 0 0-7.8Z"/>';
const bubble='<path d="M20.5 11.5a8.5 8.5 0 0 1-8.5 8.5c-1.2 0-2.4-.3-3.5-.8L4 21l1.1-4.5A8.5 8.5 0 1 1 20.5 11.5Z"/>';
const el=(tag,cls,text)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(text!==undefined)n.textContent=text;return n};
const button=(id,label,icon)=>{const b=el("button","eng-action");b.id=id;b.type="button";b.setAttribute("aria-label",label);b.innerHTML='<span class="ic"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round">'+icon+'</svg></span><span>'+label+'</span>';return b};
const count=n=>n>999?(n/1000).toFixed(1)+"K":String(n);
function mount({player,series,episode,available,portrait,closeOthers,showControls,legacyComments}){
 const rail=player.querySelector(".rail");if(!rail)return null;
 const like=button("episodeLike","Like",heart),comment=button("episodeComment","Comments",bubble);
 like.setAttribute("aria-pressed","false");comment.setAttribute("aria-expanded","false");
 rail.prepend(like,comment);
 const panel=el("section","eng-panel");panel.hidden=true;panel.setAttribute("role","dialog");panel.setAttribute("aria-label","Episode comments");
 const head=el("header","eng-head"),title=el("strong",null,"Comments"),close=el("button","eng-close","✕");close.type="button";close.setAttribute("aria-label","Close comments");head.append(title,close);
 const list=el("div","eng-list"),note=el("p","eng-note"),form=el("form","eng-form"),input=el("textarea");input.placeholder="Add a comment…";input.maxLength=300;input.rows=2;input.setAttribute("aria-label","Write a comment");const submit=el("button",null,"Post");submit.type="submit";form.append(input,submit);
 const publicNote=el("small","eng-privacy","Your comment is public under a viewer alias.");
 const legacy=legacyComments?el("button","eng-legacy","Earlier P.S. comments"):null;
 panel.append(head,list,note,form,publicNote);if(legacy){legacy.type="button";panel.append(legacy);legacy.onclick=()=>{hide();legacyComments()}}
 note.setAttribute("role","status");player.append(panel);
 const flash=el("div","eng-heart");flash.setAttribute("aria-hidden","true");flash.innerHTML='<svg viewBox="0 0 24 24">'+heart+'</svg>';player.append(flash);
 const notice=el("div","eng-toast");notice.hidden=true;notice.setAttribute("role","status");player.append(notice);
 let state=null,active=null,version=0,busy=false,last=null,timer,pendingLike=null;
 const key=()=>series+":"+episode();
 function message(text){note.textContent=text;if(panel.hidden){notice.textContent=text;notice.hidden=false;clearTimeout(timer);timer=setTimeout(()=>{notice.hidden=true},2600)}}
 function paint(){like.hidden=comment.hidden=!available();like.disabled=comment.disabled=!available();like.setAttribute("aria-pressed",String(!!state?.liked));like.lastElementChild.textContent=state?count(state.likes):"LIKE";comment.lastElementChild.textContent=state?count(state.count):"COMMENTS";title.textContent="Comments · EP"+String(episode()).padStart(2,"0")+(state?" · "+state.count:"");submit.disabled=busy;
  list.replaceChildren();if(!state){list.append(el("p","eng-empty","Loading comments…"));return}if(!state.comments.length){list.append(el("p","eng-empty","No comments yet. Start the conversation."));return}
  for(const c of state.comments){const row=el("article","eng-row"),name=el("b",null,c.name),body=el("p",null,c.text),foot=el("div","eng-meta"),time=el("span",null,new Date(c.ts).toLocaleDateString());foot.append(time);
   const action=el("button",null,c.mine?"Delete":c.reported?"Reported":"Report");action.type="button";action.disabled=c.reported&&!c.mine;action.onclick=()=>send(c.mine?"delete":"report",{id:c.id});foot.append(action);row.append(name,body,foot);list.append(row)}
 }
 async function send(action,extra={}){if(!available())return;if(busy){if(action==="like")pendingLike=extra.liked;return}const v=version,at=episode();if(!window.PLUFFY_AUTH?.hasSession()){message("Sign in with Google to like or comment.");return}busy=true;paint();try{const d=await window.PLUFFY_AUTH.request("episode-engagement",{series,ep:at,action,...extra});if(v!==version)return;state=d;note.textContent="";if(action==="comment")input.value="";if(action==="report")message("Comment reported.");}catch(e){if(v===version)message(e.message||"Could not connect. Try again.")}finally{if(v===version){busy=false;paint();if(pendingLike!==null){const liked=pendingLike;pendingLike=null;if(state?.liked!==liked)send("like",{liked})}}}}
 function hide(){panel.hidden=true;comment.setAttribute("aria-expanded","false")}
 function open(){if(!available())return;closeOthers?.();panel.hidden=false;comment.setAttribute("aria-expanded","true");showControls?.();paint();send("get")}
 function refresh(){const next=key();if(active===next&&available()===!like.hidden)return;active=next;version++;busy=false;pendingLike=null;state=null;last=null;hide();input.value="";note.textContent="";paint();if(available()&&window.PLUFFY_AUTH?.hasSession())send("get")}
 function animate(){flash.classList.remove("pop");void flash.offsetWidth;flash.classList.add("pop")}
 function doubleTap(e){if(!available()||!portrait()||e.detail===0)return false;const now=Date.now(),prev=last;last={time:now,x:e.clientX,y:e.clientY};if(!prev||now-prev.time>350||Math.hypot(e.clientX-prev.x,e.clientY-prev.y)>45)return false;last=null;if(window.PLUFFY_AUTH?.hasSession()){animate();if(!state?.liked)send("like",{liked:true})}else message("Sign in with Google to like this episode.");return true}
 like.onclick=()=>{if(!state?.liked&&window.PLUFFY_AUTH?.hasSession())animate();send("like",{liked:!state?.liked});showControls?.()};
 comment.onclick=()=>panel.hidden?open():hide();close.onclick=hide;
 form.onsubmit=e=>{e.preventDefault();const text=input.value.trim();if(text)send("comment",{text})};
 player.addEventListener("keydown",e=>{if(e.key==="Escape"&&!panel.hidden){e.stopPropagation();hide();comment.focus()}},true);
 panel.addEventListener("click",e=>e.stopPropagation());refresh();return {refresh,hide,doubleTap,open:()=>!panel.hidden};
}
window.PLUFFY_ENGAGEMENT={mount};
})();
