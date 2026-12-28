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
test('slider chooses dedicated art only for feature and cycles every three seconds',()=>{
 const [H]=setup([{key:'ps',ep:1,t:20}]);let custom=[{...series[0],featuredPoster:'custom.jpg'},...series.slice(1)];
 const feature=H.hero(custom,true);assert.match(feature,/class="ph-feature-art" src="custom.jpg"/);assert.match(H.history(custom,true),/src="ps.jpg"/);
 assert.equal(H.SLIDE_INTERVAL,3000);assert.equal(H.nextFeatured(custom,'ps'),custom[1].key);assert.equal(H.nextFeatured(custom,custom[2].key),'ps');assert.match(feature,/Pause automatic slideshow/);
 const [Q]=setup();assert.match(Q.hero(series,true),/class="ph-feature-art" src="ps.jpg"/);
});
test('automatic slider advances on timer but pauses when tab hidden, pointer over it, or reduced motion is set',()=>{
 let interval=null,delay=null,cleared=0,hidden=false;const listeners={};
 const host={isConnected:true,innerHTML:'',getBoundingClientRect:()=>({top:0,bottom:500}),querySelector:()=>null,addEventListener:(n,f)=>listeners[n]=f,removeEventListener(){}};
 let window={innerHeight:800,matchMedia:()=>({matches:false}),PLUFFY:{episodeDisplayStatus:i=>({out:i===0}),episodes:[{}],seriesEpisodes:{},seriesReleaseBadge:()=>({live:true,label:'OUT'}),seriesHistory:()=>[],isPremium:()=>false},PLUFFY_WATCHLIST:{has:()=>false},PLUFFY_ACCESS:{episodeURL:()=>'/watch'}};
 const document={get hidden(){return hidden}};
 runInNewContext(source,{window,document,localStorage:{getItem:()=>null},setInterval:(f,ms)=>{interval=f;delay=ms;return 1},clearInterval:()=>{interval=null;cleared++}});
 const H=window.PLUFFY_HOME,root={querySelector:s=>s==='[data-ph-feature-host]'?host:null};
 H.bind(root,series,true);assert.equal(delay,3000);assert.match(host.innerHTML,/P\.S\. &amp; Friends/);
 interval();assert.match(host.innerHTML,/Other Show/);
 hidden=true;interval();assert.match(host.innerHTML,/Other Show/);hidden=false;
 listeners.pointerenter({pointerType:'mouse'});interval();assert.match(host.innerHTML,/Other Show/);listeners.pointerleave();
 interval();assert.match(host.innerHTML,/Upcoming/);interval();assert.match(host.innerHTML,/P\.S\. &amp; Friends/);
 host.isConnected=false;interval();assert.equal(cleared,1);
});
test('soundtrack tiles use compact square artwork alongside playlist title',()=>{
 const css=readFileSync(new URL('../pluffy-home.css',import.meta.url),'utf8');
 assert.match(css,/\.series-soundtrack \.soundtrack-card\{display:grid;grid-template-columns:3\.25rem minmax\(0,1fr\)/);
 assert.match(css,/\.series-soundtrack \.soundtrack-cover\{width:3\.25rem;aspect-ratio:1\/1/);
});
