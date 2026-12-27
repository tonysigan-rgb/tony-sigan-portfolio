/* Creator-selected seasonal decorations. Independent of playback and light/dark mode. */
(() => {
  "use strict";
  const body = document.body;
  if (!body?.dataset.pluffyHoliday) return;
  const root=document.documentElement;
  const api="https://pluffy-studio.tonysigan.workers.dev/api/festive-theme";
  const reduce=window.matchMedia("(prefers-reduced-motion: reduce)");
  let theme="off",decoration=null,busy=false;
  function removeDecoration(){decoration?.remove();decoration=null;}
  function pause(){decoration?.toggleAttribute("data-paused",document.hidden);}
  function render(){
    root.classList.toggle("pluffy-christmas",theme==="christmas");
    root.classList.toggle("pluffy-new-year",theme==="new-year");
    removeDecoration();
    if(theme==="off"||body.dataset.pluffyHoliday!=="browse"||reduce.matches)return;
    const christmas=theme==="christmas";
    decoration=document.createElement("div");
    decoration.className=christmas?"pluffy-snow":"pluffy-snow pluffy-new-year-confetti";
    decoration.setAttribute("aria-hidden","true");
    for(const side of ["left","right"]){
      const rail=document.createElement("div");rail.className="pluffy-snow-rail "+side;
      for(let i=0;i<6;i++){
        const flake=document.createElement("span");flake.className="pluffy-snowflake";
        flake.textContent=christmas?["·","❄","❅"][i%3]:["✦","·","✧"][i%3];
        flake.style.setProperty("--x",(8+(i*19)%65)+"%");
        flake.style.setProperty("--size",(7+(i*3)%8)+"px");
        flake.style.setProperty("--duration",(10+i*2.1)+"s");
        flake.style.setProperty("--delay",(-i*3.2-(side==="right"?2:0))+"s");
        flake.style.setProperty("--drift",(i%2===0?4:-3)+"px");
        rail.appendChild(flake);
      }
      decoration.appendChild(rail);
    }
    body.appendChild(decoration);pause();
  }
  async function check(){
    if(busy)return;busy=true;
    const controller=new AbortController(),timeout=setTimeout(()=>controller.abort(),5000);
    try{
      const response=await fetch(api,{credentials:"omit",cache:"no-store",signal:controller.signal});
      if(!response.ok)return;
      const {theme:next}=await response.json();
      if(!["off","christmas","new-year"].includes(next))return;
      if(next!==theme){theme=next;render();}
    }catch{/* Cosmetic-only; connectivity cannot block browsing or viewing. */}
    finally{clearTimeout(timeout);busy=false;}
  }
  check();
  setInterval(()=>{if(!document.hidden)check();},30000);
  window.addEventListener("pageshow",check);
  document.addEventListener("visibilitychange",()=>{pause();if(!document.hidden)check();});
  if(reduce.addEventListener)reduce.addEventListener("change",render);
  else if(reduce.addListener)reduce.addListener(render);
})();
