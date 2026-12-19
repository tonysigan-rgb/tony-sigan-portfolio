(()=>{"use strict";
const API="https://pluffy-studio.tonysigan.workers.dev/api/albums",safeAlbum=id=>typeof id==="string"&&/^a-[a-f0-9]{32}$/.test(id),safePhoto=url=>typeof url==="string"&&/^https:\/\/pluffy-studio\.tonysigan\.workers\.dev\/api\/media\/m-[a-f0-9]{32}$/.test(url);
const make=(tag,cls,text)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(text!==undefined)n.textContent=text;return n;};
let cached=null,fetched=0,pending=null;
async function albums(){if(cached&&Date.now()-fetched<15000)return cached;if(pending)return pending;pending=(async()=>{const r=await fetch(API,{cache:"no-store",credentials:"omit",signal:AbortSignal.timeout(8000)});if(!r.ok)throw Error("Albums unavailable");const data=await r.json();if(!Array.isArray(data))throw Error("Albums unavailable");cached={visible:r.headers.get("X-Pluffy-Albums-Visible")==="1",items:data.filter(a=>a&&safeAlbum(a.id)&&typeof a.title==="string"&&Array.isArray(a.photos)&&safePhoto(a.photos[0]))};fetched=Date.now();return cached;})().finally(()=>pending=null);return pending;}
async function mount(root,{web=false}={}){if(!root)return;root.hidden=true;const token=Symbol();root._albumMount=token;const link="pluffy-albums.html"+(web?"?from=web":"");
 const head=make("div","album-carousel-heading"),title=make("h2",null,"Albums"),actions=make("div","album-carousel-actions"),all=make("a","album-carousel-all","View all"),prev=make("button","album-carousel-arrow","‹"),next=make("button","album-carousel-arrow","›"),track=make("div","album-carousel-track"),status=make("p","album-carousel-status","Loading albums…");
 all.href=link;for(const [b,label] of [[prev,"Previous albums"],[next,"Next albums"]]){b.type="button";b.setAttribute("aria-label",label);b.hidden=true;}actions.append(prev,next,all);head.append(title,actions);root.replaceChildren(head,status,track);track.setAttribute("aria-label","Published albums");
 const sync=()=>{prev.hidden=next.hidden=track.scrollWidth<=track.clientWidth+2;prev.disabled=track.scrollLeft<=2;next.disabled=track.scrollLeft+track.clientWidth>=track.scrollWidth-2;};
 prev.addEventListener("click",()=>track.scrollBy({left:-Math.max(180,track.clientWidth*.8),behavior:"smooth"}));next.addEventListener("click",()=>track.scrollBy({left:Math.max(180,track.clientWidth*.8),behavior:"smooth"}));track.addEventListener("scroll",sync,{passive:true});
 try{const {visible,items:list}=await albums();if(root._albumMount!==token||!root.isConnected)return;if(!visible){root.replaceChildren();return;}root.hidden=false;status.textContent=list.length?"":"New albums will appear here when published.";status.hidden=!!list.length;
  for(const a of list){const card=make("a","album-carousel-card"),img=make("img"),name=make("strong",null,a.title.slice(0,160)),meta=make("span",null,a.photos.length+" photo"+(a.photos.length===1?"":"s"));card.href=link+"#"+a.id;img.src=a.photos[0];img.alt="";img.loading="lazy";img.decoding="async";card.append(img,name,meta);track.append(card);}requestAnimationFrame(sync);
  if(typeof ResizeObserver==="function"){const observer=new ResizeObserver(()=>{if(!root.isConnected){observer.disconnect();return;}sync();});observer.observe(track);}
 }catch{if(root._albumMount===token&&root.isConnected){root.hidden=true;root.replaceChildren();}}
}
async function applyLinks(scope=document){const links=[...scope.querySelectorAll("[data-album-link]")];if(!links.length)return;try{const {visible}=await albums();for(const link of links)if(link.isConnected)link.hidden=!visible;}catch{for(const link of links)if(link.isConnected)link.hidden=true;}}
function refresh(){fetched=0;applyLinks();for(const root of document.querySelectorAll("#home-album-carousel,#web-album-carousel"))mount(root,{web:root.id==="web-album-carousel"});}
document.addEventListener("visibilitychange",()=>{if(!document.hidden)refresh();});
window.addEventListener("pageshow",e=>{if(e.persisted)refresh();});
window.PLUFFY_ALBUM_CAROUSEL={mount,applyLinks};
})();
