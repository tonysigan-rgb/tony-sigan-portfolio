import {test} from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
const read=p=>readFileSync(new URL("../"+p,import.meta.url),"utf8");
const scope={};new Function("window",read("pluffy-buffering.js"))(scope);
function fixture(){
 class Video extends EventTarget{
  paused=true;ended=false;error=null;readyState=0;currentTime=0;seeking=false;
  emit(name){this.dispatchEvent(new Event(name));}
  play(){this.paused=false;this.emit("play");return Promise.resolve();}
 }
 const v=new Video(),spare=new Video();let active=v;
 const spinner={hidden:true,setAttribute(){}};
 const player={ownerDocument:{createElement(){return spinner;}},appendChild(){}};
 const buffer=scope.PLUFFY_BUFFERING.mount(player,[v,spare],()=>active);
 return {v,spare,spinner,buffer,switchTo(next){buffer.clear();active=next;}};
}
test("initial metadata, play and buffering lifecycle",async()=>{
 const {v,spinner,buffer}=fixture();
 v.emit("loadstart");assert.equal(spinner.hidden,false);
 v.readyState=1;v.emit("loadedmetadata");assert.equal(spinner.hidden,true);
 await buffer.requestPlay(v);assert.equal(spinner.hidden,false);
 v.readyState=3;v.emit("playing");assert.equal(spinner.hidden,true);
 v.readyState=2;v.emit("waiting");assert.equal(spinner.hidden,false);
 v.readyState=3;v.emit("playing");assert.equal(spinner.hidden,true);
 v.emit("stalled");assert.equal(spinner.hidden,true);
});
test("pause and errors always dismiss loading",()=>{
 const {v,spinner}=fixture();
 v.paused=false;v.emit("waiting");assert.equal(spinner.hidden,false);
 v.paused=true;v.emit("pause");assert.equal(spinner.hidden,true);
 v.emit("waiting");assert.equal(spinner.hidden,true);
 v.paused=false;v.emit("waiting");v.error={};v.emit("error");assert.equal(spinner.hidden,true);
});
test("seeking and progression recovery",()=>{
 const {v,spinner}=fixture();v.paused=false;v.readyState=3;
 v.seeking=true;v.emit("seeking");assert.equal(spinner.hidden,false);
 v.currentTime=4;v.emit("timeupdate");assert.equal(spinner.hidden,false);
 v.seeking=false;v.emit("playing");assert.equal(spinner.hidden,true);
 v.emit("waiting");v.currentTime=5;v.emit("timeupdate");assert.equal(spinner.hidden,true);
 v.emit("waiting");v.ended=true;v.emit("ended");assert.equal(spinner.hidden,true);
});
test("background preload cannot affect active spinner and episode swap clears",()=>{
 const {v,spare,spinner,switchTo}=fixture();
 spare.emit("loadstart");assert.equal(spinner.hidden,true);
 v.paused=false;v.emit("waiting");assert.equal(spinner.hidden,false);
 spare.emit("playing");assert.equal(spinner.hidden,false);
 switchTo(spare);assert.equal(spinner.hidden,true);
 v.emit("waiting");assert.equal(spinner.hidden,true);
 spare.paused=false;spare.emit("waiting");assert.equal(spinner.hidden,false);
});
test("autoplay rejection clears indicator",async()=>{
 const {v,spinner,buffer}=fixture();v.play=()=>Promise.reject(new Error("NotAllowedError"));
 const pending=buffer.requestPlay(v);assert.equal(spinner.hidden,false);
 await assert.rejects(pending);assert.equal(spinner.hidden,true);
});
test("both player documents load the shared buffering controller",()=>{
 for(const p of ["pluffy-watch.html","drama.html"]){const html=read(p);assert.match(html,/pluffy-buffering\.css\?v=1/);assert.match(html,/pluffy-buffering\.js\?v=1/);}
 assert.match(read("pluffy-watch.js"),/PLUFFY_BUFFERING\.mount\(player,\[video\]/);
 assert.match(read("drama.html"),/PLUFFY_BUFFERING\.mount\(P,VIDS,\(\)=>CFV\)/);
 assert.match(read("pluffy-buffering.css"),/pointer-events:none/);
});
