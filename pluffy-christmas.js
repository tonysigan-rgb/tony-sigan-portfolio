/* Seasonal decorations only. No external assets, canvas, timers or video overlays. */
(() => {
  "use strict";
  const body = document.body;
  if (!body?.dataset.pluffyHoliday) return;
  // December each year, Malaysia time. Automatically off from January 1.
  const month = new Intl.DateTimeFormat("en", {timeZone:"Asia/Kuala_Lumpur",month:"numeric"}).format(new Date());
  if (Number(month) !== 12) return;
  document.documentElement.classList.add("pluffy-christmas");
  if (body.dataset.pluffyHoliday !== "browse") return;
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
  let snow;
  function syncPause() {
    if (snow) snow.toggleAttribute("data-paused",document.hidden);
  }
  function syncSnow() {
    if (reduce.matches) {snow?.remove();snow=null;return;}
    if (snow) return;
    snow=document.createElement("div");
    snow.className="pluffy-snow";snow.setAttribute("aria-hidden","true");
    for (const side of ["left","right"]) {
      const rail=document.createElement("div");rail.className="pluffy-snow-rail "+side;
      for(let i=0;i<6;i++){
        const flake=document.createElement("span");flake.className="pluffy-snowflake";
        flake.textContent=i%3===0?"·":i%3===1?"❄":"❅";
        flake.style.setProperty("--x",(8+(i*19)%65)+"%");
        flake.style.setProperty("--size",(7+(i*3)%8)+"px");
        flake.style.setProperty("--duration",(10+i*2.1)+"s");
        flake.style.setProperty("--delay",(-i*3.2-(side==="right"?2:0))+"s");
        flake.style.setProperty("--drift",(i%2===0?4:-3)+"px");
        rail.appendChild(flake);
      }
      snow.appendChild(rail);
    }
    body.appendChild(snow);syncPause();
  }
  syncSnow();
  document.addEventListener("visibilitychange",syncPause);
  if(reduce.addEventListener)reduce.addEventListener("change",syncSnow);
  else if(reduce.addListener)reduce.addListener(syncSnow);
})();
