/* TV playback uses the browser's own user-approved route picker.
 * No screen capture, external SDK, or playback URLs are sent by this module. */
(function(root){
 "use strict";
 const remoteState=v=>v?.webkitCurrentPlaybackTargetIsWireless?"connected":v?.remote?.state||"disconnected";
 const canPick=v=>!!v&&(typeof v.webkitShowPlaybackTargetPicker==="function"||typeof v.remote?.prompt==="function");
 function mount({player,button,videos,active,available,onOpen}){
  if(!player||!button)return null;
  const doc=player.ownerDocument;
  const panel=doc.createElement("section");
  panel.id="pluffyTvPanel";panel.className="pluffy-tv-panel";panel.hidden=true;
  panel.setAttribute("role","dialog");panel.setAttribute("aria-label","Watch on TV");
  panel.innerHTML='<div class="pluffy-tv-head"><h3>Watch on TV</h3><button type="button" data-tv-close aria-label="Close TV options">×</button></div><p data-tv-status aria-live="polite"></p><button type="button" data-tv-connect class="pluffy-tv-connect" hidden>Choose a TV</button><p class="pluffy-tv-tip">Connect your device and TV to the same Wi-Fi network.</p><h4>Screen mirroring</h4><p><b>iPhone / iPad:</b> Control Centre → Screen Mirroring → choose your TV.</p><p><b>Android:</b> use Cast or Smart View in your quick settings, if supported.</p><p><b>Computer:</b> Chrome → menu → Cast, save and share → Cast → Cast tab.</p><p class="pluffy-tv-tip">Use screen or tab mirroring if you want the on-screen subtitles as well.</p>';
  player.appendChild(panel);
  const connect=panel.querySelector("[data-tv-connect]"),message=panel.querySelector("[data-tv-status]"),close=panel.querySelector("[data-tv-close]");
  let selecting=false;
  button.setAttribute("aria-controls",panel.id);button.setAttribute("aria-expanded","false");
  function hide(restore=false){panel.hidden=true;button.setAttribute("aria-expanded","false");if(restore&&!button.hidden)button.focus();}
  function connected(){const state=remoteState(active());return state==="connected"||state==="connecting";}
  function sync(){
   const v=active();
   for(const item of videos){
    const enabled=item===v;
    item.disableRemotePlayback=!enabled;
    item.setAttribute("x-webkit-airplay",enabled?"allow":"deny");
    if(enabled)item.controlsList?.remove("noremoteplayback");
   }
   const usable=!!v&&available(v);
   button.hidden=!usable;
   const state=remoteState(v);
   button.classList.toggle("tv-connected",usable&&state==="connected");
   button.setAttribute("aria-label",state==="connected"?"TV connected. TV options":"Watch on TV");
   connect.hidden=!usable||!canPick(v);
   connect.disabled=selecting;
   connect.textContent=state==="connected"?"Manage TV connection":state==="connecting"?"Connecting…":"Choose a TV";
   if(!usable)hide();
  }
  function show(){
   sync();if(button.hidden)return;
   onOpen?.();
   message.textContent=canPick(active())?"Select your compatible device, or mirror your screen.":"Use your device’s screen mirroring or browser tab casting option.";
   panel.hidden=false;button.setAttribute("aria-expanded","true");
   (connect.hidden?close:connect).focus();
  }
  button.onclick=()=>panel.hidden?show():hide(true);
  close.onclick=()=>hide(true);
  panel.addEventListener("keydown",e=>{if(e.key==="Escape"){e.preventDefault();e.stopPropagation();hide(true);}});
  connect.onclick=()=>{
   const v=active();if(!v||!available(v)||selecting)return;
   if(!canPick(v)){message.textContent="Use the screen mirroring instructions below.";return;}
   if(v.readyState<1){message.textContent="Start the video first, then choose your TV.";return;}
   try{
    // Keep the API call inside the click so the browser can request consent.
    if(typeof v.webkitShowPlaybackTargetPicker==="function"){v.webkitShowPlaybackTargetPicker();hide();return;}
    selecting=true;connect.disabled=true;
    Promise.resolve(v.remote.prompt()).then(()=>hide(),err=>{
     if(err?.name!=="NotAllowedError"&&err?.name!=="AbortError")message.textContent="No TV connection was made. Try screen mirroring below.";
    }).finally(()=>{selecting=false;sync();});
   }catch(_){selecting=false;sync();message.textContent="No TV connection was made. Try screen mirroring below.";}
  };
  for(const v of videos){
   ["loadedmetadata","canplay","playing","emptied","error","webkitcurrentplaybacktargetiswirelesschanged"].forEach(event=>v.addEventListener(event,()=>{if(v===active())sync();}));
   ["connecting","connect","disconnect"].forEach(event=>v.remote?.addEventListener(event,()=>{if(v===active())sync();}));
  }
  sync();return {sync,connected,hide};
 }
 root.PLUFFY_TV={mount,canPick,remoteState};
})(typeof window==="undefined"?globalThis:window);
