import assert from 'node:assert/strict';
import {test} from 'node:test';
import {registerHooks} from 'node:module';
import {DatabaseSync} from 'node:sqlite';
import {readFileSync} from 'node:fs';
registerHooks({resolve(specifier,context,next){if(specifier==='cloudflare:workers')return {url:'data:text/javascript,export class DurableObject {}',shortCircuit:true};return next(specifier,context);}});
const {PluffyCMS,albumPanel,albumScript,albumCommentsAPI,studioAlbumComments,removeAlbumComment,publicAlbumsAPI,albumVisibility,saveAlbumVisibility}=await import('../cloudflare/studio-cms.js');
const {PluffyViewerData}=await import('../cloudflare/viewer-features.js');
const origin='https://tonysigan-rgb.github.io';
const uid='a'.repeat(64),uid2='b'.repeat(64),secret='c'.repeat(64);
function context(){const db=new DatabaseSync(':memory:');return {storage:{sql:{exec(sql,...args){const st=db.prepare(sql);if(st.columns().length)return {toArray:()=>st.all(...args)};st.run(...args);return {toArray:()=>[]};}}}};}
const stub=object=>({idFromName:key=>key,get:()=>({fetch:(url,init)=>object.fetch(new Request(url,init))})});
const file=()=>new File([Uint8Array.of(255,216,255,1,2,3)],'photo.jpg',{type:'image/jpeg'});
function form(album=''){const f=new FormData();f.set('album',album);f.set('series','ps');f.set('title','Owen & Theo');f.set('description','Behind the scenes');return f;}
async function create(cms){const f=form();f.append('album_photo',file());f.append('new_photo_caption','Owen at the fair');f.append('album_photo',file());f.append('new_photo_caption','Theo smiles');return (await cms.saveAlbum(f)).album;}

test('multi-photo captions follow each image, published snapshot stays stable, and old albums keep working',async()=>{
 const cms=new PluffyCMS(context(),{}),id=await create(cms);cms.setAlbumsVisible(true);
 assert.equal(cms.publicAlbums().length,0);
 const d=cms.albums()[0].draft;assert.equal(d.photos.length,2);assert.deepEqual(d.photos.map(p=>d.captions[p]),['Owen at the fair','Theo smiles']);
 cms.publishAlbum(id,true);let a=cms.publicAlbums()[0];assert.equal(a.photos.length,2);assert.deepEqual(a.photoCaptions,['Owen at the fair','Theo smiles']);
 const f=form(id);f.set('caption_'+d.photos[0],'Updated <caption>');f.set('remove_'+d.photos[1],'1');f.append('album_photo',file());f.append('new_photo_caption','Third image');await cms.saveAlbum(f);
 assert.deepEqual(cms.publicAlbums()[0].photoCaptions,['Owen at the fair','Theo smiles']);
 cms.publishAlbum(id,true);a=cms.publicAlbums()[0];assert.deepEqual(a.photoCaptions,['Updated <caption>','Third image']);assert.equal(a.photos[0].endsWith(d.photos[0]),true);assert.equal(a.photos[1].endsWith(d.photos[1]),false);
 const edit=cms.albums()[0].draft;delete edit.captions;cms.sql.exec('UPDATE series_albums SET draft=?,published=? WHERE album=?',JSON.stringify(edit),JSON.stringify(edit),id);
 assert.deepEqual(cms.publicAlbums()[0].photoCaptions,['','']);
 const bad=form(id);bad.append('album_photo',file());bad.append('new_photo_caption','a'.repeat(501));await assert.rejects(cms.saveAlbum(bad),/Text is too long/);
 const missing=form(id);missing.append('album_photo',file());missing.append('new_photo_caption','a');missing.append('new_photo_caption','b');await assert.rejects(cms.saveAlbum(missing),/matching caption/);
 const over=form(id);for(let i=0;i<23;i++)over.append('album_photo',file());await assert.rejects(cms.saveAlbum(over),/24 photos/);
 const html=albumPanel(cms.albums(),cms.settings(),'token',{selected:id,comments:{comments:[],nextOffset:null}});assert.match(html,/Picture caption/);assert.match(html,/multiple/);assert.match(html,/new-album-photos/);assert.doesNotThrow(()=>new Function(albumScript));
});

test('only verified viewer comments can be posted; public responses do not reveal private IDs or emails; owners and Studio can remove comments',async()=>{
 const cms=new PluffyCMS(context(),{}),id=await create(cms),objects=new Map();cms.setAlbumsVisible(true);
 const viewer={idFromName:key=>key,get:key=>{if(!objects.has(key))objects.set(key,new PluffyViewerData(context(),{}));return {fetch:(url,init)=>objects.get(key).fetch(new Request(url,init))};}};
 const env={CMS:stub(cms),VIEWER_DATA:viewer,FEATURE_LIMITER:{limit:async()=>({success:true})}};
 const buf=await crypto.subtle.digest('SHA-256',new TextEncoder().encode('pluffy-session-v1:'+secret));const hash=Buffer.from(buf).toString('hex');
 for(const user of [uid,uid2])await viewer.get('account:'+user).fetch('https://viewer.internal/session',{method:'POST',body:JSON.stringify({action:'create',hash,email:user.slice(0,1)+'@example.test'})});
 const get=()=>albumCommentsAPI(new Request('https://worker/api/album-comments?album='+id),env);
 const post=(body,who=uid,org=origin)=>albumCommentsAPI(new Request('https://worker/api/album-comments',{method:'POST',headers:{Origin:org,...(who?{Authorization:'Bearer pv1.'+who+'.'+secret}:{})},body:JSON.stringify({album:id,...body})}),env);
 assert.equal((await get()).status,404);assert.equal((await post({action:'post',text:'Draft?'})).status,404);
 cms.publishAlbum(id,true);
 assert.equal((await post({action:'post',text:'Anonymous'},null)).status,401);
 assert.equal((await post({action:'post',text:'Cross origin'},uid,'https://not-pluffy.example')).status,403);
 assert.equal((await post({action:'post',text:'Too long'.repeat(150)})).status,400);
 assert.equal((await post({action:'post',text:'Hi',displayName:'email@example.test'})).status,400);
 const r=await post({action:'post',text:'<script>alert(1)</script>',displayName:'Theo fan',uid:uid2,studio:true});assert.equal(r.status,201);const {id:comment}=await r.json();
 const publicList=await (await get()).json();assert.equal(publicList.comments.length,1);assert.equal(publicList.comments[0].name,'Theo fan');assert.equal(publicList.comments[0].text,'<script>alert(1)</script>');assert.equal(publicList.comments[0].mine,false);assert.equal(JSON.stringify(publicList).includes(uid),false);assert.equal(JSON.stringify(publicList).includes('@example.test'),false);
 assert.equal((await (await post({action:'list'})).json()).comments[0].mine,true);
 assert.equal((await post({action:'delete',id:comment,studio:true},uid2)).status,403);
 assert.equal((await post({action:'delete',id:comment})).status,200);
 assert.equal((await (await get()).json()).comments.length,0);
 const mine2=await (await post({action:'post',text:'Lovely photo'},uid2)).json();
 const mod=await studioAlbumComments(env,id);assert.equal(mod.comments[0].id,mine2.id);assert.match(mod.comments[0].name,/^Viewer /);
 const html=albumPanel(cms.albums(),cms.settings(),'token',{selected:id,comments:mod});assert.match(html,/Remove comment/);assert.match(html,/Lovely photo/);
 cms.publishAlbum(id,false);assert.equal((await get()).status,404);assert.equal((await post({action:'post',text:'Not published'})).status,404);
 const f=new URLSearchParams({album:id,comment:mine2.id});await removeAlbumComment(f,env);assert.equal((await studioAlbumComments(env,id)).comments.length,0);
});

test('home carousel appears after Browse series; public photo caption and comment sign-in UI are wired',()=>{
 const app=readFileSync(new URL('../app.html',import.meta.url),'utf8'),web=readFileSync(new URL('../pluffyminis.html',import.meta.url),'utf8'),album=readFileSync(new URL('../pluffy-albums.html',import.meta.url),'utf8');
 assert.ok(app.indexOf('id="home-album-carousel"')>app.indexOf('Browse series')&&app.indexOf('Browse series')>=0);assert.doesNotMatch(app,/href="pluffy-albums.html">Albums<\/a>/);assert.ok(web.indexOf('id="web-album-carousel"')<web.indexOf('id="gallery"'));assert.match(album,/id="large-caption"/);assert.match(album,/id="comment-form"/);assert.match(album,/pluffy-auth.js/);
});

test('the global Albums switch defaults to off, preserves publications and comments, and restores all public albums',async()=>{
 const cms=new PluffyCMS(context(),{}),id=await create(cms),env={CMS:stub(cms)};
 cms.publishAlbum(id,true);
 const media=cms.albums()[0].draft.photos[0],request=()=>publicAlbumsAPI(new Request('https://worker/api/albums'),env);
 assert.equal(await albumVisibility(env),false);
 let result=await request();assert.equal(result.headers.get('X-Pluffy-Albums-Visible'),'0');assert.deepEqual(await result.json(),[]);
 assert.equal(cms.albumCommentAccess(id),false);assert.equal(cms.albumCommentAccess(id,true),true);
 assert.equal(cms.albumMediaPublic(media),false);assert.equal(cms.albums()[0].published,true);
 assert.match(albumPanel(cms.albums(),cms.settings(),'token',{visibility:false}),/aria-checked="false" name="visible" value="1"/);
 assert.equal(await saveAlbumVisibility(new URLSearchParams({visible:'1'}),env),true);
 result=await request();assert.equal(result.headers.get('X-Pluffy-Albums-Visible'),'1');assert.match(result.headers.get('Access-Control-Expose-Headers'),/X-Pluffy-Albums-Visible/);assert.equal((await result.json())[0].id,id);
 assert.equal(cms.albumMediaPublic(media),true);assert.equal(cms.albumCommentAccess(id),true);
 assert.equal(cms.albumComments({album:id,action:'post',uid,body:'A comment',displayName:'Fan'}).status,201);
 assert.match(albumPanel(cms.albums(),cms.settings(),'token',{visibility:true}),/aria-checked="true" name="visible" value="0"/);
 assert.equal(await saveAlbumVisibility(new URLSearchParams({visible:'0'}),env),false);
 assert.deepEqual(await (await request()).json(),[]);assert.equal(cms.albumComments({album:id}).status,404);
 assert.equal((await studioAlbumComments(env,id)).comments.length,1);assert.equal(cms.albums()[0].published,true);
 await assert.rejects(saveAlbumVisibility(new URLSearchParams({visible:'bad'}),env),/Invalid album visibility/);
 await saveAlbumVisibility(new URLSearchParams({visible:'1'}),env);
 assert.equal((await (await request()).json())[0].id,id);assert.equal((await cms.albumComments({album:id}).json()).comments.length,1);
});

test('viewer album entry points are hidden until the switch is read',()=>{
 for(const f of ['app.html','pluffyminis.html','pluffy-explore.html']){
  const s=readFileSync(new URL('../'+f,import.meta.url),'utf8');
  assert.match(s,/pluffy-album-carousel.js\?v=2/);
  assert.match(s,/(?:aria-label="Albums"|data-album-link) hidden/);
 }
 const js=readFileSync(new URL('../pluffy-album-carousel.js',import.meta.url),'utf8');
 assert.match(js,/X-Pluffy-Albums-Visible/);assert.doesNotThrow(()=>new Function(js));
});
