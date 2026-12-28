import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
const read=f=>readFileSync(new URL('../'+f,import.meta.url),'utf8');
test('Explore has only Characters in navigation; support remains accessible via direct heart link',()=>{
 const html=read('pluffy-explore.html'), nav=html.match(/<nav class="tabs"[^>]*>(.*?)<\/nav>/s)?.[1];
 assert.equal(nav,'<a href="#characters">Characters</a>');assert.doesNotMatch(html,/id="(?:pluffyverse|extras)"/);
 assert.match(html,/id="support" hidden/);assert.match(read('pluffy-library.js'),/#support/);assert.match(html,/data-character-cards="ps"/);
 const src=read('pluffy-explore.js');
 for(const [hash,wanted] of [['','characters'],['#pluffyverse','characters'],['#extras','characters'],['#support','support']]){
  const panels=[{id:'characters',hidden:false},{id:'support',hidden:true}];
  const document={getElementById:()=>({}),querySelectorAll:q=>q==='.panel'?panels:[],addEventListener(){}};
  const window={PLUFFY:{whenReady(){}},PLUFFY_FEATURES:{el(){}},addEventListener(){}};
  runInNewContext(src,{document,window,location:{hash,search:''},URLSearchParams});
  assert.equal(panels.find(p=>!p.hidden).id,wanted);
 }
});
