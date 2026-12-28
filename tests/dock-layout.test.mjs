import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';import {runInNewContext} from 'node:vm';
const read=f=>readFileSync(new URL('../'+f,import.meta.url),'utf8');
const pages=['app','pluffyminis','drama','pluffy-watch','pluffy-explore','pluffy-albums','pluffy-account','pluffy-login','pluffy-notifications','pluffy-unlock','teaser','privacy','terms'];
test('all public viewer pages include the same dock stylesheet and navigation script',()=>{
 for(const page of pages){const html=read(page+'.html');assert.match(html,/pluffy-dock\.css\?v=20261228-noback/);assert.match(html,/pluffy-dock\.js\?v=20261228-dock/);}
 const css=read('pluffy-dock.css');assert.match(css,/position:fixed;z-index:75;bottom:calc\(\.65rem \+ env\(safe-area-inset-bottom,0px\)\);left:50%/);assert.match(css,/\.pluffy-fullscreen \.pluffy-mobile-dock/);assert.match(css,/--portrait-nav:var\(--pluffy-dock-space\)/);
});
test('dock active tab and all four destinations correctly reflect viewer routes',()=>{
 function setup(path,hash='',page='viewer'){
  const nodes=[],listeners={};class Node{constructor(){this.dataset={};this.attrs={};this.children=[];}append(n){this.children.push(n)}setAttribute(k,v){this.attrs[k]=v}removeAttribute(k){delete this.attrs[k]}querySelectorAll(){return this.children;}}
  let loc={pathname:path,hash,search:''};let doc={documentElement:{dataset:{pluffyPage:page},classList:{add(){}}},body:{append(n){nodes.push(n)}},readyState:'complete',getElementById:()=>null,createElement:()=>new Node()};
  runInNewContext(read('pluffy-dock.js'),{document:doc,location:loc,URLSearchParams,window:{addEventListener:(name,fn)=>listeners[name]=fn}});
  return {nodes,listeners,loc};
 }
 for(const [path,page,hash,active] of [['/','app','','home'],['/app.html','app','#/search','search'],['/app.html','app','#/series/ps','home'],['/pluffy-explore.html','viewer','','explore'],['/pluffy-account.html','viewer','','profile'],['/pluffy-watch.html','viewer','','home']]){
  const {nodes}=setup(path,hash,page);assert.equal(nodes.length,1);
  assert.deepEqual(nodes[0].children.map(x=>x.dataset.dockTab),['home','explore','search','profile']);assert.equal(nodes[0].children.find(x=>x.attrs['aria-current']==='page').dataset.dockTab,active);
  assert.equal(nodes[0].children[2].href,'app.html#/search');
 }
 const {nodes,listeners,loc}=setup('/app.html','','app');loc.hash='#/search';listeners.hashchange();assert.equal(nodes[0].children[2].attrs['aria-current'],'page');
});
test('series genres are sized to one line and search route opens the catalogue search',()=>{
 for(const page of ['app.html','pluffyminis.html'])assert.match(read(page),/class="(?:small )?ph-genre" data-fit-title/);
 assert.match(read('pluffy-home.css'),/\.ph-genre\{display:block;white-space:nowrap/);
 assert.match(read('app.html'),/location.hash==="#\/search"/);
});
