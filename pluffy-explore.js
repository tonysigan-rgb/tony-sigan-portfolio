(()=>{
const P=window.PLUFFY,F=window.PLUFFY_FEATURES,$=id=>document.getElementById(id),el=F.el;
if(new URLSearchParams(location.search).get("from")==="web")$("back").href="pluffyminis.html";
const format=at=>new Date(at).toLocaleString("en-MY",{timeZone:"Asia/Kuala_Lumpur",weekday:"short",day:"numeric",month:"short",year:"numeric",hour:"numeric",minute:"2-digit"}),epName=n=>"EP"+String(n).padStart(2,"0");
const web=new URLSearchParams(location.search).get("from")==="web";
if(web)$("albums-link").href="pluffy-albums.html?from=web";
function route(){const k=location.hash.slice(1)||"characters";
 if(k==="notifications"||k==="account"){location.replace("pluffy-"+k+".html"+(web?"?from=web":""));return;}
 const key=["characters","pluffyverse","extras","support"].includes(k)?k:"characters";document.querySelectorAll(".panel").forEach(p=>p.hidden=p.id!==key);document.querySelectorAll(".tabs a").forEach(a=>a.hash==="#"+key?a.setAttribute("aria-current","page"):a.removeAttribute("aria-current"));}
window.addEventListener("hashchange",route);route();
function renderCharacters(){
 const root=$("characters"),profiles=P.seriesProfiles||{};
 for(const [key,profile] of Object.entries(profiles)){
   let row=Array.from(root.querySelectorAll("[data-character-heading]")).find(node=>node.dataset.characterHeading===key);
   let grid=Array.from(root.querySelectorAll("[data-character-cards]")).find(node=>node.dataset.characterCards===key);
   if(!row||!grid){row=el("div",undefined,"row");row.dataset.characterHeading=key;row.style.marginTop="1.1rem";grid=el("div",undefined,"cards");grid.dataset.characterCards=key;root.append(row,grid);}
   row.replaceChildren();const poster=el("img");poster.src=profile.poster||"drama-icon.png";poster.alt="";const info=el("div");info.append(el("h3",profile.title));row.append(poster,info);grid.replaceChildren();
   for(const ch of profile.characters){
     const person=el("article",undefined,"person");
     if(ch.photo){const img=el("img",undefined,"character-portrait");img.alt=ch.name;img.loading="lazy";img.decoding="async";img.addEventListener("error",()=>img.remove(),{once:true});img.src=ch.photo;person.append(img);}
     person.append(el("h3",ch.name),el("p",ch.bio));grid.append(person);
   }
   if(!profile.characters.length)grid.append(el("p","Characters will be announced.","muted"));
 }
}
let charactersReady=false,characterRefresh=null;
function refreshCharacters(){
 if(!charactersReady||document.hidden||location.hash!=="#characters"||characterRefresh)return;
 characterRefresh=P.loadCMS().then(renderCharacters).finally(()=>{characterRefresh=null;});
}
document.addEventListener("visibilitychange",refreshCharacters);
window.addEventListener("pageshow",e=>{if(e.persisted)refreshCharacters();});
window.addEventListener("hashchange",refreshCharacters);
P.whenReady(()=>{renderCharacters();charactersReady=true;});

})();
