/* Fit selected long series titles without wrapping or removing characters. */
(() => {
  const selector = "[data-fit-title]";
  const widths = new WeakMap();
  let tracked = [];
  function fit(el,force=false) {
    const width = el.clientWidth;
    if (!width || (!force && widths.get(el) === width)) return;
    widths.set(el,width);
    el.style.fontSize="";
    const base = parseFloat(getComputedStyle(el).fontSize);
    if (!(base > 0)) return;
    // The intrinsic width of the text is measured independently of the heading width.
    const range = document.createRange();
    range.selectNodeContents(el);
    const measured = () => range.getBoundingClientRect().width;
    let hi=base,lo=0.5;
    if(measured() <= width-1) return;
    for(let i=0;i<14;i++) {
      const mid=(lo+hi)/2;
      el.style.fontSize=mid+"px";
      if(measured()<=width-1)lo=mid;else hi=mid;
    }
    el.style.fontSize=lo+"px";
  }
  const observer=typeof ResizeObserver==="function"?new ResizeObserver(entries=>entries.forEach(e=>fit(e.target))):null;
  function refresh() {
    if(observer)observer.disconnect();
    tracked=Array.from(document.querySelectorAll(selector));
    for(const el of tracked){fit(el,true);observer?.observe(el);}
  }
  window.pluffyFitTitles=refresh;
  window.addEventListener("resize",()=>tracked.forEach(el=>fit(el,true)));
  if(document.fonts)document.fonts.ready.then(()=>tracked.forEach(el=>fit(el,true)));
})();
