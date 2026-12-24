import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import vm from "node:vm";
import {webcrypto} from "node:crypto";
class Element {
 constructor(tag){this.tag=tag;this.children=new Map();this.handlers={};this.open=false;this.hidden=false;this.removed=false;}
 addEventListener(name,fn){this.handlers[name]=fn;}
 emit(name){return this.handlers[name]?.({preventDefault(){}});}
 setAttribute(){}
 querySelector(sel){if(!this.children.has(sel))this.children.set(sel,new Element(sel));return this.children.get(sel);}
 replaceChildren(){}
 showModal(){this.open=true;}
 close(){this.open=false;this.emit("close");}
 remove(){this.removed=true;}
}
const data=new Map(),timers=new Map(),dialogs=[];
let callback,fail=false,email="first@example.invalid",next=0,completed=0,status;
const button=new Element("button"),container=new Element("div");
const c={
 crypto:webcrypto,TextEncoder,Uint8Array,URLSearchParams,
 HTMLDialogElement:Element,
 localStorage:{getItem:k=>data.get(k)||null,setItem:(k,v)=>data.set(k,v),removeItem:k=>data.delete(k)},
 document:{createElement(tag){const e=new Element(tag);if(tag==="dialog")dialogs.push(e);return e;},head:{append(){}},body:{append(){}}},
 google:{accounts:{id:{initialize(o){callback=o.callback},renderButton(){}}}},
 fetch:async()=>({ok:!fail,status:fail?401:200,json:async()=>fail?{error:"Invalid"}:{email,session:"pv1."+"a".repeat(64)+"."+"b".repeat(64)}}),
 setTimeout:(fn,delay)=>{let id=++next;timers.set(id,{fn,delay});return id;},clearTimeout:id=>timers.delete(id),
 setInterval:(fn,delay)=>{let id=++next;timers.set(id,{fn,delay});return id;},clearInterval:id=>timers.delete(id)
};
c.window=c;
vm.runInNewContext(readFileSync(new URL("../pluffy-auth.js",import.meta.url),"utf8"),c);
c.PLUFFY_AUTH.mount(button,container,()=>completed++,s=>status=s);
async function waitFor(test){for(let i=0;i<200;i++){if(test())return;await new Promise(r=>setTimeout(r,5));}throw Error("Timed out");}
async function start(){await button.emit("click");return {pending:callback({credential:"mock-token"})};}
const a=await start();await waitFor(()=>dialogs.length===1&&dialogs[0].open);assert.equal(completed,0);assert.match(dialogs[0].innerHTML,/https:\/\/www.youtube.com\/@itsmetslFilms\?sub_confirmation=1/);
const timeout=[...timers.values()].find(t=>t.delay===5000);assert.ok(timeout);timeout.fn();await a.pending;assert.equal(completed,1);assert.ok(dialogs[0].removed);
const b=await start();await b.pending;assert.equal(completed,2);assert.equal(dialogs.length,1);
email="second@example.invalid";const d=await start();await waitFor(()=>dialogs.length===2&&dialogs[1].open);dialogs[1].querySelector(".pyw-skip").emit("click");await d.pending;assert.equal(completed,3);assert.ok(dialogs[1].removed);
email="third@example.invalid";const e=await start();await waitFor(()=>dialogs.length===3&&dialogs[2].open);dialogs[2].querySelector(".pyw-sub").emit("click");[...timers.values()].find(t=>t.delay===0).fn();await e.pending;assert.equal(completed,4);
fail=true;const f=await start();await f.pending;assert.equal(status,"Invalid");assert.equal(dialogs.length,3);assert.equal(completed,4);
console.log("PASS: first login, 5s timeout, repeat login, Skip, Subscribe link, failed login");
