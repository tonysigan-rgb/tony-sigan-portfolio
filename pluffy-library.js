(() => {
 let root,config,tab="watchlist",pinned=false,hovered=false;
 const make=(tag,cls,text)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(text!==undefined)e.textContent=text;return e;};
 const panel=()=>root?.querySelector(".pluffy-library-panel");
 function open(value){if(!root)return;panel().hidden=!value;root.querySelector("button").setAttribute("aria-expanded",String(value));if(value)render();}
 function row(title,href,poster,fallback){const a=make("a","pluffy-library-row");a.href=href;const im=make("img","pluffy-library-thumb");im.src=poster;im.alt="";im.loading="lazy";im.addEventListener("error",()=>{if(fallback&&im.getAttribute("src")!==fallback)im.src=fallback;else im.style.visibility="hidden";});const name=make("span","pluffy-library-title",title);name.setAttribute("data-fit-title","");a.append(im,name);return a;}
 function render(){
  if(!root||panel().hidden)return;
  const list=root.querySelector(".pluffy-library-list"),P=window.PLUFFY,series=config.series,ps=series.find(s=>s.key==="ps");
  root.querySelectorAll("[data-library-tab]").forEach(b=>b.setAttribute("aria-pressed",String(b.dataset.libraryTab===tab)));
  list.replaceChildren();
  if(tab==="watchlist"){for(const key of window.PLUFFY_WATCHLIST.list()){const s=series.find(x=>x.key===key);if(s)list.append(row(s.title,(config.app?"":"app.html")+"#/series/"+s.key,s.poster));}}
  else if(ps&&P.history){for(const item of P.history()){const n=item.ep,e=P.episodes[n-1];if(!e)continue;const at=item.done?0:Math.max(0,Math.floor(item.t||0));list.append(row(ps.title+" · EP"+String(n).padStart(2,"0"),"drama.html?ep="+n+(at?"&at="+at:"")+"&play=1"+(config.app?"&app=1":""),P.thumbUrl(n),ps.poster));}}
  const hasHistory=tab==="history"&&list.children.length>0;
  if(!list.children.length)list.append(make("p","pluffy-library-empty",tab==="watchlist"?"No saved series yet.":"No viewing history yet."));
  const clear=root.querySelector(".pluffy-history-clear");clear.hidden=tab!=="history";clear.disabled=!hasHistory;
  window.pluffyFitTitles?.();
 }
 window.pluffyLibraryMount=(host,series,app=false)=>{
  if(!host)return;root=host;config={series,app};pinned=false;hovered=false;root.className="pluffy-library-menu";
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
  p.append(tabs,clear,make("div","pluffy-library-list"));root.replaceChildren(toggle,p);
  toggle.addEventListener("click",()=>{pinned=!pinned;open(pinned);});
  root.addEventListener("pointerenter",e=>{if(e.pointerType==="mouse"){hovered=true;open(true);}});
  root.addEventListener("pointerleave",e=>{if(e.pointerType==="mouse"){hovered=false;if(!pinned&&!root.contains(document.activeElement))open(false);}});
  root.addEventListener("focusout",e=>{if(!root.contains(e.relatedTarget)&&!hovered&&!pinned)open(false);});
  p.addEventListener("click",e=>{if(e.target.closest("a")){pinned=false;open(false);}});
 };
 document.addEventListener("pointerdown",e=>{if(root&&!root.contains(e.target)){pinned=false;hovered=false;open(false);}});
 document.addEventListener("keydown",e=>{if(e.key==="Escape"&&root&&!panel().hidden){pinned=false;hovered=false;open(false);root.querySelector("button").focus();}});
 window.addEventListener("pluffy-watchlist-change",render);
 window.addEventListener("pluffy-history-change",render);
 window.addEventListener("storage",e=>{if(e.key==="pluffy-progress-v1")render();});
 window.addEventListener("pageshow",render);
})();