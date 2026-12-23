(() => {
 let root,config,tab="watchlist",pinned=false,hovered=false;
 const make=(tag,cls,text)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(text!==undefined)e.textContent=text;return e;};
 const panel=()=>root?.querySelector(".pluffy-library-panel");
 function open(value){if(!root)return;panel().hidden=!value;root.querySelector("button").setAttribute("aria-expanded",String(value));if(value)render();}
 function row(title,href,poster,fallback){const a=make("a","pluffy-library-row");a.href=href;const im=make("img","pluffy-library-thumb");im.src=poster;im.alt="";im.loading="lazy";im.addEventListener("error",()=>{if(fallback&&im.getAttribute("src")!==fallback)im.src=fallback;else im.style.visibility="hidden";});const name=make("span","pluffy-library-title",title);name.setAttribute("data-fit-title","");a.append(im,name);return a;}
 function render(){
  if(!root||panel().hidden)return;
  const list=root.querySelector(".pluffy-library-list"),P=window.PLUFFY,series=config.series;
  root.querySelectorAll("[data-library-tab]").forEach(b=>b.setAttribute("aria-pressed",String(b.dataset.libraryTab===tab)));
  list.replaceChildren();
  if(tab==="watchlist"){for(const key of window.PLUFFY_WATCHLIST.list()){const s=series.find(x=>x.key===key);if(s)list.append(row(s.title,(document.documentElement.dataset.pluffyPage==="app"?"":"app.html")+"#/series/"+s.key,s.poster));}}
  else if(P.seriesHistory){for(const item of P.seriesHistory()){
    const s=series.find(x=>x.key===item.key);if(!s)continue;
    const player=s.player||s.link||"drama.html";
    const href=window.PLUFFY_ACCESS?.episodeURL?.(item.key,item.ep,{app:config.app,at:item.t,play:true})||(player+"?ep="+item.ep+"&at="+item.t+"&play=1"+(config.app?"&app=1":""));
    list.append(row(s.title,href,s.poster));
  }}
  const hasHistory=tab==="history"&&list.children.length>0;
  if(!list.children.length)list.append(make("p","pluffy-library-empty",tab==="watchlist"?"No saved series yet.":"No viewing history yet."));
  const clear=root.querySelector(".pluffy-history-clear");clear.hidden=tab!=="history";clear.disabled=!hasHistory;
  window.pluffyFitTitles?.();
 }
 window.pluffyLibraryMount=(host,series,app=false)=>{
  if(!host)return;if(root===host&&panel()){config={series,app};window.PLUFFY_FEATURES?.badges();render();return;}root=host;config={series,app};pinned=false;hovered=false;root.className="pluffy-library-menu";
  const toggle=make("button","pluffy-library-toggle");toggle.type="button";toggle.setAttribute("aria-label","Watchlist and history");toggle.setAttribute("aria-expanded","false");toggle.setAttribute("aria-controls","pluffy-library-panel");
  toggle.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="5" y="3" width="14" height="12" rx="2"/><path d="M8 7h8M8 11h8M6 18h12M8 21h8"/></svg>';
  const p=make("div","pluffy-library-panel");p.id="pluffy-library-panel";p.hidden=true;p.setAttribute("aria-label","Your library");
  const tabs=make("div","pluffy-library-tabs");
  for(const [key,label] of [["watchlist","Watchlist"],["history","History"]]){const b=make("button","",label);b.type="button";b.dataset.libraryTab=key;b.setAttribute("aria-pressed",String(tab===key));b.addEventListener("click",()=>{tab=key;render();});tabs.append(b);}
  const clear=make("button","pluffy-history-clear","Clear History");clear.type="button";clear.hidden=true;
  clear.addEventListener("click",()=>{
    if(!window.confirm("Clear all viewing history on this device? Saved series and resume positions will be kept."))return;
    if(!window.PLUFFY.clearHistory?.()){window.alert("History could not be cleared. Check browser storage permissions.");return;}
    render();
    tabs.querySelector('[data-library-tab="history"]').focus();
  });
  p.append(tabs,clear,make("div","pluffy-library-list"));
  const icon=(href,label,markup)=>{const a=make("a","pluffy-viewer-icon");a.href=href+(app?"":"?from=web");a.setAttribute("aria-label",label);a.title=label;a.innerHTML=markup;return a;};
  const bell=icon("pluffy-notifications.html","Notifications",'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M18 8a6 6 0 0 0-12 0c0 8-3 8-3 10h18c0-2-3-2-3-10M10 21h4"/></svg>');
  const badge=make("span","pluffy-notification-badge");badge.dataset.releaseBadge="";badge.setAttribute("aria-hidden","true");bell.append(badge);
  const account=icon("pluffy-account.html","Account",'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="7.5" r="3.7"/><path d="M4 21v-1a8 8 0 0 1 16 0v1"/></svg>');
  const support=icon("pluffy-explore.html","Support the Creator",'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20.8 4.8a5.5 5.5 0 0 0-7.8 0L12 5.9l-1.1-1.1a5.5 5.5 0 0 0-7.8 7.8l1.1 1.1L12 21l7.8-7.3 1.1-1.1a5.5 5.5 0 0 0-.1-7.8Z"/></svg>');
  support.href="pluffy-explore.html"+(app?"":"?from=web")+"#support";support.classList.add("pluffy-support-icon");
  root.replaceChildren(toggle,bell,account,support,p);window.PLUFFY_FEATURES?.badges();
  toggle.addEventListener("click",()=>{pinned=!pinned;open(pinned);});
  toggle.addEventListener("pointerenter",e=>{if(e.pointerType==="mouse"){hovered=true;open(true);}});p.addEventListener("pointerenter",e=>{if(e.pointerType==="mouse")hovered=true;});
  root.addEventListener("pointerleave",e=>{if(e.pointerType==="mouse"){hovered=false;if(!pinned&&!root.contains(document.activeElement))open(false);}});for(const icon of [bell,account,support])icon.addEventListener("pointerenter",()=>{if(!pinned){hovered=false;open(false);}});
  root.addEventListener("focusout",e=>{if(!root.contains(e.relatedTarget)&&!hovered&&!pinned)open(false);});
  p.addEventListener("click",e=>{if(e.target.closest("a")){pinned=false;open(false);}});
 };
 document.addEventListener("pointerdown",e=>{if(root&&!root.contains(e.target)){pinned=false;hovered=false;open(false);}});
 document.addEventListener("keydown",e=>{if(e.key==="Escape"&&root&&!panel().hidden){pinned=false;hovered=false;open(false);root.querySelector("button").focus();}});
 window.addEventListener("pluffy-watchlist-change",render);
 window.addEventListener("pluffy-history-change",render);
 window.addEventListener("storage",e=>{if(e.key==="pluffy-progress-v1")render();});
 window.addEventListener("pageshow",render);
 // Mount the same working viewer navigation on every platform page. The home
 // screen may later supply its full catalogue without recreating this menu.
 function mountSharedHeader(){
  const host=document.getElementById("libraryMenu");
  if(!host||!host.closest(".pluffy-global-header"))return;
  const page=document.documentElement.dataset.pluffyPage, params=new URLSearchParams(location.search);
  const app=page==="app"||(page!=="web"&&params.get("from")!=="web"&&(!["player","teaser"].includes(page)||params.get("app")==="1"));
  const brand=document.querySelector("[data-pluffy-home]");
  if(brand)brand.href=app?"app.html#/":"pluffyminis.html";
  const playerBack=document.getElementById("pluffy-player-back");
  if(playerBack&&app)playerBack.href="app.html#/series/ps";
  const catalogue=[
   {key:"ps",title:"P.S. I Think, I Like You",poster:"assets/projects/ps-i-like-you-poster.jpg",player:"drama.html"},
   {key:"i-dont-want-to-live-yet",title:"I Don't Want To Live (Yet)",poster:"assets/projects/i-dont-want-to-live-yet-poster.webp"}
  ];
  if(!root)window.pluffyLibraryMount(host,catalogue,app);
  window.PLUFFY?.whenReady(()=>{
   window.PLUFFY.applyCatalogue?.(catalogue);
   // Main view supplies its own catalogue, which it also uses for episode cards.
   if(!["app","web"].includes(page))window.pluffyLibraryMount(host,catalogue,app);
  });
 }
 if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",mountSharedHeader,{once:true});else mountSharedHeader();
 // Use browser history only for navigation from another pluffyminis page.
 // A directly opened page (or an external referrer) has a real parent link.
 document.addEventListener("click",event=>{
  const back=event.target.closest?.("[data-pluffy-back]");
  if(!back||event.defaultPrevented||event.button!==0||event.metaKey||event.ctrlKey||event.shiftKey||event.altKey)return;
  if(document.documentElement.dataset.pluffyPage==="app")return;
  if(/\/pluffy-albums(?:\.html)?$/.test(location.pathname)&&location.hash&&document.getElementById("album-detail")?.hidden===false){
   event.preventDefault();document.getElementById("all-albums")?.click();return;
  }
  try{
   const prior=new URL(document.referrer);
   const pageName=prior.pathname.split("/").pop().replace(/\.html$/,"");
   const viewer=["app","pluffyminis","pluffy-explore","pluffy-account","pluffy-notifications","pluffy-albums","pluffy-login","pluffy-watch","pluffy-unlock","drama","teaser","privacy","terms"];
   const home=prior.hostname==="pluffyminis.tonysiganlapok.com"&&["/","/index.html"].includes(prior.pathname);
   if(prior.origin===location.origin&&(home||viewer.includes(pageName))&&history.length>1){
    event.preventDefault();history.back();
   }
  }catch(_){}
 });
})();
