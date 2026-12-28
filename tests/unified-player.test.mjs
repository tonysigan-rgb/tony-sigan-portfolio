import {test} from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
const read=p=>readFileSync(new URL("../"+p,import.meta.url),"utf8");
test("unified viewer keeps R2 access gates and authenticates premium playback",()=>{
 const js=read("pluffy-watch.js");assert.doesNotThrow(()=>new Function(js));
 for(const v of ['ACCESS.requiresAccount(ep,paid,key,cfg)','A.request("live-payments",{action:"watch"','A.request("free-watch",{action:"watch"','!item?.released','/api/free-video','/api/premium-video'])assert.ok(js.includes(v),v);
 assert.ok(!js.includes("pluffy-minis-paid"));
});
test("uniform controls and companion stylesheet exist",()=>{
 const html=read("pluffy-watch.html"),css=read("pluffy-unified-player.css"),js=read("pluffy-watch.js");
 for(const id of ["player","video","ccMenu","musicPanel","episodeSheet","seek","fsBtn","center","autoBtn","status","login","loginStart","googleButton"])assert.ok(html.includes('id="'+id+'"'),id);
 for(const selector of [".watch .player",".watch .player video",".watch .subs",".watch .player.immersive",".watch .sheet"])assert.ok(css.includes(selector),selector);
 for(const fn of ["buildEpisodes()","loadCues()","captionPages(c)","setVideo(url)","togglePlay()","saveProgress()","updateAspectRatio()","enterImmersive()"])assert.ok(js.includes(fn),fn);
 assert.ok(html.includes("pluffy-unified-player.css"));
 assert.doesNotMatch(html,/id="fitBtn"/);
 assert.doesNotMatch(js,/pluffy-player-fit-v1/);
 assert.match(css,/object-fit:contain/);
 assert.doesNotMatch(css,/object-fit:cover/);
 assert.match(css,/\.watch \.player\.landscape\{aspect-ratio:16\/9/);
 assert.match(css,/@media\(orientation:portrait\)/);
 assert.match(js,/video\.videoWidth>video\.videoHeight/);
 assert.doesNotMatch(js,/Video not uploaded yet|no playable MP4/);
 assert.match(js,/status\("Coming soon"\)/);
 assert.ok(!html.includes('id="other"'),"No always-visible All Episodes link should masquerade as a play action");
 assert.doesNotMatch(js,/\$\("other"\)/);
 assert.match(html,/Retry loading video/);
 assert.doesNotMatch(js,/\$\("guest"\)/);
});
test("legacy watch paths route to unified player; purchase page remains separate",()=>{
 const auth=read("pluffy-auth.js"),access=read("pluffy-access.js"),unlock=read("pluffy-unlock.js");
 assert.match(auth,/watchURL=.*pluffy-watch\.html/);assert.match(access,/watchURL=.*pluffy-watch\.html/);
 assert.match(unlock,/if\(q\.get\("watch"\)==="1"\)/);assert.match(unlock,/new URL\("pluffy-watch\.html"/);
 assert.ok(unlock.includes("purchaseStatus"));
 assert.match(unlock,/location\.assign\("pluffy-watch\.html\?series="/);
 assert.match(read("pluffy-data.js"),/pluffy-series-progress-v1/);
 assert.match(read("pluffy-library.js"),/PLUFFY_ACCESS\?\.episodeURL/);
});

test("custom iPhone landscape fullscreen fits and centers the complete video in the visible viewport",()=>{
 const js=read("pluffy-watch.js"),css=read("pluffy-unified-player.css");
 const helper=js.match(/function landscapeFit\(viewWidth,viewHeight,videoWidth=16,videoHeight=9\)\{[\s\S]*?\n \}/);
 assert.ok(helper,"shared landscape fit helper");
 const fit=new Function(helper[0]+";return landscapeFit")();
 for(const [vw,vh,rotated] of [[1536,706,false],[706,1536,true],[844,390,false],[390,844,true]]){
  const result=fit(vw,vh,1920,1080);
  assert.equal(result.rotated,rotated);
  assert.equal(result.videoHeight,Math.min(vw,vh));
  assert.ok(Math.abs(result.videoWidth/result.videoHeight-16/9)<1e-9);
  assert.ok(result.videoWidth<=result.width);
  const left=(result.width-result.videoWidth)/2;
  assert.ok(left>0);assert.ok(Math.abs((left+result.videoWidth)+(left)-result.width)<1e-9);
 }
 assert.match(js,/window\.visualViewport\?\.addEventListener\("resize",scheduleImmersiveLayout\)/);
 assert.match(css,/width:var\(--centered-video-width,100%\);height:var\(--centered-video-height,100%\)/);
 assert.match(css,/transform:translate\(-50%,-50%\)/);
 assert.match(css,/\.watch \.player\.landscape\.immersive\[data-visible-rotation\] video\{object-fit:contain\}/);
});

test("portrait episode swipe is single-finger, vertical, and skips only unreleased episodes",()=>{
 const scope={};new Function("window",read("pluffy-episode-swipe.js"))(scope);
 const swipe=scope.PLUFFY_EPISODE_SWIPE;
 assert.equal(swipe.direction(10,-100),1);assert.equal(swipe.direction(-8,100),-1);
 assert.equal(swipe.direction(4,18),0);assert.equal(swipe.direction(100,70),0);
 assert.equal(swipe.findReleased(1,1,5,n=>n===3),3);assert.equal(swipe.findReleased(3,-1,5,n=>n===1),1);
 assert.equal(swipe.findReleased(3,1,5,()=>false),-1);
 const events={},directions=[];let enabled=true,prevented=0;
 const surface={addEventListener(name,fn){events[name]=fn;}};
 const binding=swipe.bind(surface,{enabled:()=>enabled,onSwipe:d=>directions.push(d)});
 const point=(x,y,id=1)=>({clientX:x,clientY:y,identifier:id});
 const start=p=>events.touchstart({touches:[p]});
 const end=p=>events.touchend({touches:[],changedTouches:[p],cancelable:true,preventDefault(){prevented++;}});
 start(point(50,300));end(point(52,190));assert.deepEqual(directions,[1]);assert.equal(prevented,1);assert.equal(binding.suppressClick(),true);
 start(point(50,200));end(point(53,310));assert.deepEqual(directions,[1,-1]);
 start(point(50,200));end(point(140,210));assert.deepEqual(directions,[1,-1]);assert.equal(binding.suppressClick(),false);
 start(point(50,200));events.touchmove({touches:[point(50,200),point(80,200,2)]});end(point(50,300));assert.deepEqual(directions,[1,-1]);
 enabled=false;start(point(50,200));end(point(50,300));assert.deepEqual(directions,[1,-1]);
 const shared=read("pluffy-watch.js"),ps=read("drama.html"),css=read("pluffy-portrait-player.css");
 assert.match(shared,/location\.assign\(episodeHref\(next\)\)/);
 assert.match(ps,/if\(n>=0\)\{saveNow\(\);reveal\(\);play\(n,true\);\}/);
 assert.match(ps,/matchMedia\("\(max-width:820px\) and \(orientation:portrait\)"\)\.matches/);
 assert.match(css,/#player:not\(\.fs\) \.tap,/);
});

test("unreleased or missing uploads show coming soon before login, checkout or video load",async()=>{
 const js=read("pluffy-watch.js"),html=read("pluffy-watch.html");
 const start=js.slice(js.indexOf("async function start()"),js.indexOf('window.addEventListener("storage"'));
 const run=new Function("ctx",`with(ctx){${start};return start();}`);
 for(const uploaded of [false,true]){
  const nodes=new Map(),events=[],classes=new Set();
  const ctx={valid:true,key:"example",ep:2,api:"/",cfg:null,availability:null,document:{},
   page:0,window:{},$:id=>{if(!nodes.has(id))nodes.set(id,{hidden:true});return nodes.get(id);},
   fetch:async()=>({ok:true,json:async()=>({catalog:{example:{count:3,title:"Example",premiumEpisodes:[2]}}})}),
   buildEpisodes(){},music(){},updateLanguage(){},
   currentItem:()=>({released:false,uploaded}),
   player:{classList:{add:c=>classes.add(c)}},status:m=>events.push(m),
   ACCESS:{requiresAccount(){throw new Error("Must not reach login for an unreleased episode");}},
   showLoadingArtwork(){throw new Error("Must not load an unreleased video");}
  };
  await run(ctx);
  assert.deepEqual(events,["Coming soon"]);
  assert.equal(nodes.get("retry").hidden,true);
  assert.equal(nodes.get("login").hidden,true);
  assert.ok(classes.has("upcoming"));
 }
 assert.match(html,/\.player\.upcoming \.transport/);
 assert.match(html,/\.player\.upcoming \.watch-status\{background:transparent/);
});


test("PC landscape cinema enters only once on actual playback and uses the existing fullscreen UI",()=>{
 const js=read("pluffy-watch.js"),html=read("pluffy-watch.html");
 const source=js.slice(js.indexOf("function maybeEnterDesktopCinema(){"),js.indexOf('video.addEventListener("playing",maybeEnterDesktopCinema)'));
 const run=new Function("state",`with(state){${source};maybeEnterDesktopCinema();}`);
 const make=()=>({desktopCinemaEntered:false,ready:true,landscapeVideo:true,desktopPlaylistMedia:{matches:true},video:{paused:false,videoWidth:1920,videoHeight:1080},document:{fullscreenElement:null},player:{classList:{contains:()=>false,add(c){assert.equal(c,"desktop-cinema");}}},entries:0,enterImmersive(){this.entries++;}});
 for(const change of [{ready:false},{landscapeVideo:false},{desktopPlaylistMedia:{matches:false}},{video:{paused:true,videoWidth:1920,videoHeight:1080}},{video:{paused:false,videoWidth:0,videoHeight:0}}]){
  const state=Object.assign(make(),change);run(state);assert.equal(state.entries,0);
 }
 const state=make();run(state);run(state);assert.equal(state.entries,1);assert.equal(state.desktopCinemaEntered,true);
 const full=make();full.document.fullscreenElement={};run(full);assert.equal(full.entries,0);
 assert.match(js,/video\.addEventListener\("playing",maybeEnterDesktopCinema\)/);
 assert.match(js,/classList\.remove\("immersive","fullscreen","desktop-cinema"\)/);
 assert.match(html,/\.watch \.player\.landscape\.desktop-cinema\{\s*position:fixed;inset:0;width:100vw;height:100dvh/);
 assert.match(html,/\.desktop-cinema video\{object-fit:contain;object-position:center\}/);
 assert.match(html,/body:has\(\.watch \.player\.desktop-cinema\) \.pluffy-global-header/);
});
