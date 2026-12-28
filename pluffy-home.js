/* Responsive catalogue home. Playback is always routed through the existing access helper. */
(()=>{
"use strict";
const P=()=>window.PLUFFY, A=()=>window.PLUFFY_ACCESS, W=()=>window.PLUFFY_WATCHLIST;
const esc=value=>String(value??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const icons={
 play:'<path d="M8 4.5 20 12 8 19.5Z" fill="currentColor" stroke="none"/>',
 home:'<path d="m3 10 9-7 9 7v10H3zM9 20v-6h6v6"/>',
 explore:'<rect x="3" y="3" width="18" height="18" rx="5"/><path d="m15.8 8.2-2.1 5.5-5.5 2.1 2.1-5.5z"/>',
 search:'<circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 5 5"/>',
 profile:'<circle cx="12" cy="8" r="4"/><path d="M4 21v-1a8 8 0 0 1 16 0v1"/>',
 info:'<circle cx="12" cy="12" r="9"/><path d="M12 11v6m0-10h.01"/>',
 more:'<path d="M12 5h.01M12 12h.01M12 19h.01" stroke-width="3.5"/>'
};
const icon=name=>'<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">'+icons[name]+'</svg>';
const details=(key,app)=> (app?"":"app.html")+"#/series/"+encodeURIComponent(key);
const released=(key,n)=>key==="ps"?P().episodeDisplayStatus(n-1)?.out===true:P().seriesEpisodes?.[key]?.[n]?.released===true;
function first(s){
 if(s.key==="ps")return (P().episodes||[]).findIndex((_,i)=>released(s.key,i+1))+1||null;
 return Object.keys(P().seriesEpisodes?.[s.key]||{}).map(Number).sort((a,b)=>a-b).find(n=>released(s.key,n))||null;
}
function watch(key,n,app,at){return A()?.episodeURL(key,n,{app,play:true,paid:P().isPremium(key,n),...(Number.isFinite(at)?{at}:{})})||details(key,app);}
function progress(item){
 let p=null;
 if(item.key==="ps")p=P().progressOf(item.ep);
 else try{const v=JSON.parse(localStorage.getItem("pluffy-series-progress-v1")||"{}")[item.key];if(v?.ep===item.ep)p=v;}catch{}
 const duration=Number(p?.dur),time=Number(item.t);
 return duration>0&&Number.isFinite(time)?Math.min(100,Math.max(0,time/duration*100)):0;
}
const SLIDE_INTERVAL=3000;
let featuredKey="",stopRotation=null,rotationPaused=!!window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
function nextFeatured(series,key){const i=series.findIndex(s=>s.key===key);return series.length?series[(i+1)%series.length].key:"";}
function hero(series,app){
 const s=series.find(x=>x.key===featuredKey)||series.find(x=>first(x))||series[0];
 if(!s)return "";
 featuredKey=s.key;
 const artwork=s.featuredPoster||s.poster;
 const n=first(s),status=P().seriesReleaseBadge(s.key),url=n?watch(s.key,n,app):details(s.key,app),saved=W().has(s.key);
 return `<article class="ph-feature" aria-label="Featured series">
 <img class="ph-feature-bg" src="${esc(artwork)}" alt="" aria-hidden="true">
 <img class="ph-feature-art" src="${esc(artwork)}" alt="${esc(s.title)} poster" fetchpriority="high">
 <div class="ph-feature-shade"></div><div class="ph-feature-copy">
 <span class="ph-original">PLUFFYMINIS ORIGINAL</span><h1><a href="${details(s.key,app)}">${esc(s.title)}</a></h1>
 <p class="ph-tags">${esc(s.category??s.tags?.join(" · ")??"Original series")}</p>
 <span class="ph-release${status.live?" ph-out":""}">${esc(status.label)}</span>
 <div class="ph-actions"><a class="ph-play" href="${esc(url)}">${icon("play")}${n?"Play Show":"View Series"}</a><button type="button" class="ph-list" data-watch="${esc(s.key)}" aria-pressed="${saved}" aria-label="${saved?"Remove from":"Add to"} My List">${saved?"✓ My List":"+ My List"}</button></div>
 </div></article>
 <div class="ph-dots" role="group" aria-label="Choose featured series">${series.map(x=>`<button type="button" data-ph-feature="${esc(x.key)}" aria-label="Feature ${esc(x.title)}" aria-pressed="${x.key===s.key}"></button>`).join("")}${series.length>1?`<button type="button" class="ph-slide-toggle" data-ph-toggle aria-label="${rotationPaused?"Start":"Pause"} automatic slideshow" title="${rotationPaused?"Start":"Pause"} slideshow">${rotationPaused?"▶":"Ⅱ"}</button>`:""}</div>`;
}
function history(series,app){
 const rows=(P().seriesHistory?.()||[]).flatMap(item=>{
  const s=series.find(x=>x.key===item.key);if(!s||!released(item.key,item.ep))return [];
  const pct=progress(item);
  return [`<article class="ph-resume"><a class="ph-resume-art" href="${esc(watch(item.key,item.ep,app,item.t))}" aria-label="Continue ${esc(s.title)}, episode ${item.ep}"><img src="${esc(s.poster)}" alt="" loading="lazy"><span class="ph-resume-play">${icon("play")}</span><span class="ph-episode">EP ${String(item.ep).padStart(2,"0")}</span></a><div class="ph-progress" role="progressbar" aria-label="Episode progress" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${Math.round(pct)}"><i style="width:${pct}%"></i></div><div class="ph-resume-bottom"><span>${esc(s.title)}</span><a href="${details(s.key,app)}" aria-label="Series information">${icon("info")}</a></div></article>`];
 });
 return rows.length?`<section class="ph-section ph-continue"><h2>Continue Watching</h2><div class="ph-rail">${rows.join("")}</div></section>`:"";
}
const searchMarkup=(series,app)=>`<section id="ph-search" class="ph-search" hidden aria-labelledby="ph-search-title"><h2 id="ph-search-title">Search series</h2><input type="search" placeholder="Search by title or genre" aria-label="Search by title or genre"><div class="ph-rail ph-search-results">${series.map(s=>`<a data-ph-search-item data-ph-query="${esc([s.title,s.category,...(s.tags||[]),s.universe].join(" ").toLowerCase())}" href="${details(s.key,app)}"><img src="${esc(s.poster)}" alt="" loading="lazy"><strong>${esc(s.title)}</strong></a>`).join("")}</div><p data-ph-no-results hidden>No matching series.</p></section>`;
const nav=app=>`<nav class="ph-nav" aria-label="Main navigation"><a href="${app?"app.html#/":"#top"}" aria-current="page">${icon("home")}<span>Home</span></a><a href="pluffy-explore.html${app?"":"?from=web"}">${icon("explore")}<span>Explore</span></a><button type="button" data-ph-search aria-controls="ph-search" aria-expanded="false">${icon("search")}<span>Search</span></button><a href="pluffy-account.html${app?"":"?from=web"}">${icon("profile")}<span>My Pluffy</span></a></nav>`;
function bind(root,series,app){
 const host=root.querySelector("[data-ph-feature-host]");
 stopRotation?.();stopRotation=null;
 if(host){
   host.innerHTML=hero(series,app);
   let timer=null,hovered=false,touching=false;
   const show=()=>{host.innerHTML=hero(series,app);};
   const clear=()=>{if(timer!==null)clearInterval(timer);timer=null;};
   const tick=()=>{
     if(!host.isConnected){clear();return;}
     const rect=host.getBoundingClientRect();
     if(rotationPaused||document.hidden||hovered||touching||host.querySelector(":focus-visible")||rect.bottom<=0||rect.top>=window.innerHeight)return;
     featuredKey=nextFeatured(series,featuredKey);show();
   };
   const schedule=()=>{clear();if(series.length>1&&!rotationPaused)timer=setInterval(tick,SLIDE_INTERVAL);};
   const onClick=e=>{
     const dot=e.target.closest("[data-ph-feature]"),toggle=e.target.closest("[data-ph-toggle]");
     if(dot){featuredKey=dot.dataset.phFeature;const keyboard=e.detail===0;show();if(keyboard)host.querySelector('[data-ph-feature][aria-pressed="true"]')?.focus({preventScroll:true});schedule();}
     if(toggle){const keyboard=e.detail===0;rotationPaused=!rotationPaused;show();if(keyboard)host.querySelector("[data-ph-toggle]")?.focus({preventScroll:true});schedule();}
   };
   const enter=e=>{if(e.pointerType==="mouse")hovered=true;},leave=()=>{hovered=false;touching=false;},down=()=>{touching=true;},up=()=>{touching=false;};
   host.addEventListener("click",onClick);host.addEventListener("pointerenter",enter);host.addEventListener("pointerleave",leave);host.addEventListener("pointerdown",down);host.addEventListener("pointerup",up);host.addEventListener("pointercancel",up);
   stopRotation=()=>{clear();host.removeEventListener("click",onClick);host.removeEventListener("pointerenter",enter);host.removeEventListener("pointerleave",leave);host.removeEventListener("pointerdown",down);host.removeEventListener("pointerup",up);host.removeEventListener("pointercancel",up);};
   schedule();
 }
 const cont=root.querySelector("[data-ph-resume-host]");
 if(cont)cont.innerHTML=history(series,app);
 const search=root.querySelector("#ph-search"),button=root.querySelector("[data-ph-search]");
 if(button&&search){button.addEventListener("click",()=>{search.hidden=!search.hidden;button.setAttribute("aria-expanded",String(!search.hidden));if(!search.hidden){search.scrollIntoView({block:"center"});search.querySelector("input").focus({preventScroll:true});}});search.querySelector("input").addEventListener("input",e=>{let count=0;const q=e.target.value.trim().toLowerCase();search.querySelectorAll("[data-ph-search-item]").forEach(a=>{a.hidden=!a.dataset.phQuery.includes(q);if(!a.hidden)count++;});search.querySelector("[data-ph-no-results]").hidden=!!count;});}
}
window.PLUFFY_HOME={hero,history,searchMarkup,nav,bind,first,released,progress,nextFeatured,SLIDE_INTERVAL};
})();
