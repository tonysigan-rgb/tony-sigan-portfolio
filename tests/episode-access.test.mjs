import assert from 'node:assert/strict';
import { test } from 'node:test';
import { registerHooks } from 'node:module';
import { DatabaseSync } from 'node:sqlite';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';

registerHooks({resolve(specifier, context, next) {
  if(specifier==='cloudflare:workers')return {url:'data:text/javascript,export class DurableObject {}',shortCircuit:true};
  return next(specifier,context);
}});
const {PluffyCMS,episodeAccess,premiumEpisodeNumbers,saveCMS,cmsPanel}=await import('../cloudflare/studio-cms.js');
const {isPremium,verifiedSession,freeVideo,paidAvailability}=await import('../cloudflare/payments.js');
const {PluffyViewerData}=await import('../cloudflare/viewer-features.js');

// Cloudflare SQL writes execute eagerly, including for calls without toArray().
function context(){
  const db=new DatabaseSync(':memory:');
  return {storage:{sql:{exec(sql,...args){
    const st=db.prepare(sql);
    if(st.columns().length)return {toArray:()=>st.all(...args)};
    st.run(...args);return {toArray:()=>[]};
  }}}};
}
const stub=object=>({idFromName:k=>k,get:()=>({fetch:(url,init)=>object.fetch(new Request(url,init))})});
const send=(object,path,body)=>object.fetch(new Request('https://internal'+path,{method:'POST',body:JSON.stringify(body)}));
const epKey=n=>'P.S. I Think, I Like You/ps-ep'+String(n).padStart(2,'0')+'.mp4';
const r2=(keys=[])=>({list:async()=>({objects:keys.map(key=>({key}))}),head:async key=>keys.includes(key)?{size:10}:null,get:async key=>keys.includes(key)?{body:'0123456789'}:null});
const form=(n,access)=>{const f=new FormData();for(const [k,v] of Object.entries({series:'ps',episode:String(n),episode_access:access,song_form:'1',release:'',action:'save'}))f.set(k,v);return f;};

test('defaults and noncontiguous changes are reflected in the catalog',async()=>{
  const cms=new PluffyCMS(context(),{});
  assert.deepEqual(cms.purchaseCatalog().ps.premiumEpisodes,Array.from({length:32},(_,i)=>i+9));
  assert.equal(episodeAccess('ps',5,null),'free');
  assert.deepEqual(premiumEpisodeNumbers('i-dont-want-to-live-yet',5,{1:{access:'paid'},4:{access:'free'}},{free:2}),[1,3,5]);
  const env={CMS:stub(cms),VIDEOS:r2()};
  await saveCMS(form(3,'paid'),env);
  await saveCMS(form(9,'free'),env);
  const cfg=cms.purchaseCatalog().ps;
  assert.equal(isPremium(cfg,3),true);assert.equal(isPremium(cfg,9),false);
  assert.equal(cfg.premiumEpisodes.length,32);
  assert.match(cmsPanel('ps',cms.settings(),cms.episodes('ps'),3,'token'),/name="episode_access"/);
  const reset=form(3,'default');reset.set('action','reset');await saveCMS(reset,env);
  assert.equal(isPremium(cms.purchaseCatalog().ps,3),false);
});
test('public file cannot silently be converted to paid',async()=>{
  const cms=new PluffyCMS(context(),{});
  await assert.rejects(saveCMS(form(2,'paid'),{CMS:stub(cms),VIDEOS:r2([epKey(2)])}),/public video bucket/);
  assert.equal(isPremium(cms.purchaseCatalog().ps,2),false);
});
test('private video free delivery is release- and access-gated',async()=>{
  const cms=new PluffyCMS(context(),{});
  const env={CMS:stub(cms),VIDEOS:r2([epKey(1)]),PAID_VIDEOS:r2([epKey(9),epKey(10)])};
  await saveCMS(form(9,'free'),env);
  const req=n=>new Request('https://public/api/free-video?ep='+n,{method:'HEAD'});
  assert.equal((await freeVideo(req(9),env)).status,200);
  assert.equal((await freeVideo(req(10),env)).status,403);
  await saveCMS(form(9,'paid'),env);
  assert.equal((await freeVideo(req(9),env)).status,403);
  const f=form(10,'free');f.set('release','2099-01-01');await saveCMS(f,env);
  assert.equal((await freeVideo(req(10),env)).status,403);
  const a=await (await paidAvailability(new Request('https://public/api/paid-availability'),env)).json();
  assert.equal(a.publicEpisodes[1],true);assert.equal(a.episodes[10].released,false);
});
test('legacy Stripe grants remain valid; new version permits any valid premium episode',()=>{
  const uid='a'.repeat(64);
  const s={id:'cs_test_12345678901234567890',object:'checkout.session',livemode:false,mode:'payment',status:'complete',payment_status:'paid',currency:'usd',customer:'cus_123456789',client_reference_id:uid,amount_total:99,metadata:{app:'pluffyminis-sandbox-v3',uid,series:'ps',plan:'episode',ep:'19'}};
  assert.equal(verifiedSession(s,uid).ep,19);
  s.metadata.ep='3';assert.equal(verifiedSession(s,uid),null);
  s.metadata.app='pluffyminis-sandbox-v4';assert.equal(verifiedSession(s,uid).ep,3);
  s.livemode=true;assert.equal(verifiedSession(s,uid),null);
});

test('purchase records remain independent across series and prevent duplicate payment',async()=>{
  const account=new PluffyViewerData(context(),{}),customer='cus_123456789';
  const call=async body=>{const r=await send(account,'/purchases',body);assert.equal(r.status,200);return r.json();};
  const c=await call({action:'customer',email:'viewer@example.test'});
  await call({action:'customer_record',order:c.order,id:customer});
  const buy=async (seriesKey,plan,ep,suffix)=>{
    const data={seriesKey,plan,ep,customer},id='cs_test_1234567890'+suffix;
    const o=await call({action:'reserve',...data});
    await call({action:'record',...data,order:o.order,id});
    return call({action:'fulfill',...data,id,amount:plan==='series'?699:99});
  };
  await buy('ps','episode',3,'01');
  await buy('i-dont-want-to-live-yet','series',0,'02');
  const s=await call({action:'status'});
  assert.deepEqual(s.purchases.ps,{series:false,episodes:[3]});
  assert.deepEqual(s.purchases['i-dont-want-to-live-yet'],{series:true,episodes:[]});
  assert.equal((await call({action:'reserve',seriesKey:'ps',plan:'episode',ep:3,customer})).owned,true);
});
test('public player uses dynamic policy, not the old eight-episode boundary',async()=>{
  const mockData={catalog:{ps:{count:40,free:8,enabled:true,premiumEpisodes:[3,10]}},episodes:{9:{uploaded:true,released:true},10:{uploaded:true,released:true}},publicEpisodes:{1:true,3:true}};
  const memory={getItem:()=>null,setItem:()=>{}};
  const context={window:{},localStorage:memory,sessionStorage:memory,location:{pathname:'/app.html'},fetch:async url=>url.includes('paid-availability')?Response.json(mockData):url.includes('/api/cms')?Response.json({}):new Response(null,{status:404}),AbortController,AbortSignal,setTimeout,clearTimeout,Date,URL,URLSearchParams,console};
  runInNewContext(readFileSync(new URL('../pluffy-data.js',import.meta.url),'utf8'),context);
  const P=context.window.PLUFFY;
  await new Promise(ok=>P.whenReady(ok));
  assert.equal(P.episodes[2].paid,true);assert.equal(P.fileUrl(2),'');
  assert.equal(P.episodes[8].paid,false);assert.match(P.fileUrl(8),/api\/free-video\?ep=9$/);
  assert.equal(P.episodes[9].paid,true);assert.equal(P.fileUrl(9),'');
  assert.match(P.fileUrl(0),/ps-ep01\.mp4$/);
});
