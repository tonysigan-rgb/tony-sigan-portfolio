/* PLUFFY MINIS — device-local series watchlist, shared across website and app. */
(function(){
  const KEY="pluffy-watchlist-v1";
  const clean=value=>Array.isArray(value)?[...new Set(value.filter(x=>typeof x==="string"&&x!=="deadline"&&/^[a-z0-9-]{1,80}$/.test(x)))]:[];
  let ids=[];
  try{ids=clean(JSON.parse(localStorage.getItem(KEY)||"[]"));}catch(_){}
  let persistent=true;
  function notify(){window.dispatchEvent(new CustomEvent("pluffy-watchlist-change"));}
  window.PLUFFY_WATCHLIST={
    list:()=>ids.slice(),
    has:id=>ids.includes(id),
    toggle(id){
      if(typeof id!=="string"||id==="deadline"||!/^[a-z0-9-]{1,80}$/.test(id))return false;
      try{ids=clean(JSON.parse(localStorage.getItem(KEY)||"[]"));}catch(_){}
      ids=ids.includes(id)?ids.filter(x=>x!==id):[...ids,id];
      try{localStorage.setItem(KEY,JSON.stringify(ids));persistent=true;}catch(_){persistent=false;}
      notify();return persistent;
    }
  };
  window.addEventListener("storage",e=>{if(e.key===KEY||e.key===null){try{ids=clean(JSON.parse(localStorage.getItem(KEY)||"[]"));}catch(_){return;}notify();}});
  window.addEventListener("pageshow",()=>{try{const fresh=clean(JSON.parse(localStorage.getItem(KEY)||"[]"));if(JSON.stringify(fresh)!==JSON.stringify(ids)){ids=fresh;notify();}}catch(_){}});
})();
