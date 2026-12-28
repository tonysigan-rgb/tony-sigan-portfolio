/* Loading indication for the active episode only; never for background preload. */
(function(root){
 "use strict";
 function mount(player, videos, active){
  const spinner=player.ownerDocument.createElement("div");
  spinner.className="pluffy-buffering";spinner.hidden=true;
  spinner.setAttribute("role","status");spinner.setAttribute("aria-label","Buffering video");
  player.appendChild(spinner);
  let owner=null, generation=0, lastTime=0, requested=false;
  function show(v,request=false){
   if(v!==active()||v.ended||v.error)return;
   if(owner!==v||spinner.hidden)lastTime=v.currentTime||0;
   owner=v;requested=requested||request;spinner.hidden=false;
  }
  function clear(v){
   if(v&&v!==owner)return;
   generation++;owner=null;requested=false;spinner.hidden=true;
  }
  function requestPlay(v){
   if(v!==active())return v.play();
   clear();const id=generation;show(v,true);
   try{return Promise.resolve(v.play()).catch(err=>{if(id===generation&&v===active())clear(v);throw err;});}
   catch(err){if(id===generation)clear(v);return Promise.reject(err);}
  }
  videos.forEach(v=>{
   const on=(event,fn)=>v.addEventListener(event,()=>{if(v===active())fn();});
   on("loadstart",()=>{if(requested||!v.paused||v.readyState<1)show(v);});
   on("loadedmetadata",()=>{if(v.paused&&!requested)clear(v);});
   on("play",()=>show(v,true));
   on("waiting",()=>{if(!v.paused)show(v,true);});
   on("stalled",()=>{if(!v.paused&&v.readyState<3)show(v,true);});
   on("seeking",()=>{if(!v.paused)show(v,true);});
   on("playing",()=>clear(v));
   on("timeupdate",()=>{if(owner===v&&!v.paused&&!v.seeking&&v.readyState>=2&&v.currentTime>lastTime+.01)clear(v);});
   on("pause",()=>clear(v));
   on("ended",()=>clear(v));
   on("error",()=>clear(v));
   on("emptied",()=>{if(!requested)clear(v);});
   on("abort",()=>{if(v.paused&&!requested)clear(v);});
  });
  return {requestPlay,clear};
 }
 root.PLUFFY_BUFFERING={mount};
})(typeof window==="undefined"?globalThis:window);
