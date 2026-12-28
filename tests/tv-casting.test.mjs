import {test} from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
const read=p=>readFileSync(new URL("../"+p,import.meta.url),"utf8");
const scope={};new Function("window",read("pluffy-tv.js"))(scope);
class Node extends EventTarget{
 constructor(){super();this.hidden=false;this.attrs={};this.classList={toggle:(k,v)=>{this[k]=v}}}
 setAttribute(k,v){this.attrs[k]=v} focus(){this.focused=true}
}
function fixture({apple=false,remote=true}={}){
 let count=0,opened=0,available=true,active;
 function make(){
  const v=new Node();v.readyState=2;v.controlsList={remove(k){assert.equal(k,"noremoteplayback")}};
  if(apple)v.webkitShowPlaybackTargetPicker=()=>{count++};
  if(remote){v.remote=new EventTarget();v.remote.state="disconnected";v.remote.prompt=async()=>{count++};}
  return v;
 }
 const v=make(),spare=make();active=v;
 const connect=new Node(),msg=new Node(),close=new Node(),panel=new Node(),button=new Node();
 panel.querySelector=s=>s.includes("connect")?connect:s.includes("status")?msg:close;
 const player={ownerDocument:{createElement:()=>panel},appendChild:n=>assert.equal(n,panel)};
 const cast=scope.PLUFFY_TV.mount({player,button,videos:[v,spare],active:()=>active,available:()=>available,onOpen:()=>opened++});
 return {cast,v,spare,connect,msg,close,panel,button,count:()=>count,opened:()=>opened,setActive:x=>{active=x;cast.sync()},setAvailable:x=>{available=x;cast.sync()}};
}
test("AirPlay route picker requires an explicit click; spare video disabled",()=>{
 const f=fixture({apple:true});assert.equal(f.v.disableRemotePlayback,false);assert.equal(f.v.attrs["x-webkit-airplay"],"allow");assert.equal(f.spare.disableRemotePlayback,true);assert.equal(f.count(),0);
 f.button.onclick();assert.equal(f.panel.hidden,false);assert.equal(f.opened(),1);assert.equal(f.count(),0);
 f.connect.onclick();assert.equal(f.count(),1);assert.equal(f.panel.hidden,true);
 f.v.webkitCurrentPlaybackTargetIsWireless=true;f.v.dispatchEvent(new Event("webkitcurrentplaybacktargetiswirelesschanged"));assert.equal(f.cast.connected(),true);assert.equal(f.button["tv-connected"],true);
});
test("standard remote playback route picker and active-device state",async()=>{
 const f=fixture();f.button.onclick();f.connect.onclick();await new Promise(r=>setImmediate(r));assert.equal(f.count(),1);assert.equal(f.panel.hidden,true);
 f.v.remote.state="connecting";assert.equal(f.cast.connected(),true);
 f.v.remote.state="connected";f.v.remote.dispatchEvent(new Event("connect"));assert.equal(f.button["tv-connected"],true);
 f.v.remote.state="disconnected";f.v.remote.dispatchEvent(new Event("disconnect"));assert.equal(f.button["tv-connected"],false);
 f.setActive(f.spare);assert.equal(f.v.disableRemotePlayback,true);assert.equal(f.spare.disableRemotePlayback,false);
});
test("unsupported browser offers mirroring directions, not fake casting",()=>{
 const f=fixture({remote:false});f.button.onclick();assert.equal(f.connect.hidden,true);assert.match(f.msg.textContent,/screen mirroring/);assert.equal(f.count(),0);f.close.onclick();assert.equal(f.panel.hidden,true);
});
test("unreleased or unavailable media cannot open TV controls",()=>{
 const f=fixture();f.setAvailable(false);assert.equal(f.button.hidden,true);f.button.onclick();assert.equal(f.panel.hidden,true);
});
test("picker rejection leaves helpful dialog open",async()=>{
 const f=fixture();f.v.remote.prompt=async()=>{throw Object.assign(Error("No device"),{name:"NotFoundError"})};f.button.onclick();f.connect.onclick();await new Promise(r=>setImmediate(r));assert.equal(f.panel.hidden,false);assert.match(f.msg.textContent,/No TV connection/);assert.equal(f.connect.disabled,false);
});
test("both viewers install same TV module without loosening login/video routes",()=>{
 for(const p of ["pluffy-watch.html","drama.html"]){const html=read(p);assert.match(html,/id="tvBtn"/);assert.match(html,/pluffy-tv\.js\?v=1/);assert.match(html,/pluffy-tv\.css\?v=1/);}
 const w=read("pluffy-watch.js"),d=read("drama.html");assert.match(w,/available:v=>ready&&!!v.getAttribute\("src"\)/);assert.match(w,/ACCESS.requiresAccount/);
 assert.match(d,/spare\(\).dataset.src === u && !CFV.webkitDisplayingFullscreen && !tvCast\?\.connected\(\)/);
 assert.match(d,/!EPISODES\[current\]/);assert.match(d,/if \(document.hidden && playing && !tvCast\?\.connected\(\)\)/);
});
