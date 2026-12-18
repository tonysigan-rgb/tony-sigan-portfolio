// First-party, account-free audience metrics. Never send account identifiers or URLs.
(function(){
  const endpoint="https://pluffy-studio.tonysigan.workers.dev/analytics/event";
  const allowed=new Set(["tiktok","instagram","facebook","youtube","qr","whatsapp","telegram","search","other","direct"]);
  const disabled=()=>navigator.globalPrivacyControl===true||navigator.doNotTrack==="1"||window.doNotTrack==="1"||(()=>{try{return localStorage.getItem("pluffy-analytics-optout")==="1";}catch(_){return false;}})();
  const source=()=>{
    const params=new URLSearchParams(location.search);
    const tag=(params.get("utm_source")||"").toLowerCase();
    if(allowed.has(tag))return tag;
    try{
      if(document.referrer){
        const ref=new URL(document.referrer),h=ref.hostname.toLowerCase();
        if(ref.origin===location.origin){const prev=sessionStorage.getItem("pluffy-entry-source");return allowed.has(prev)?prev:"direct";}
        if(/(^|\.)tiktok\.com$/.test(h))return "tiktok";
        if(/(^|\.)instagram\.com$/.test(h))return "instagram";
        if(/(^|\.)(facebook\.com|fb\.com)$/.test(h))return "facebook";
        if(/(^|\.)(youtube\.com|youtu\.be)$/.test(h))return "youtube";
        if(/(^|\.)(whatsapp\.com|wa\.me)$/.test(h))return "whatsapp";
        if(/(^|\.)(telegram\.org|t\.me)$/.test(h))return "telegram";
        if(/(^|\.)(google\.[a-z.]+|bing\.com|duckduckgo\.com|search\.yahoo\.com)$/.test(h))return "search";
        return "other";
      }
    }catch(_){}
    if(tag)return "other";
    return "direct";
  };
  const entry=source();try{sessionStorage.setItem("pluffy-entry-source",entry);}catch(_){}
  const sent=new Set(), retryAfter=new Map();
  function emit(kind,episode=0){
    if(disabled()||document.prerendering)return;
    const day=new Date(Date.now()+8*3600000).toISOString().slice(0,10),key=day+":"+kind+":"+episode;
    if(sent.has(key)||(retryAfter.get(key)||0)>Date.now())return;
    sent.add(key);
    fetch(endpoint,{method:"POST",mode:"cors",credentials:"omit",keepalive:true,referrerPolicy:"no-referrer",headers:{"Content-Type":"text/plain;charset=UTF-8"},body:JSON.stringify({kind,episode,source:entry})}).then(r=>{if(!r.ok){sent.delete(key);retryAfter.set(key,Date.now()+30000);}},()=>{sent.delete(key);retryAfter.set(key,Date.now()+30000);});
  }
  function start(){
    if(document.visibilityState==="hidden")return;
    emit("visit");
    if(/\/drama(?:\.html)?$/.test(location.pathname))emit("player");
  }
  window.PLUFFY_ANALYTICS={watch:episode=>emit("watch",episode)};
  start();
  document.addEventListener("visibilitychange",start);
  window.addEventListener("pageshow",start);
})();
