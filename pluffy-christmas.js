/* Creator-selected seasonal decorations. Independent of playback and light/dark mode. */
(() => {
  "use strict";
  const body=document.body;
  if(!body?.dataset.pluffyHoliday)return;
  const root=document.documentElement;
  const api="https://pluffy-studio.tonysigan.workers.dev/api/festive-theme";
  const reduce=window.matchMedia("(prefers-reduced-motion: reduce)");
  const midnight=Date.parse("2027-01-01T00:00:00+08:00");
  let theme="off",decoration=null,countdown=null,countdownClock=null,countdownDigits=[],countdownTitle=null,busy=false;
  const browse=body.dataset.pluffyHoliday==="browse";
  function removeDecoration(){decoration?.remove();decoration=null;}
  function removeCountdown(){countdown?.remove();countdown=null;countdownDigits=[];countdownTitle=null;if(countdownClock!==null){clearInterval(countdownClock);countdownClock=null;}}
  function tick(){
    if(!countdown)return;
    const remaining=Math.max(0,Math.ceil((midnight-Date.now())/1000));
    const numbers=[Math.floor(remaining/86400),Math.floor(remaining%86400/3600),Math.floor(remaining%3600/60),remaining%60];
    countdownDigits.forEach((digit,i)=>{digit.textContent=String(numbers[i]).padStart(2,"0");});
    countdownTitle.textContent=remaining===0?"Happy New Year 2027!":"Countdown to 2027";
    countdown.setAttribute("aria-label",remaining===0?"Happy New Year 2027!":numbers[0]+" days, "+numbers[1]+" hours, "+numbers[2]+" minutes, "+numbers[3]+" seconds until New Year 2027, Malaysia time");
    countdown.toggleAttribute("data-celebrate",remaining===0);
  }
  function syncCountdown(){
    const anchor=root.dataset?.pluffyPage==="app"?document.getElementById("app"):root.dataset?.pluffyPage==="web"?document.getElementById("top"):null;
    if(theme!=="new-year"||!browse||!anchor){removeCountdown();return;}
    if(!countdown){
      countdown=document.createElement("section");countdown.className="pluffy-new-year-countdown";countdown.setAttribute("role","timer");countdown.setAttribute("aria-live","off");
      const copy=document.createElement("div");copy.className="pluffy-countdown-copy";
      countdownTitle=document.createElement("strong");copy.appendChild(countdownTitle);
      const zone=document.createElement("small");zone.textContent="1 JAN 2027 · MYT";copy.appendChild(zone);countdown.appendChild(copy);
      const digits=document.createElement("div");digits.className="pluffy-countdown-digits";
      for(const label of ["Days","Hours","Min","Sec"]){
        const unit=document.createElement("div");unit.className="pluffy-countdown-unit";
        const value=document.createElement("b");countdownDigits.push(value);unit.appendChild(value);
        const caption=document.createElement("small");caption.textContent=label;unit.appendChild(caption);digits.appendChild(unit);
      }
      countdown.appendChild(digits);anchor.before(countdown);
    }
    tick();
    if(countdownClock===null)countdownClock=setInterval(()=>{if(!document.hidden)tick();},1000);
  }
  function pause(){decoration?.toggleAttribute("data-paused",document.hidden);if(!document.hidden)tick();}
  function snow(){
    const node=document.createElement("div");node.className="pluffy-snow";
    for(const side of ["left","right"]){
      const rail=document.createElement("div");rail.className="pluffy-snow-rail "+side;
      for(let i=0;i<6;i++){
        const flake=document.createElement("span");flake.className="pluffy-snowflake";
        flake.textContent=["·","❄","❅"][i%3];
        flake.style.setProperty("--x",(8+(i*19)%65)+"%");
        flake.style.setProperty("--size",(7+(i*3)%8)+"px");
        flake.style.setProperty("--duration",(10+i*2.1)+"s");
        flake.style.setProperty("--delay",(-i*3.2-(side==="right"?2:0))+"s");
        flake.style.setProperty("--drift",(i%2===0?4:-3)+"px");
        rail.appendChild(flake);
      }
      node.appendChild(rail);
    }
    return node;
  }
  function fireworks(){
    const node=document.createElement("div");node.className="pluffy-fireworks";
    const bursts=[
      [12,18,"#ffcb72",0,7.4],[87,31,"#ff91c2",-2.2,8.2],
      [9,67,"#89dcff",-4.1,8.7],[90,79,"#ffc766",-5.5,9.1],
      [49,11,"#b9a2ff",-3.6,9.8],[57,66,"#79e7cf",-6.2,10.1]
    ];
    bursts.forEach(([x,y,color,delay,duration],i)=>{
      const burst=document.createElement("span");burst.className="pluffy-firework";
      burst.style.setProperty("--x",x+"%");burst.style.setProperty("--y",y+"%");burst.style.setProperty("--color",color);
      burst.style.setProperty("--delay",delay+"s");burst.style.setProperty("--duration",duration+"s");
      burst.style.setProperty("--scale",i%2===0?"1":".83");
      for(let j=0;j<16;j++){
        const spark=document.createElement("i");spark.className="pluffy-firework-spark";
        spark.style.setProperty("--angle",(j*22.5)+"deg");spark.style.setProperty("--length",j%2===0?"42%":"29%");
        burst.appendChild(spark);
      }
      node.appendChild(burst);
    });
    return node;
  }
  function render(){
    root.classList.toggle("pluffy-christmas",theme==="christmas");
    root.classList.toggle("pluffy-new-year",theme==="new-year");
    syncCountdown();removeDecoration();
    if(theme==="off"||!browse||reduce.matches)return;
    decoration=theme==="christmas"?snow():fireworks();
    decoration.setAttribute("aria-hidden","true");body.appendChild(decoration);pause();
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
  window.addEventListener("pageshow",()=>{pause();check();});
  document.addEventListener("visibilitychange",()=>{pause();if(!document.hidden)check();});
  if(reduce.addEventListener)reduce.addEventListener("change",render);
  else if(reduce.addListener)reduce.addListener(render);
})();
