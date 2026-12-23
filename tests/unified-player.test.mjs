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
