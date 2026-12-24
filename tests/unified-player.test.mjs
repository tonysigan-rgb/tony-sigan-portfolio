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
 assert.match(js,/Video not uploaded yet/);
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
