/* Identical mobile navigation on every public viewer page. The dock is a body
   sibling so transformed content and scroll containers never move it. */
(()=>{
"use strict";
const page=document.documentElement.dataset.pluffyPage;
const name=location.pathname.split("/").pop().replace(/\.html$/,"");
const web=page==="web"||new URLSearchParams(location.search).get("from")==="web";
const suffix=web?"?from=web":"";
const glyphs={
 home:'<path d="m3 10 9-7 9 7v10H3zM9 20v-6h6v6"/>',
 explore:'<rect x="3" y="3" width="18" height="18" rx="5"/><path d="m15.8 8.2-2.1 5.5-5.5 2.1 2.1-5.5z"/>',
 search:'<circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 5 5"/>',
 profile:'<circle cx="12" cy="8" r="4"/><path d="M4 21v-1a8 8 0 0 1 16 0v1"/>'
};
function active(){
 if(page==="app"&&location.hash==="#/search")return "search";
 if(["pluffy-explore","pluffy-albums","teaser"].includes(name))return "explore";
 if(["pluffy-account","pluffy-login","pluffy-unlock"].includes(name))return "profile";
 return "home";
}
const links=[["home",web?"pluffyminis.html":"app.html#/","Home"],["explore","pluffy-explore.html"+suffix,"Explore"],["search","app.html#/search","Search"],["profile","pluffy-account.html"+suffix,"My Pluffy"]];
function mount(){
 if(document.getElementById("pluffy-mobile-dock"))return;
 const nav=document.createElement("nav");nav.id="pluffy-mobile-dock";nav.className="pluffy-mobile-dock";nav.setAttribute("aria-label","Main navigation");
 for(const [key,href,label] of links){
  const a=document.createElement("a");a.href=href;a.dataset.dockTab=key;
  a.innerHTML='<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">'+glyphs[key]+'</svg><span>'+label+'</span>';
  nav.append(a);
 }
 document.body.append(nav);document.documentElement.classList.add("pluffy-has-dock");
 function sync(){
  for(const a of nav.querySelectorAll("a")){if(a.dataset.dockTab===active())a.setAttribute("aria-current","page");else a.removeAttribute("aria-current");}
 }
 sync();window.addEventListener("hashchange",sync);
}
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",mount,{once:true});else mount();
})();
