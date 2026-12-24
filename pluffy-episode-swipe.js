/* One-direction, single-finger episode navigation for portrait video surfaces. */
(function(){
 function direction(dx,dy){return Math.abs(dy)>=64&&Math.abs(dy)>Math.abs(dx)*1.25?(dy<0?1:-1):0;}
 function findReleased(from,dir,count,isReleased){
  if(!Number.isInteger(from)||![-1,1].includes(dir)||!Number.isInteger(count))return -1;
  for(let n=from+dir;n>=1&&n<=count;n+=dir)if(isReleased(n))return n;
  return -1;
 }
 function bind(surface,{enabled,onSwipe}){
  let start=null,suppressUntil=0;
  surface.addEventListener("touchstart",e=>{
   suppressUntil=0;start=null;if(!enabled()||e.touches.length!==1)return;
   const t=e.touches[0];start={id:t.identifier,x:t.clientX,y:t.clientY};
  },{passive:true});
  surface.addEventListener("touchmove",e=>{if(e.touches.length!==1)start=null;},{passive:true});
  surface.addEventListener("touchcancel",()=>{start=null;},{passive:true});
  surface.addEventListener("touchend",e=>{
   const anchor=start;start=null;if(!anchor||!enabled()||e.touches.length)return;
   const t=Array.from(e.changedTouches).find(v=>v.identifier===anchor.id);if(!t)return;
   const dir=direction(t.clientX-anchor.x,t.clientY-anchor.y);if(!dir)return;
   suppressUntil=Date.now()+600;if(e.cancelable)e.preventDefault();onSwipe(dir);
  },{passive:false});
  return {suppressClick:()=>Date.now()<suppressUntil};
 }
 window.PLUFFY_EPISODE_SWIPE={bind,direction,findReleased};
})();