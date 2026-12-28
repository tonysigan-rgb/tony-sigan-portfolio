import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
const source=readFileSync(new URL('../pluffy-home.js',import.meta.url),'utf8');
const series=[{key:'ps',title:'P.S. & Friends',poster:'ps.jpg',tags:['BL']},{key:'i-dont-want-to-live-yet',title:'Other Show',poster:'other.jpg',tags:['Drama']},{key:'s-'+ 'a'.repeat(32),title:'Upcoming',poster:'soon.jpg',tags:[]}];
function setup(recent=[]){
 const calls=[];
 const window={PLUFFY:{episodeDisplayStatus:i=>({out:i===0}),episodes:[{},{}],seriesEpisodes:{'i-dont-want-to-live-yet':{2:{released:true}}},seriesReleaseBadge:key=>({live:!key.startsWith('s-'),label:key.startsWith('s-')?'UPCOMING':'1 EPISODE OUT NOW'}),seriesHistory:()=>recent,progressOf:()=>({dur:100}),isPremium:()=>false},PLUFFY_ACCESS:{episodeURL:(k,n,o)=>{calls.push([k,n,o]);return 'pluffy-watch.html?series='+k+'&ep='+n+(o.at?'&at='+o.at:'');}},PLUFFY_WATCHLIST:{has:()=>false}};
 runInNewContext(source,{window,localStorage:{getItem:()=>JSON.stringify({'i-dont-want-to-live-yet':{ep:2,dur:200}})},console});
 return [window.PLUFFY_HOME,calls];
}
test('featured poster plays the first available episode through access helper and retains valid detail link',()=>{
 const [H,calls]=setup();
 assert.equal(H.first(series[0]),1);assert.equal(H.first(series[1]),2);assert.equal(H.first(series[2]),null);
 const markup=H.hero(series,true);
 assert.match(markup,/Play Show/);assert.match(markup,/P\.S\. &amp; Friends/);assert.match(markup,/href="#\/series\/ps"/);
 assert.equal(calls[0][0],'ps');assert.equal(calls[0][1],1);assert.equal(calls[0][2].app,true);assert.equal(calls[0][2].play,true);
 const [Q]=setup();assert.match(Q.hero([series[2]],false),/View Series/);
});
test('continue watching uses actual watched position, skips unavailable episodes and hides when empty',()=>{
 const [H,calls]=setup([{key:'ps',ep:1,t:35},{key:series[1].key,ep:2,t:50},{key:series[2].key,ep:1,t:9}]);
 const markup=H.history(series,false);
 assert.match(markup,/aria-valuenow="35"/);assert.match(markup,/aria-valuenow="25"/);assert.doesNotMatch(markup,/Upcoming/);
 assert.equal(calls.length,2);assert.equal(calls[1][2].at,50);assert.equal(setup()[0].history(series,false),'');
});
test('both catalogue routes use common home and preserve existing series, app, and account navigation',()=>{
 for(const file of ['app.html','pluffyminis.html']){
  const html=readFileSync(new URL('../'+file,import.meta.url),'utf8');
  assert.match(html,/pluffy-home\.css/);assert.match(html,/pluffy-home\.js/);assert.match(html,/PLUFFY_HOME\.bind/);
 }
 const [H]=setup();assert.match(H.nav(true),/pluffy-account\.html/);assert.match(H.searchMarkup(series,true),/data-ph-query="p\.s\. &amp; friends/);
});
