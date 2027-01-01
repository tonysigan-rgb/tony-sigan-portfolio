// The legacy bucket is gated once its public endpoints are disabled.
export const legacyBucketPrivate=env=>env.LEGACY_VIDEO_BUCKET_PRIVATE==="1";
import { initVideoUploads, videoUploadRoute, videoUploadPanel } from "./studio-video-upload.js";
import { isPublicOrigin } from "./public-origin.js";
import { DurableObject } from "cloudflare:workers";
import { authenticatedViewer } from "./viewer-features.js";
const ORIGIN="https://tonysigan-rgb.github.io";
const DEFAULTS=[{"name":"","plot":"A drunken mistake involving secret love letters and an unexpected kiss turns Theo's academic rivalry with Raymond into something far more complicated.","release":"","tracks":[{"title":"Shut Your Mouth (and Kiss Me)","link":"https://www.epidemicsound.com/music/tracks/648d695c-02ac-4e99-b59b-52c7a2bc8efb/","by":[["Loving Caliber","https://www.epidemicsound.com/artists/loving-caliber/"]]},{"title":"Like It Like That","link":"https://www.epidemicsound.com/music/tracks/f942b50a-f928-46e7-afb3-78fe41186b85/","by":[["Mindme","https://www.epidemicsound.com/artists/mindme/"]],"feat":[["Le June","https://www.epidemicsound.com/artists/le-june/"]]}]},{"name":"","plot":"Theo struggles with the consequences of his confession as his longtime crush, Owen, and his academic rival, Raymond, begin competing for his affection.","release":"","tracks":[{"title":"A Letter to Buddy","link":"https://www.epidemicsound.com/music/tracks/c00df26c-a8eb-437a-917f-a3a575d00a47/","by":[["Holy See","https://www.epidemicsound.com/artists/holy-see/"]]},{"title":"In Love","link":"https://www.epidemicsound.com/music/tracks/6fa0f12c-9285-3148-80c3-e3c629b16ac3/","by":[["Gamma Skies","https://www.epidemicsound.com/artists/gamma-skies/"]]}]},{"name":"","plot":"As Owen and Raymond grow closer to Theo, their increasingly romantic gestures leave him questioning his true feelings.","release":"","tracks":[{"title":"Why I Try","link":"https://www.epidemicsound.com/music/tracks/42c886c7-0545-3c98-9e83-9785dd6c8f15/","by":[["Loving Caliber","https://www.epidemicsound.com/artists/loving-caliber/"]]},{"title":"Skip the Small Talk","link":"https://www.epidemicsound.com/music/tracks/87fe8bef-def0-457b-9907-788016c7f86d/","by":[["Gamma Skies","https://www.epidemicsound.com/artists/gamma-skies/"]]}]},{"name":"","plot":"Kristovian's unexpected affection complicates Theo's already tangled love life, turning a love triangle into a competition between three hearts.","release":"2026-11-09","tracks":[{"title":"Fire","link":"https://www.epidemicsound.com/music/tracks/ca5077b3-661b-46ab-b0f2-bd7cb12a9b24/","by":[["Tilden Parc","https://www.epidemicsound.com/artists/tilden-parc/"]]},{"title":"Life of the Party","link":"https://www.epidemicsound.com/music/tracks/ad98eae7-2705-4190-bdff-b2fe50b455c8/","by":[["Maybe","https://www.epidemicsound.com/artists/maybe-2/"]]},{"title":"Number One","link":"https://www.epidemicsound.com/music/tracks/5b7d1e23-e612-37f5-92c4-bf8f923fbc14/","by":[["Romaro","https://www.epidemicsound.com/artists/romaro/"]],"feat":[["Elena Persson","https://www.epidemicsound.com/artists/elena-persson/"]]}]},{"name":"","plot":"Jealousy and misunderstandings push Raymond away as Theo's growing closeness with Kristovian threatens their fragile relationship.","release":"2026-11-23","tracks":[{"title":"I Do Believe","link":"https://www.epidemicsound.com/music/tracks/6e34314d-2bbf-3115-8d35-31f5ac1c6db6/","by":[["Craig Reever","https://www.epidemicsound.com/artists/craig-reever/"]],"feat":[["Mia Niles","https://www.epidemicsound.com/artists/mia-niles/"]]},{"title":"Stay with Me","link":"https://www.epidemicsound.com/music/tracks/34ed1964-6c8c-4bb6-9633-d405f2b55e09/","by":[["IFCHAN","https://www.epidemicsound.com/artists/ifchan/"],["SCENE","https://www.epidemicsound.com/artists/scene/"]]}]},{"name":"The Wrong Person to Love","plot":"A seemingly innocent house party turns into an emotional confrontation when Raymond forces Theo to face the hearts he has unknowingly hurt.","release":"2026-11-30","tracks":[{"title":"Bad for You","link":"https://www.epidemicsound.com/music/tracks/73f51609-8331-4e98-a43f-e2ed49241b89/","by":[["Vicki Vox","https://www.epidemicsound.com/artists/vicki-vox/"]]},{"title":"Not Gonna Wake Up","link":"https://www.epidemicsound.com/music/tracks/1b4dcdcb-62e9-4d59-9103-f762b718fce6/","by":[["Mindme","https://www.epidemicsound.com/artists/mindme/"]],"feat":[["Mia Pfirrman","https://www.epidemicsound.com/artists/mia-pfirrman/"]]},{"title":"Safe and Sound","link":"https://www.epidemicsound.com/music/tracks/ec0a9f93-8587-3314-98fe-f9b9844f323d/","by":[["CLNGR","https://www.epidemicsound.com/artists/clngr/"]]}]},{"name":"","plot":"Owen feels like kissing Theo isn’t right.","release":"2026-12-07","tracks":[{"title":"Pandemonium (Tribute Version)","link":"https://www.epidemicsound.com/music/tracks/fc3c3991-66b1-3144-8790-a5fca2e75481/","by":[["Mondays","https://www.epidemicsound.com/artists/mondays/"]],"feat":[["Hanna Stone","https://www.epidemicsound.com/artists/hanna-stone/"]]},{"title":"I’ll Do It All over Again","link":"https://www.epidemicsound.com/music/tracks/a7fe5f30-0723-4181-a74a-db3d344c3ee3/","by":[["Mindme","https://www.epidemicsound.com/artists/mindme/"]]}]},{"name":"","plot":"","release":"2026-12-14","tracks":[]},{"name":"","plot":"","release":"2026-12-21","tracks":[]},{"name":"","plot":"","release":"2026-12-28","tracks":[]},{"name":"","plot":"","release":"2027-01-04","tracks":[]},{"name":"","plot":"","release":"2027-01-11","tracks":[]},{"name":"","plot":"","release":"2027-01-18","tracks":[]},{"name":"","plot":"","release":"2027-01-25","tracks":[]},{"name":"","plot":"","release":"2027-02-01","tracks":[]},{"name":"","plot":"","release":"2027-02-08","tracks":[]},{"name":"","plot":"","release":"2027-02-15","tracks":[]},{"name":"","plot":"","release":"2027-02-22","tracks":[]},{"name":"","plot":"","release":"2027-03-01","tracks":[]},{"name":"","plot":"","release":"2027-03-08","tracks":[]},{"name":"","plot":"","release":"2027-03-15","tracks":[]},{"name":"","plot":"","release":"2027-03-22","tracks":[]},{"name":"","plot":"","release":"2027-03-29","tracks":[]},{"name":"","plot":"","release":"2027-04-05","tracks":[]},{"name":"","plot":"","release":"2027-04-12","tracks":[]},{"name":"","plot":"","release":"2027-04-19","tracks":[]},{"name":"","plot":"","release":"2027-04-26","tracks":[]},{"name":"","plot":"","release":"2027-05-03","tracks":[]},{"name":"","plot":"","release":"2027-05-10","tracks":[]},{"name":"","plot":"","release":"2027-05-17","tracks":[]},{"name":"","plot":"","release":"2027-05-24","tracks":[]},{"name":"","plot":"","release":"2027-05-31","tracks":[]},{"name":"","plot":"","release":"2027-06-07","tracks":[]},{"name":"","plot":"","release":"2027-06-14","tracks":[]},{"name":"","plot":"","release":"2027-06-21","tracks":[]},{"name":"","plot":"","release":"2027-06-28","tracks":[]},{"name":"","plot":"","release":"2027-07-05","tracks":[]},{"name":"","plot":"","release":"2027-07-12","tracks":[]},{"name":"","plot":"","release":"2027-07-19","tracks":[]},{"name":"","plot":"","release":"2027-07-26","tracks":[]}];
const TEASER_DEFAULTS={ps:{title:"P.S. I Think, I Like You",id:"3OxIWTSi5Rs"},"i-dont-want-to-live-yet":{title:"I Don't Want to Live (Yet)",id:""}};
export const SERIES={
  ps:{title:TEASER_DEFAULTS.ps.title,poster:"assets/projects/ps-i-like-you-poster.jpg",synopsis:"Some feelings don't arrive all at once — they sneak in, one small moment at a time. A slow-burn romance told in bite-sized episodes.",count:40,status:"ongoing",characters:[{id:"theo",name:"Theophilus Lim (Theo)",bio:"International University student president. An academic achiever whose private feelings become unexpectedly complicated."},{id:"raymond",name:"Raymond Yeo",bio:"Theo's academic rival. Competition gives way to feelings neither finds easy to express."},{id:"owen",name:"Owen Chen",bio:"Theo's longtime crush. He pursues Theo while learning to respect his boundaries."},{id:"kristovian",name:"Kristovian",bio:"An exchange student and gentle friend caught in Theo's complicated love life."}]},
  "i-dont-want-to-live-yet":{title:TEASER_DEFAULTS["i-dont-want-to-live-yet"].title,poster:"assets/projects/i-dont-want-to-live-yet-poster.webp",synopsis:"An upcoming pluffyminis original set in the universe of P.S. I Think, I Like You. Featuring Antonio Lopez and Dustin Tao.",count:0,status:"upcoming",characters:[{id:"antonio",name:"Antonio Lopez",bio:"27 · Film producer"},{id:"dustin",name:"Dustin Tao",bio:"27 · Doctor"}]}
};
export const MAX_EPISODES=999;
const STATUSES={publish:"Publish",ongoing:"Ongoing",upcoming:"Upcoming",completed:"Completed"};
const builtin=k=>typeof k==="string"&&Object.hasOwn(SERIES,k);
export const seriesKey=k=>typeof k==="string"&&(builtin(k)||/^s-[a-f0-9]{32}$/.test(k));
const albumKey=k=>typeof k==="string"&&/^a-[a-f0-9]{32}$/.test(k);
const MAX_ALBUM_PHOTOS=24,MAX_ALBUMS=200,MAX_CAPTION=500,COMMENT_PAGE=50;
const commentKey=k=>typeof k==="string"&&/^c-[a-f0-9]{32}$/.test(k);
const viewerKey=k=>typeof k==="string"&&/^[a-f0-9]{64}$/.test(k);
const commentOffset=n=>Number.isSafeInteger(n)&&n>=0&&n<=100000?n:null;
const mediaKey=k=>typeof k==="string"&&/^m-[a-f0-9]{32}$/.test(k);
const uuid=prefix=>prefix+crypto.randomUUID().replace(/-/g,"");
const MAX_IMAGE=750000,MAX_CHARACTERS=24;
const hasProfile=(settings,k)=>seriesKey(k)&&Object.hasOwn(settings,k);
const baseProfile=k=>builtin(k)?{title:SERIES[k].title,synopsis:SERIES[k].synopsis,poster:SERIES[k].poster,characters:SERIES[k].characters.map(c=>({...c}))}:null;
const defaultCategory=key=>key==="ps"?"BL ROMCOM · SLOW-BURN":key==="i-dont-want-to-live-yet"?"BL · SLICE OF LIFE":"PLUFFYMINIS ORIGINAL";
const defaultUniverse=key=>["ps","i-dont-want-to-live-yet","s-ecb0111b042e4126b5abc063a31a9cda"].includes(key)?"P.S. Universe":"";
const profileUniverse=(p,key)=>typeof p?.universe==="string"?p.universe:defaultUniverse(key);
const DEFAULT_PS_PLAYLIST="https://www.epidemicsound.com/playlist/73t08f4w20qjr9vem29r618nku6jr8bw/";
const profilePlaylist=(p,key)=>typeof p?.soundtrackPlaylist==="string"?p.soundtrackPlaylist:key==="ps"?DEFAULT_PS_PLAYLIST:"";
function validateSoundtrackPlaylist(value){
  const raw=text(value??"",2000);if(!raw)return "";
  let u;try{u=new URL(raw);}catch{throw Error("Enter a valid Epidemic Sound playlist URL.");}
  if(u.protocol!=="https:"||!["www.epidemicsound.com","epidemicsound.com"].includes(u.hostname)||u.username||u.password||u.port||!/^\/playlist\/[A-Za-z0-9_-]+\/?$/.test(u.pathname))throw Error("Use an official Epidemic Sound playlist link, not an individual song link.");
  return u.href;
}
function musicURL(value,platform,kind){
  if(typeof value!=="string"||!value)return "";
  try{
    const u=new URL(value),h=u.hostname;
    if(u.protocol!=="https:"||u.username||u.password||u.port)return "";
    const id="[A-Za-z0-9_-]+",yt=/^[A-Za-z0-9_-]{11}$/;
    // Accept only explicitly pasted, official track embed URLs; never infer embeds from ordinary links.
    if(kind==="track"&&platform==="spotify"&&h==="open.spotify.com"&&/^\/embed\/track\/[A-Za-z0-9]{22}\/?$/.test(u.pathname))return u.origin+u.pathname.replace(/\/$/,"");
    if(kind==="track"&&platform==="youtube"&&["www.youtube.com","youtube.com","www.youtube-nocookie.com","youtube-nocookie.com"].includes(h)&&/^\/embed\/[A-Za-z0-9_-]{11}\/?$/.test(u.pathname))return u.origin+u.pathname.replace(/\/$/,"");
    if(platform==="spotify"&&h==="open.spotify.com"&&new RegExp("^/(?:intl-[a-z-]+/)?"+(kind==="playlist"?"playlist":"track")+"/"+id+"/?$").test(u.pathname))return u.href;
    if(platform==="youtube"&&["youtube.com","www.youtube.com","m.youtube.com","music.youtube.com"].includes(h)){
      if(kind==="playlist"&&["/playlist","/watch"].includes(u.pathname)&&new RegExp("^"+id+"$").test(u.searchParams.get("list")||""))return u.href;
      if(kind==="track"&&((u.pathname==="/watch"&&yt.test(u.searchParams.get("v")||""))||(/^\/shorts\/[A-Za-z0-9_-]{11}\/?$/.test(u.pathname))))return u.href;
    }
    if(platform==="youtube"&&kind==="track"&&h==="youtu.be"&&yt.test(u.pathname.slice(1)))return u.href;
    if(kind==="track"&&platform==="apple"&&["music.apple.com","embed.music.apple.com"].includes(h)&&/^\/[a-z]{2}\/(?:song|album)\/[^/]+\/\d+\/?$/i.test(u.pathname)){
      const track=u.searchParams.get("i");if(u.pathname.includes("/album/")&&!/^\d+$/.test(track||""))return "";
      return u.origin+u.pathname+(track&&/^\d+$/.test(track)?"?i="+track:"");
    }
    if(kind==="track"&&platform==="soundcloud"){
      if(["soundcloud.com","www.soundcloud.com"].includes(h)&&/^\/[A-Za-z0-9_-]+\/[A-Za-z0-9_-]+\/?$/.test(u.pathname))return u.href;
      if(["on.soundcloud.com","snd.sc"].includes(h)&&/^\/[A-Za-z0-9_-]+\/?$/.test(u.pathname))return u.href;
      if(h==="w.soundcloud.com"&&/^\/player\/?$/.test(u.pathname)){
        const nested=new URL(u.searchParams.get("url")||"");if(nested.username||nested.password||nested.port||!["https:","http:"].includes(nested.protocol))return "";
        const valid=nested.hostname==="api.soundcloud.com"&&/^\/tracks\/\d+\/?$/.test(nested.pathname)||nested.hostname==="soundcloud.com"&&/^\/[A-Za-z0-9_-]+\/[A-Za-z0-9_-]+\/?$/.test(nested.pathname);
        if(valid){nested.protocol="https:";const player=new URL("https://w.soundcloud.com/player/");player.searchParams.set("url",nested.origin+nested.pathname);player.searchParams.set("show_artwork","true");player.searchParams.set("auto_play","false");return player.href;}
      }
    }
    if(platform==="epidemic"&&["www.epidemicsound.com","epidemicsound.com"].includes(h)&&new RegExp("^/"+(kind==="playlist"?"playlist":"music/tracks")+"/"+id+"/?$").test(u.pathname))return u.href;
  }catch{}
  return "";
}
const extraPlaylist=(p,platform)=>typeof p?.[platform+"Playlist"]==="string"?p[platform+"Playlist"]:"";
function validateMusicURL(value,platform,kind){
  const raw=text(value??"",2000);if(!raw)return "";
  const url=musicURL(raw,platform,kind);if(!url)throw Error("Use an official "+(platform==="spotify"?"Spotify":platform==="youtube"?"YouTube":"Epidemic Sound")+" "+kind+" URL.");
  return url;
}
function publicPlaylist(p,key){try{return validateSoundtrackPlaylist(profilePlaylist(p,key));}catch{return "";}}
const playerLogoOf=(p,key)=>typeof p?.playerLogo==="string"?p.playerLogo:key==="ps"?"assets/ps-logo-white.png":"";
const cleanProfile=p=>({title:p.title,synopsis:p.synopsis,poster:p.poster||"",...(typeof p.category==="string"?{category:p.category}:{}),characters:p.characters.map(c=>({id:c.id,name:c.name,bio:c.bio,photo:c.photo||""}))});
const publishedMedia=p=>[p?.poster,p?.featuredPoster,p?.playerLogo,p?.soundtrackCover,...(p?.characters||[]).map(c=>c.photo)].filter(mediaKey);
const mediaURL=(v,pub=false)=>mediaKey(v)?(pub?"https://pluffy-studio.tonysigan.workers.dev/api/media/":"/media/")+v:typeof v==="string"&&(v==="assets/ps-logo-white.png"||/^assets\/projects\/[a-zA-Z0-9_.%-]+$/.test(v))?"https://pluffyminis.tonysiganlapok.com/"+v:"";
export const seriesArtwork=(profile,cls="series-cover")=>{const src=mediaURL(profile?.poster);return src?'<img class="'+cls+'" src="'+esc(src)+'" alt="">':'<span class="'+cls+' artwork-placeholder" aria-hidden="true">▶</span>';};
async function readImage(file){
  if(!file||typeof file==="string"||file.size===0)return null;
  if(file.size>MAX_IMAGE)throw Error("Image is too large. Please use JPEG, PNG or WebP under 750 KB, or allow the form to compress it.");
  const data=await file.arrayBuffer(),b=new Uint8Array(data);let mime="";
  if(b.length>=3&&b[0]===255&&b[1]===216&&b[2]===255)mime="image/jpeg";
  else if(b.length>=8&&[137,80,78,71,13,10,26,10].every((v,i)=>b[i]===v))mime="image/png";
  else if(b.length>=12&&String.fromCharCode(...b.slice(0,4))==="RIFF"&&String.fromCharCode(...b.slice(8,12))==="WEBP")mime="image/webp";
  if(!mime)throw Error("Only JPEG, PNG and WebP images are supported.");
  return {data,mime};
}
function readPublicProfile(profile,key){const p=cleanProfile(profile);return {...p,universe:profileUniverse(profile,key),poster:mediaURL(p.poster,true)||"drama-icon.png",featuredPoster:mediaURL(profile.featuredPoster,true),playerLogo:mediaURL(playerLogoOf(profile,key),true),soundtrackPlaylist:publicPlaylist(profile,key),spotifyPlaylist:musicURL(extraPlaylist(profile,"spotify"),"spotify","playlist"),youtubePlaylist:musicURL(extraPlaylist(profile,"youtube"),"youtube","playlist"),soundtrackCover:mediaURL(profile.soundtrackCover,true),characters:p.characters.map(c=>({...c,photo:mediaURL(c.photo,true)}))};}
const validStatus=k=>typeof k==="string"&&Object.hasOwn(STATUSES,k);
const statusBadge=k=>'<span class="production-status st-'+k+'">'+STATUSES[k]+'</span>';
const statusOptions=(current,automatic="")=>(automatic?'<option value=""'+(!current?' selected':'')+'>Automatic ('+STATUSES[automatic]+')</option>':'')+Object.entries(STATUSES).map(([k,v])=>'<option value="'+k+'"'+(current===k?' selected':'')+'>'+v+'</option>').join("");
// "free" in older saved overrides meant guest for EP01–03 and sign-in otherwise.
// "guest" is the explicit, episode-independent Free choice going forward.
export const episodeAccess=(key,n,override)=>override?.access==="paid"?"paid":override?.access==="login"?"login":override?.access==="guest"?"free":override?.access==="free"?(n<=3?"free":"login"):n<=3?"free":n<=8?"login":"paid";
export const episodeNumber=(key,n)=>seriesKey(key)&&Number.isInteger(n)&&n>=1&&n<=(key==="ps"?40:MAX_EPISODES);
export const episodePrefix=key=>key==="ps"?"P.S. I Think, I Like You/":"series/"+key+"/";
export const episodeStorageKey=(key,n)=>episodePrefix(key)+(key==="ps"?"ps-ep":"ep")+String(n).padStart(2,"0")+".mp4";
export function premiumEpisodeNumbers(key,count,overrides={},config){
  return Array.from({length:count},(_,i)=>i+1).filter(n=>episodeAccess(key,n,overrides[n],config)==="paid");
}
const defaultEpisode=(series,n)=>series==="ps"&&DEFAULTS[n-1]?DEFAULTS[n-1]:{name:"",plot:"",release:"",tracks:[]};
const videoId=/^[A-Za-z0-9_-]{11}$/;
export function parseTeaser(value){
  const v=text(value,2000);
  if(!v)return "";
  if(videoId.test(v))return v;
  let u;try{u=new URL(v);}catch{throw Error("Enter a valid YouTube video URL or 11-character video ID.");}
  if(u.protocol!=="https:"||u.username||u.password||u.port)throw Error("Use an HTTPS YouTube link.");
  const parts=u.pathname.split("/").filter(Boolean);
  let id="";
  if(u.hostname==="youtu.be"&&parts.length===1)id=parts[0];
  else if(["youtube.com","www.youtube.com","m.youtube.com","www.youtube-nocookie.com","youtube-nocookie.com"].includes(u.hostname)){
    if(u.pathname==="/watch")id=u.searchParams.get("v")||"";
    else if(parts.length===2&&["shorts","embed","live"].includes(parts[0]))id=parts[1];
  }
  if(!videoId.test(id))throw Error("Use a YouTube watch, Shorts, share or embed link.");
  return id;
}
const esc=v=>String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const episode=x=>/^\d{1,3}$/.test(String(x))&&Number(x)>=1&&Number(x)<=MAX_EPISODES?Number(x):0;
const validCount=x=>Number.isInteger(x)&&x>=0&&x<=MAX_EPISODES;
const readCount=x=>typeof x==="string"&&/^\d{1,3}$/.test(x)&&validCount(Number(x))?Number(x):null;
const stub=env=>env.CMS.get(env.CMS.idFromName("pluffy-cms-v1"));
const text=(v,max)=>{if(typeof v!=="string"||v.length>max)throw Error("Text is too long or invalid.");return v.trim();};
function link(v,kind){
  if(!v)return "";
  const u=new URL(v);
  if(u.protocol!=="https:"||!["www.epidemicsound.com","epidemicsound.com"].includes(u.hostname)||u.username||u.password||u.port||!u.pathname.startsWith("/"+kind+"/"))throw Error("Use an official Epidemic Sound URL.");
  return u.href;
}
function singer(t){
  const names=items=>(items||[]).map(a=>a[0]).join(", ");
  const by=names(t.by),feat=names(t.feat);
  return by+(feat?(by?" feat. ":"")+feat:"");
}
function validateTracks(form,previous){
  const titles=form.getAll("song_title"),singers=form.getAll("song_singer"),links=form.getAll("song_link"),spotify=form.getAll("song_spotify"),youtube=form.getAll("song_youtube");
  const unified=form.getAll("song_sources");
  if(form.has("source_form")||unified.length){
    if(form.get("song_form")!=="1"||titles.length!==singers.length||unified.length!==titles.length||titles.length>25)throw Error("Invalid soundtrack form (maximum 25 songs).");
    const tracks=[];
    for(let i=0;i<titles.length;i++){
      const title=text(titles[i],200),artist=text(singers[i],1000),raw=text(unified[i],12000);
      if(!title&&!artist&&!raw)continue;
      if(!title||!artist||!raw)throw Error("Enter title, artist and at least one official music link.");
      const rows=raw.split(/\r?\n/).map(x=>x.trim()).filter(Boolean);
      if(rows.length>10)throw Error("Maximum 10 source links per song.");
      const sources=[];
      for(const row of rows){const url=["epidemic","spotify","youtube","apple","soundcloud"].map(p=>musicURL(row,p,"track")).find(Boolean);if(!url)throw Error("Use official Epidemic Sound, Spotify, YouTube, Apple Music or SoundCloud URLs (one per line) for "+title+".");if(!sources.includes(url))sources.push(url);}
      const old=(previous||[]).find(t=>t.title===title&&singer(t)===artist);
      const track={...old,title,by:old?.by||[[artist,""]],sources,link:sources.find(x=>musicURL(x,"epidemic","track"))||sources[0]};
      for(const [field,p] of [["spotifyLink","spotify"],["youtubeLink","youtube"],["appleMusicLink","apple"],["soundcloudLink","soundcloud"]]){const found=sources.filter(x=>musicURL(x,p,"track")),embed=found.find(x=>/\/embed(?:\/|$)|embed\.music\.apple\.com|w\.soundcloud\.com\/player/.test(x));if(found.length)track[field]=embed||found[0];else delete track[field];}
      tracks.push(track);
    }
    return tracks;
  }

  if(form.get("song_form")!=="1")throw Error("Please reload Studio before saving.");
  if(titles.length!==singers.length||titles.length!==links.length||titles.length>25||(spotify.length&&spotify.length!==titles.length)||(youtube.length&&youtube.length!==titles.length))throw Error("Invalid soundtrack form (maximum 25 songs).");
  const tracks=[];
  for(let i=0;i<titles.length;i++){
    const title=text(titles[i],200),artist=text(singers[i],1000),raw=text(links[i],2000);
    const spotifyRaw=spotify.length?text(spotify[i],2000):"",youtubeRaw=youtube.length?text(youtube[i],2000):"";
    if(!title&&!artist&&!raw&&!spotifyRaw&&!youtubeRaw)continue;
    const old=(previous||[]).find(t=>t.title===title&&singer(t)===artist&&(t.link||"")===raw);
    const spotifyLink=spotify.length?validateMusicURL(spotifyRaw,"spotify","track"):(old?.spotifyLink||"");
    const youtubeLink=youtube.length?validateMusicURL(youtubeRaw,"youtube","track"):(old?.youtubeLink||"");
    if(!title||!artist||(!raw&&!spotifyLink&&!youtubeLink))throw Error("Please enter the title, artist and at least one official song link for song "+(i+1)+".");
    const primary=raw?(musicURL(raw,"epidemic","track")||musicURL(raw,"spotify","track")||musicURL(raw,"youtube","track")):"";
    if(raw&&!primary&&!old)throw Error("Use an official Epidemic Sound, Spotify or YouTube song URL.");
    const track={...old,title,link:old?.link||primary,by:old?.by||[[artist,""]]};
    if(spotifyLink)track.spotifyLink=spotifyLink;else delete track.spotifyLink;
    if(youtubeLink)track.youtubeLink=youtubeLink;else delete track.youtubeLink;
    tracks.push(track);
  }
  return tracks;
}
function validate(form,previous,includeTracks=true){
  const n=episode(form.get("episode"));
  if(!n)throw Error("Invalid episode.");
  const name=text(form.get("name")||"",160),plot=text(form.get("plot")||"",2000),release=text(form.get("release")||"",10);
  if(release&&(!/^\d{4}-\d{2}-\d{2}$/.test(release)||!Number.isFinite(Date.parse(release))||new Date(release).toISOString().slice(0,10)!==release))throw Error("Invalid release date.");
  const tracks=includeTracks?validateTracks(form,previous):undefined;
  const status=form.get("production_status")||"";if(status&&!validStatus(status))throw Error("Invalid production status.");
  const access=form.get("episode_access")||"default";
  if(!["default","free","guest","login","paid"].includes(access))throw Error("Choose Free, Login required, Paid or Series default.");
  return {n,name,plot,release,...(includeTracks?{tracks}:{}),status,access};
}
function songRow(t={}){
  const sources=[...new Set([...(Array.isArray(t.sources)?t.sources:[]),t.link,t.spotifyLink,t.youtubeLink,t.appleMusicLink,t.soundcloudLink].filter(Boolean))].join("\n");
  return '<fieldset class="song-row"><legend>Song</legend><label>Title<input name="song_title" maxlength="200" value="'+esc(t.title||"")+'" placeholder="Song title"></label><label>Singer / artist<input name="song_singer" maxlength="1000" value="'+esc(singer(t))+'" placeholder="Singer or artist name"></label><label>Song sources (one URL per line)<textarea name="song_sources" rows="4" maxlength="12000" placeholder="Paste official Epidemic Sound, Spotify, YouTube, Apple Music or SoundCloud URLs">'+esc(sources)+'</textarea></label><p class="muted">The platform is detected from each link. Paste an official embed URL to enable inline listening.</p><button type="button" class="remove-song">Remove song</button></fieldset>';
}
export const cmsFormScript = '(()=>{const list=document.getElementById("songs"),add=document.getElementById("add-song"),template=document.getElementById("song-template");if(!list||!add||!template)return;const sync=()=>{add.disabled=list.children.length>=25;};add.addEventListener("click",()=>{if(list.children.length>=25)return;list.append(template.content.cloneNode(true));list.lastElementChild.querySelector("input").focus();sync();});list.addEventListener("click",e=>{const b=e.target.closest(".remove-song");if(b){b.closest(".song-row").remove();sync();add.focus();}});sync();})();';
export class PluffyCMS extends DurableObject{
  constructor(ctx,env){super(ctx,env);this.ctx=ctx;this.sql=ctx.storage.sql;this.videoUploadEnv=env;initVideoUploads(this);this.sql.exec("CREATE TABLE IF NOT EXISTS episode_overrides (ep INTEGER PRIMARY KEY, value TEXT NOT NULL, updated TEXT NOT NULL)");this.sql.exec("CREATE TABLE IF NOT EXISTS series_teasers (series TEXT PRIMARY KEY, video_id TEXT NOT NULL, updated TEXT NOT NULL)");this.sql.exec("CREATE TABLE IF NOT EXISTS series_settings (series TEXT PRIMARY KEY, episode_count INTEGER NOT NULL, status TEXT NOT NULL, updated TEXT NOT NULL)");this.sql.exec("CREATE TABLE IF NOT EXISTS series_episode_overrides (series TEXT NOT NULL, ep INTEGER NOT NULL, value TEXT NOT NULL, updated TEXT NOT NULL, PRIMARY KEY(series,ep))");this.sql.exec("CREATE TABLE IF NOT EXISTS series_profiles (series TEXT PRIMARY KEY, draft TEXT NOT NULL, published TEXT, updated TEXT NOT NULL)");this.sql.exec("CREATE TABLE IF NOT EXISTS studio_media (id TEXT PRIMARY KEY, series TEXT NOT NULL, mime TEXT NOT NULL, bytes BLOB NOT NULL, created TEXT NOT NULL)");this.sql.exec("CREATE TABLE IF NOT EXISTS series_albums (album TEXT PRIMARY KEY, draft TEXT NOT NULL, published TEXT, updated TEXT NOT NULL)");this.sql.exec("CREATE TABLE IF NOT EXISTS album_comments (id TEXT PRIMARY KEY, album TEXT NOT NULL, uid TEXT NOT NULL, display_name TEXT NOT NULL, body TEXT NOT NULL, created INTEGER NOT NULL)");this.sql.exec("CREATE INDEX IF NOT EXISTS album_comments_recent ON album_comments(album,created DESC,id DESC)");this.sql.exec("CREATE INDEX IF NOT EXISTS album_comments_author ON album_comments(uid,created DESC)");this.sql.exec("CREATE TABLE IF NOT EXISTS platform_settings (key TEXT PRIMARY KEY, value TEXT NOT NULL)");}
  profileRows(){return this.sql.exec("SELECT series,draft,published FROM series_profiles ORDER BY rowid").toArray();}
  profile(k){const r=this.sql.exec("SELECT draft,published FROM series_profiles WHERE series=?",k).toArray()[0];return r?{draft:JSON.parse(r.draft),published:r.published?JSON.parse(r.published):null}:{draft:baseProfile(k),published:null};}
  publicProfiles(){
    return Object.fromEntries(this.profileRows().filter(r=>seriesKey(r.series)&&r.published).map(r=>[r.series,readPublicProfile(JSON.parse(r.published),r.series)]));
  }
  purchaseCatalog(){
    const profiles=this.publicProfiles(),settings=this.settings(),keys=[...Object.keys(SERIES),...Object.keys(profiles).filter(k=>!builtin(k))];
    return Object.fromEntries(keys.map(key=>{
      const p=this.profile(key).published||baseProfile(key),pub=readPublicProfile(p,key);
      // The creator can change episode counts in Series settings independently of publishing a profile.
       // Playback, R2 inventory, and the public episode list must honor that live count.
       const count=key==="ps"?40:validCount(settings[key]?.count)?settings[key].count:validCount(p.purchase?.count)?p.purchase.count:SERIES[key]?.count||0;
      const free=Math.min(8,count),overrides=this.episodes(key);
      const premiumEpisodes=premiumEpisodeNumbers(key,count,overrides),loginEpisodes=Array.from({length:count},(_,i)=>i+1).filter(n=>episodeAccess(key,n,overrides[n])==="login");
      const episodeInfo=Object.fromEntries(Object.entries(overrides).filter(([n])=>Number(n)<=count).map(([n,v])=>[n,{name:v.name||"",plot:v.plot||"",release:v.release||"",tracks:Array.isArray(v.tracks)?v.tracks.slice(0,25):[]}]));
      return [key,{title:pub.title,poster:pub.poster,featuredPoster:pub.featuredPoster,playerLogo:pub.playerLogo,soundtrackPlaylist:pub.soundtrackPlaylist,spotifyPlaylist:pub.spotifyPlaylist,youtubePlaylist:pub.youtubePlaylist,soundtrackCover:pub.soundtrackCover,enabled:premiumEpisodes.length>0,count,free,guestEpisodes:Math.min(3,count),premiumEpisodes,loginEpisodes,episodeInfo}];
    }));
  }
  siteStatuses(){
    const value=key=>this.sql.exec("SELECT value FROM platform_settings WHERE key=?",key).toArray()[0]?.value;
    const parse=v=>{if(v!=="0"&&v!=="1")throw Error("Invalid platform status");return v==="1";};
    const legacy=value("site_live")??"1"; // Preserve existing settings until each switch is first used.
    return {primary:parse(value("site_live_primary")??legacy),backup:parse(value("site_live_backup")??legacy)};
  }
  siteLive(){const sites=this.siteStatuses();return sites.primary||sites.backup;}
  setSiteLive(live,site="both"){
    if(typeof live!=="boolean"||!["primary","backup","both"].includes(site))throw Error("Invalid site status.");
    const set=key=>this.sql.exec("INSERT INTO platform_settings(key,value) VALUES(?,?) ON CONFLICT(key) DO UPDATE SET value=excluded.value",key,live?"1":"0");
    if(site==="both"){set("site_live");set("site_live_primary");set("site_live_backup");}else set("site_live_"+site);
    return live;
  }
  festiveTheme(){
    const value=this.sql.exec("SELECT value FROM platform_settings WHERE key=?","festive_theme").toArray()[0]?.value;
    return value===undefined?"new-year":validFestiveTheme(value)?value:"off";
  }
  setFestiveTheme(theme){
    if(!validFestiveTheme(theme))throw Error("Invalid festive theme.");
    this.sql.exec("INSERT INTO platform_settings(key,value) VALUES(?,?) ON CONFLICT(key) DO UPDATE SET value=excluded.value","festive_theme",theme);
    return theme;
  }
  albumsVisible(){return this.sql.exec("SELECT value FROM platform_settings WHERE key=?","albums_visible").toArray()[0]?.value==="1";}
  setAlbumsVisible(visible){if(typeof visible!=="boolean")throw Error("Invalid album visibility.");this.sql.exec("INSERT INTO platform_settings(key,value) VALUES(?,?) ON CONFLICT(key) DO UPDATE SET value=excluded.value","albums_visible",visible?"1":"0");return visible;}
  albumRows(){return this.sql.exec("SELECT album,draft,published,updated FROM series_albums ORDER BY updated DESC, rowid DESC").toArray();}
  albums(){return this.albumRows().filter(r=>albumKey(r.album)).map(r=>{const draft=JSON.parse(r.draft),published=r.published?JSON.parse(r.published):null;return {id:r.album,draft,published:!!published,draftChanged:!published||JSON.stringify(draft)!==JSON.stringify(published),updated:r.updated};});}
  albumSeriesPublic(key){return builtin(key)||!!this.profile(key).published;}
  publicAlbums(){if(!this.albumsVisible())return [];return this.albumRows().filter(r=>albumKey(r.album)&&r.published).flatMap(r=>{
    const a=JSON.parse(r.published);if(!seriesKey(a.series)||!this.albumSeriesPublic(a.series))return [];
    const profile=this.profile(a.series).published||baseProfile(a.series);
    if(!profile)return [];
    const ids=a.photos.filter(mediaKey);
    return [{id:r.album,series:a.series,seriesTitle:profile.title,title:a.title,description:a.description,photos:ids.map(id=>mediaURL(id,true)),photoCaptions:ids.map(id=>a.captions?.[id]||""),updated:r.updated}];
  });}
  async saveAlbum(form){
    const raw=form.get("album")||"",existing=raw?this.albumRows().find(r=>r.album===raw):null;
    if(raw&&(!albumKey(raw)||!existing))throw Error("Unknown album.");
    if(!existing&&this.albumRows().length>=MAX_ALBUMS)throw Error("Album limit reached.");
    const series=form.get("series"),settings=this.settings();
    if(!hasProfile(settings,series))throw Error("Choose a series from the dropdown.");
    const title=text(form.get("title")||"",160),description=text(form.get("description")||"",2000);
    if(!title)throw Error("Enter an album title.");
    const current=existing?JSON.parse(existing.draft):{photos:[]};
    const photos=current.photos.filter(id=>mediaKey(id)&&form.get("remove_"+id)!=="1"),uploads=[],captions={};
    for(const id of photos)captions[id]=text(form.get("caption_"+id)??current.captions?.[id]??"",MAX_CAPTION);
    const files=form.getAll("album_photo").filter(f=>typeof f!=="string"&&f.size>0);
    if(files.length+photos.length>MAX_ALBUM_PHOTOS)throw Error("An album can contain up to 24 photos. Remove some or create another album.");
    const newCaptions=form.getAll("new_photo_caption");
    if(newCaptions.length&&newCaptions.length!==files.length)throw Error("Each selected photo must have a matching caption field.");
    for(let i=0;i<files.length;i++){const data=await readImage(files[i]);if(data){const id=uuid("m-");photos.push(id);captions[id]=text(newCaptions[i]??"",MAX_CAPTION);uploads.push({id,...data});}}
    const key=existing?existing.album:uuid("a-"),draft={series,title,description,photos,captions},now=new Date().toISOString();
    const write=()=>{for(const img of uploads)this.sql.exec("INSERT INTO studio_media VALUES(?,?,?,?,?)",img.id,series,img.mime,img.data,now);this.sql.exec("INSERT INTO series_albums VALUES(?,?,NULL,?) ON CONFLICT(album) DO UPDATE SET draft=excluded.draft,updated=excluded.updated",key,JSON.stringify(draft),now);};
    if(this.ctx?.storage?.transactionSync)this.ctx.storage.transactionSync(write);else write();
    return {album:key};
  }
  publishAlbum(key,show){
    const row=albumKey(key)&&this.albumRows().find(r=>r.album===key);if(!row)throw Error("Unknown album.");
    if(!show){this.sql.exec("UPDATE series_albums SET published=NULL,updated=? WHERE album=?",new Date().toISOString(),key);return;}
    const draft=JSON.parse(row.draft);if(!this.albumSeriesPublic(draft.series))throw Error("Publish this series before publishing its album.");
    if(!draft.photos.length)throw Error("Add at least one photo before publishing.");
    this.sql.exec("UPDATE series_albums SET published=?,updated=? WHERE album=?",row.draft,new Date().toISOString(),key);
  }
  albumCommentAccess(album,studio=false){
    if(!albumKey(album))return false;
    const row=this.sql.exec("SELECT published FROM series_albums WHERE album=?",album).toArray()[0];
    if(!row)return false;if(studio)return true;if(!this.albumsVisible()||!row.published)return false;
    const a=JSON.parse(row.published);return seriesKey(a.series)&&this.albumSeriesPublic(a.series);
  }
  albumComments({album,action="list",uid=null,offset=0,id,body,displayName,studio=false}){
    const fail=(error,status=400)=>Response.json({error},{status});
    if(!this.albumCommentAccess(album,studio))return fail("Album not available.",404);
    if(action==="list"){
      if(commentOffset(offset)===null)return fail("Invalid page.");
      const rows=this.sql.exec("SELECT id,uid,display_name,body,created FROM album_comments WHERE album=? ORDER BY created DESC,id DESC LIMIT ? OFFSET ?",album,COMMENT_PAGE+1,offset).toArray();
      return Response.json({comments:rows.slice(0,COMMENT_PAGE).map(r=>({id:r.id,name:r.display_name,text:r.body,created:r.created,mine:viewerKey(uid)&&r.uid===uid})),nextOffset:rows.length>COMMENT_PAGE?offset+COMMENT_PAGE:null});
    }
    if(action==="post"&&!studio&&viewerKey(uid)){
      let message,name;try{message=text(body,1000);name=text(displayName??"",50);}catch{return fail("Use a display name up to 50 characters and a comment up to 1,000 characters.");}
      if(!message)return fail("Write a comment first.");
      if(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/.test(message)||/[\u0000-\u001f\u007f@]/.test(name))return fail("Use plain text and a display name, not an email address.");
      const now=Date.now();
      if(this.sql.exec("SELECT COUNT(*) AS total FROM album_comments WHERE uid=? AND created>?",uid,now-60000).toArray()[0].total>=5)return fail("Please wait before posting another comment.",429);
      const cid=uuid("c-");this.sql.exec("INSERT INTO album_comments VALUES(?,?,?,?,?,?)",cid,album,uid,name||"Viewer "+uid.slice(0,6).toUpperCase(),message,now);
      return Response.json({ok:true,id:cid},{status:201});
    }
    if(action==="delete"&&commentKey(id)&&(studio||viewerKey(uid))){
      const row=this.sql.exec("SELECT uid FROM album_comments WHERE id=? AND album=?",id,album).toArray()[0];
      if(!row)return fail("Comment not found.",404);if(!studio&&row.uid!==uid)return fail("You can remove only your own comments.",403);
      this.sql.exec("DELETE FROM album_comments WHERE id=? AND album=?",id,album);return Response.json({ok:true});
    }
    return fail("Invalid comment request.");
  }
  albumMediaPublic(id){if(!this.albumsVisible())return false;return this.albumRows().some(r=>{if(!r.published)return false;const a=JSON.parse(r.published);return seriesKey(a.series)&&this.albumSeriesPublic(a.series)&&a.photos.includes(id);});}
  async saveProfile(form){
    let key=String(form.get("series")||""),creating=!key;const settings=this.settings();
    if(!creating&&!hasProfile(settings,key))throw Error("Unknown series.");
    if(creating){if(Object.keys(settings).length>=102)throw Error("Series limit reached.");key=uuid("s-");}
    const title=text(form.get("title")||"",160),synopsis=text(form.get("synopsis")||"",3000),count=readCount(form.get("episode_count")),status=form.get("production_status");
    if(!title||count===null||!validStatus(status))throw Error("Enter a title, valid episode count and status.");
    if(Object.entries(settings).some(([k,v])=>k!==key&&v.title.toLowerCase()===title.toLowerCase()))throw Error("A series with that title already exists.");
    const current=creating?{title:"",synopsis:"",poster:"",characters:[]}:this.profile(key).draft;
    const soundtrackPlaylist=form.has("soundtrack_playlist")?validateSoundtrackPlaylist(form.get("soundtrack_playlist")):profilePlaylist(current,key);
    const spotifyPlaylist=form.has("spotify_playlist")?validateMusicURL(form.get("spotify_playlist"),"spotify","playlist"):extraPlaylist(current,"spotify");
    const youtubePlaylist=form.has("youtube_playlist")?validateMusicURL(form.get("youtube_playlist"),"youtube","playlist"):extraPlaylist(current,"youtube");
    const category=form.has("category")?text(form.get("category"),160):(current.category??defaultCategory(key));
    const universe=form.has("universe")?text(form.get("universe"),100).replace(/\s+/g," "):profileUniverse(current,key);
    const uploads=[];
    const stage=async(file,old,remove)=>{
      const img=await readImage(file);
      if(img){const id=uuid("m-");uploads.push({id,...img});return id;}
      return remove?"":old||"";
    };
    const poster=await stage(form.get("poster_file"),current.poster,form.get("remove_poster")==="1");
    const featuredPoster=await stage(form.get("featured_poster_file"),current.featuredPoster,form.get("remove_featured_poster")==="1");
    const playerLogo=await stage(form.get("player_logo_file"),playerLogoOf(current,key),form.get("remove_player_logo")==="1");
    const soundtrackCover=await stage(form.get("soundtrack_cover_file"),current.soundtrackCover,form.get("remove_soundtrack_cover")==="1");
    const ids=form.getAll("character_id"),names=form.getAll("character_name"),bios=form.getAll("character_bio"),photos=form.getAll("character_photo");
    if(ids.length!==names.length||ids.length!==bios.length||ids.length!==photos.length||ids.length>MAX_CHARACTERS)throw Error("Invalid character form (maximum 24 characters).");
    const characters=[],seen=new Set();
    for(let i=0;i<ids.length;i++){
      const name=text(names[i],120),bio=text(bios[i],1500),old=current.characters.find(c=>c.id===ids[i]);
      if(!name&&!bio&&(!photos[i]||!photos[i].size))continue;
      if(!name)throw Error("Enter a name for character "+(i+1)+".");
      if(ids[i]&&!old)throw Error("Character list has changed. Reopen the series editor.");
      const id=old?old.id:uuid("c-");if(seen.has(id))throw Error("Duplicate character entry.");seen.add(id);
      const photo=await stage(photos[i],old?.photo,old&&form.get("remove_photo_"+id)==="1");
      characters.push({id,name,bio,photo});
    }
    const draft={title,synopsis,poster,featuredPoster,playerLogo,soundtrackPlaylist,spotifyPlaylist,youtubePlaylist,soundtrackCover,category,universe,characters,...(key==="ps"?{}:{purchase:{enabled:true,count,free:Math.min(8,count)}})},updated=new Date().toISOString();
    const write=()=>{
      if(this.videoUploadBusy)throw Error("Video upload operation in progress. Try again.");
      for(const img of uploads)this.sql.exec("INSERT INTO studio_media VALUES(?,?,?,?,?)",img.id,key,img.mime,img.data,updated);
      this.sql.exec("INSERT INTO series_profiles VALUES(?,?,NULL,?) ON CONFLICT(series) DO UPDATE SET draft=excluded.draft,updated=excluded.updated",key,JSON.stringify(draft),updated);
      this.sql.exec("INSERT INTO series_settings VALUES(?,?,?,?) ON CONFLICT(series) DO UPDATE SET episode_count=excluded.episode_count,status=excluded.status,updated=excluded.updated",key,count,status,updated);
    };
    if(this.ctx?.storage?.transactionSync)this.ctx.storage.transactionSync(write);else write();
    return {series:key,created:creating};
  }
  settings(){
    const settings=Object.fromEntries(Object.entries(SERIES).map(([key,v])=>[key,{...baseProfile(key),count:v.count,status:v.status,builtin:true,published:true,draftChanged:false}]));
    for(const row of this.profileRows())if(seriesKey(row.series)){
      const draft=JSON.parse(row.draft),published=row.published?JSON.parse(row.published):null;
      settings[row.series]={...draft,count:settings[row.series]?.count??0,status:settings[row.series]?.status??"upcoming",builtin:builtin(row.series),published:builtin(row.series)||!!published,draftChanged:JSON.stringify(draft)!==JSON.stringify(published||baseProfile(row.series))};
    }
    for(const row of this.sql.exec("SELECT series,episode_count,status FROM series_settings").toArray())if(hasProfile(settings,row.series)&&validCount(row.episode_count)&&validStatus(row.status))Object.assign(settings[row.series],{count:row.episode_count,status:row.status});
    return settings;
  }
  episodes(series){
    const rows=series==="ps"?this.sql.exec("SELECT ep,value FROM episode_overrides ORDER BY ep").toArray():this.sql.exec("SELECT ep,value FROM series_episode_overrides WHERE series=? ORDER BY ep",series).toArray();
    return Object.fromEntries(rows.map(r=>[r.ep,JSON.parse(r.value)]));
  }
  setVideoUploadAccess(series,n,access){
    const b={...(this.episodes(series)[n]||defaultEpisode(series,n)),n,series,access};
    const value=JSON.stringify(b),updated=new Date().toISOString();
    if(series==="ps")this.sql.exec("INSERT INTO episode_overrides VALUES(?,?,?) ON CONFLICT(ep) DO UPDATE SET value=excluded.value,updated=excluded.updated",n,value,updated);
    else this.sql.exec("INSERT INTO series_episode_overrides VALUES(?,?,?,?) ON CONFLICT(series,ep) DO UPDATE SET value=excluded.value,updated=excluded.updated",series,n,value,updated);
  }
  async fetch(req){
    const p=new URL(req.url).pathname;
    if(p.startsWith("/video-upload/"))return videoUploadRoute(this,req,this.videoUploadEnv,{episodeNumber,episodeStorageKey,setAccess:(series,n,access)=>this.setVideoUploadAccess(series,n,access)});
    if(p==="/teasers"&&req.method==="GET"){
      const forStudio=new URL(req.url).searchParams.get("studio")==="1";
      const keys=forStudio?Object.keys(this.settings()):[...Object.keys(SERIES),...Object.keys(this.publicProfiles()).filter(k=>!builtin(k))];
      const ids=Object.fromEntries(keys.map(key=>[key,TEASER_DEFAULTS[key]?.id||""]));
      for(const r of this.sql.exec("SELECT series,video_id FROM series_teasers").toArray())if(Object.hasOwn(ids,r.series)&&(r.video_id===""||videoId.test(r.video_id)))ids[r.series]=r.video_id;
      return Response.json(ids);
    }
    if(p==="/public-series"&&req.method==="GET")return Response.json(this.publicProfiles());
    if(p==="/purchase-catalog"&&req.method==="GET")return Response.json(this.purchaseCatalog());
    if(p==="/albums"&&req.method==="GET")return Response.json(this.albums());
    if(p==="/public-albums"&&req.method==="GET")return Response.json(this.publicAlbums(),{headers:{"X-Pluffy-Albums-Visible":this.albumsVisible()?"1":"0"}});
    if(p==="/festive-theme"&&req.method==="GET")return Response.json({theme:this.festiveTheme()});
    if(p==="/festive-theme"&&req.method==="POST"){try{return Response.json({theme:this.setFestiveTheme((await req.json()).theme)});}catch(e){return Response.json({error:e.message},{status:400});}}
    if(p==="/site-status"&&req.method==="GET"){const sites=this.siteStatuses();return Response.json({live:sites.primary||sites.backup,...sites});}
    if(p==="/site-status"&&req.method==="POST"){try{const b=await req.json(),live=this.setSiteLive(b.live,b.site||"both");return Response.json({live,...this.siteStatuses()});}catch(e){return Response.json({error:e.message},{status:400});}}
    if(p==="/album/visibility"&&req.method==="GET")return Response.json({visible:this.albumsVisible()});
    if(p==="/album/visibility"&&req.method==="POST"){try{return Response.json({visible:this.setAlbumsVisible((await req.json()).visible)});}catch(e){return Response.json({error:e.message},{status:400});}}
    if(p==="/album/comments"&&req.method==="POST"){try{return this.albumComments(await req.json());}catch{return Response.json({error:"Comments unavailable."},{status:503});}}
    if(p==="/album/save"&&req.method==="POST"){try{return Response.json(await this.saveAlbum(await req.formData()));}catch(e){return Response.json({error:e.message},{status:400});}}
    if(p==="/album/publish"&&req.method==="POST"){try{const {album,published}=await req.json();if(typeof published!=="boolean")throw Error("Invalid publication request.");this.publishAlbum(album,published);return Response.json({ok:true});}catch(e){return Response.json({error:e.message},{status:400});}}
    if(p==="/profile/save"&&req.method==="POST"){
      try{return Response.json(await this.saveProfile(await req.formData()));}catch(e){return Response.json({error:e.message},{status:400});}
    }
    if(p==="/profile/publish"&&req.method==="POST"){
      const {series}=await req.json();if(!hasProfile(this.settings(),series))return Response.json({error:"Unknown series"},{status:400});
      const profile=this.profile(series).draft,now=new Date().toISOString();
      this.sql.exec("INSERT INTO series_profiles VALUES(?,?,?,?) ON CONFLICT(series) DO UPDATE SET published=excluded.published,updated=excluded.updated",series,JSON.stringify(profile),JSON.stringify(profile),now);
      return Response.json({ok:true});
    }
    if((p==="/media"||p==="/public-media")&&req.method==="GET"){
      const id=new URL(req.url).searchParams.get("id");
      if(!mediaKey(id))return new Response(null,{status:404});
      if(p==="/public-media"&&!this.profileRows().some(r=>r.published&&publishedMedia(JSON.parse(r.published)).includes(id))&&!this.albumMediaPublic(id))return new Response(null,{status:404});
      const r=this.sql.exec("SELECT mime,bytes FROM studio_media WHERE id=?",id).toArray()[0];
      return r?new Response(r.bytes,{headers:{"Content-Type":r.mime,"X-Content-Type-Options":"nosniff","Cache-Control":p==="/public-media"?"public, max-age=300":"private, no-store"}}):new Response(null,{status:404});
    }
    if(p==="/teaser"&&req.method==="POST"){
      const b=await req.json();
      if(!hasProfile(this.settings(),b.series)||typeof b.id!=="string"||(!videoId.test(b.id)&&(b.id!==""||b.series==="ps")))return Response.json({error:"Invalid teaser"}, {status:400});
      this.sql.exec("INSERT INTO series_teasers VALUES(?,?,?) ON CONFLICT(series) DO UPDATE SET video_id=excluded.video_id,updated=excluded.updated",b.series,b.id,new Date().toISOString());
      return Response.json({ok:true});
    }
    if(p==="/series"&&req.method==="GET")return Response.json(this.settings());
    if(p==="/series/save"&&req.method==="POST"){
      const b=await req.json();if(this.videoUploadBusy)return Response.json({error:"Video upload operation in progress."},{status:409});if(!hasProfile(this.settings(),b.series)||!validCount(b.count)||!validStatus(b.status))return Response.json({error:"Invalid series settings"},{status:400});
      this.sql.exec("INSERT INTO series_settings VALUES(?,?,?,?) ON CONFLICT(series) DO UPDATE SET episode_count=excluded.episode_count,status=excluded.status,updated=excluded.updated",b.series,b.count,b.status,new Date().toISOString());
      return Response.json({ok:true});
    }
    if(p==="/episodes"&&req.method==="GET"){
      const series=new URL(req.url).searchParams.get("series");if(!hasProfile(this.settings(),series))return Response.json({error:"Unknown series"},{status:400});
      return Response.json(this.episodes(series));
    }
    if(p==="/list"&&req.method==="GET"){
      // Keep creator-only production notes out of the public metadata API.
      return Response.json(Object.fromEntries(Object.entries(this.episodes("ps")).filter(([n])=>Number(n)<=40).map(([n,{status,series,access,...data}])=>[n,data])));
    }
    if((p==="/save"||p==="/reset")&&req.method==="POST"){
      let b=await req.json();const series=b.series||"ps";
      if(this.videoUploadBusy)return Response.json({error:"Video upload in progress; retry saving after it finishes."},{status:409});
      if(!hasProfile(this.settings(),series)||!episode(b.n)||b.n>this.settings()[series].count)return Response.json({error:"Invalid episode"},{status:400});
      if(p==="/save"&&b.section){
        const current=this.episodes(series)[b.n]||defaultEpisode(series,b.n);
        if(b.section==="soundtrack"){
          if(!Array.isArray(b.tracks)||b.tracks.length>25)return Response.json({error:"Invalid soundtrack"},{status:400});
          b={...current,n:b.n,series,tracks:b.tracks};
        }else if(b.section==="video"){
          // Only the video editor's fields change; retain the newest saved soundtrack.
          b={...current,n:b.n,series,name:b.name,plot:b.plot,release:b.release,status:b.status,access:b.access};
        }else return Response.json({error:"Invalid edit section"},{status:400});
      }
      if(p==="/reset"){
        if(series==="ps")this.sql.exec("DELETE FROM episode_overrides WHERE ep=?",b.n);
        else this.sql.exec("DELETE FROM series_episode_overrides WHERE series=? AND ep=?",series,b.n);
      }else{
        if((b.status&&!validStatus(b.status))||(b.access&&!["default","free","guest","login","paid"].includes(b.access)))return Response.json({error:"Invalid episode settings"},{status:400});
        const value=JSON.stringify(b),updated=new Date().toISOString();
        if(series==="ps")this.sql.exec("INSERT INTO episode_overrides VALUES(?,?,?) ON CONFLICT(ep) DO UPDATE SET value=excluded.value,updated=excluded.updated",b.n,value,updated);
        else this.sql.exec("INSERT INTO series_episode_overrides VALUES(?,?,?,?) ON CONFLICT(series,ep) DO UPDATE SET value=excluded.value,updated=excluded.updated",series,b.n,value,updated);
      }
      return Response.json({ok:true});
    }
    return new Response(null,{status:404});
  }
}
export async function cmsList(env){const r=await stub(env).fetch("https://cms.internal/list");if(!r.ok)throw Error("CMS storage unavailable");return r.json();}
export async function teaserList(env,studio=false){const r=await stub(env).fetch("https://cms.internal/teasers"+(studio?"?studio=1":""));if(!r.ok)throw Error("Teaser storage unavailable.");return r.json();}
export async function saveTeaser(form,env){
  const series=form.get("series");if(!hasProfile(await seriesList(env),series))throw Error("Unknown series.");
  const id=parseTeaser(form.get("teaser")||"");
  if(series==="ps"&&!id)throw Error("Please provide a teaser for the streaming series.");
  const r=await stub(env).fetch("https://cms.internal/teaser",{method:"POST",body:JSON.stringify({series,id})});
  if(!r.ok)throw Error("Teaser could not be saved.");
  return series;
}
export function teaserPanel(ids,token,message="",selected="",settings={}){
  if(!ids)return '<section id="teasers" class="panel cms"><h2>Teaser manager</h2><p class="notice">Teaser storage unavailable. Refresh and try again.</p></section>';
  return '<section id="teasers" class="panel cms"><h2>Teaser manager</h2><p class="muted">Paste a public or unlisted YouTube link with embedding enabled. Teaser changes appear on the public platform only for published series.</p>'+(message?'<p role="status" class="notice">'+esc(message)+'</p>':'')+Object.entries(settings).filter(([key])=>!selected||selected===key).map(([key,series])=>{
    const id=ids[key]||"";
    return '<form class="song-row" method="post" action="/cms/teaser"><h3>'+esc(series.title)+'</h3><input type="hidden" name="csrf" value="'+esc(token)+'"><input type="hidden" name="series" value="'+esc(key)+'"><label for="teaser-'+esc(key)+'">YouTube teaser link</label><input id="teaser-'+esc(key)+'" name="teaser" type="text" maxlength="2000" placeholder="https://www.youtube.com/shorts/..." value="'+(id?'https://www.youtube.com/watch?v='+esc(id):'')+'"'+(key==="ps"?' required':'')+'><p class="muted">'+(id?(series.published?"Published · ":"Saved in Studio · ")+esc(id):"No teaser saved yet")+(key!=="ps"?' · Leave empty to remove the teaser.':'')+'</p><div class="actions"><button type="submit">'+(series.published?"Save &amp; publish teaser":"Save teaser")+'</button>'+(id?'<a href="'+(series.published?"https://pluffyminis.tonysiganlapok.com/teaser.html?series="+esc(key):"https://www.youtube.com/watch?v="+esc(id))+'" target="_blank" rel="noopener">Preview current teaser ↗</a>':'')+'</div></form>';
  }).join("")+'</section>';
}
export async function publicCMS(req,env){const headers={"Access-Control-Allow-Origin":ORIGIN,"Cache-Control":"no-store","Content-Type":"application/json; charset=utf-8","X-Content-Type-Options":"nosniff"};if(req.method!=="GET")return new Response(null,{status:405,headers});try{return new Response(JSON.stringify({episodes:await cmsList(env),teasers:await teaserList(env),series:await publicSeries(env)}),{headers});}catch{return new Response("{}",{status:503,headers});}}
export async function purchaseCatalog(env){const r=await stub(env).fetch("https://cms.internal/purchase-catalog");if(!r.ok)throw Error("Purchase catalog unavailable.");return r.json();}
export async function publicSeries(env){const r=await stub(env).fetch("https://cms.internal/public-series");if(!r.ok)throw Error("Public series unavailable.");return r.json();}
export async function saveProfile(form,env){
  const r=await stub(env).fetch("https://cms.internal/profile/save",{method:"POST",body:form});const b=await r.json();if(!r.ok)throw Error(b.error||"Series could not be saved.");return b;
}
export async function publishProfile(form,env){const series=form.get("series");if(!hasProfile(await seriesList(env),series))throw Error("Unknown series.");const r=await stub(env).fetch("https://cms.internal/profile/publish",{method:"POST",body:JSON.stringify({series})});if(!r.ok)throw Error("Publication failed.");return series;}
export async function seriesMedia(env,id,pub){if(!mediaKey(id))return new Response(null,{status:404});return stub(env).fetch("https://cms.internal/"+(pub?"public-media":"media")+"?id="+encodeURIComponent(id));}
export async function seriesList(env){const r=await stub(env).fetch("https://cms.internal/series");if(!r.ok)throw Error("Series storage unavailable.");return r.json();}
export async function studioEpisodes(env,series){if(!seriesKey(series))throw Error("Unknown series.");const r=await stub(env).fetch("https://cms.internal/episodes?series="+encodeURIComponent(series));if(!r.ok)throw Error("Episode storage unavailable.");return r.json();}
export async function saveSeries(form,env){
  const series=form.get("series"),count=readCount(form.get("episode_count")),status=form.get("production_status");
  if(!seriesKey(series)||count===null||!validStatus(status))throw Error("Choose a valid episode count (0–999) and production status.");
  const r=await stub(env).fetch("https://cms.internal/series/save",{method:"POST",body:JSON.stringify({series,count,status})});if(!r.ok)throw Error("Series settings could not be saved.");
  return series;
}
export async function saveCMS(form,env){
  const series=form.get("series")||"ps",n=episode(form.get("episode"));if(!seriesKey(series)||!n)throw Error("Invalid episode.");
  const settings=await seriesList(env);if(!hasProfile(settings,series)||n>settings[series].count)throw Error("This episode is outside the planned episode count. Update your series first.");
  const reset=form.get("action")==="reset",section=form.get("section")||"all";
  if(!["all","video","soundtrack"].includes(section))throw Error("Unknown editor.");
  const previous=(await studioEpisodes(env,series))[n]||defaultEpisode(series,n);
  let b;
  if(section==="soundtrack"){
    b={n,series,section,tracks:validateTracks(form,previous.tracks)};
  }else if(section==="video"){
    const defaults=defaultEpisode(series,n);
    b=reset?{n,series,section,name:defaults.name,plot:defaults.plot,release:defaults.release,status:"",access:"default"}:{...validate(form,previous.tracks,false),series,section};
  }else b=reset?{n,series}:{...validate(form,previous.tracks),series};
  if(section!=="soundtrack"&&episodeNumber(series,n)&&episodeAccess(series,n,b)!=="free"&&!legacyBucketPrivate(env)){
    // Never copy or delete an episode on an access change. Protect the bucket once instead.
    if(await env.VIDEOS.head(episodeStorageKey(series,n)))throw Error("Episode "+n+" is in the legacy public video bucket. Direct public access must be disabled before restricting it. No files or access settings changed.");
  }
  const r=await stub(env).fetch("https://cms.internal/"+(reset&&section==="all"?"reset":"save"),{method:"POST",body:JSON.stringify(b)});if(!r.ok)throw Error("Storage write failed.");return {series,n};

}
const seriesURL=series=>"/?series="+encodeURIComponent(series);
const episodeURL=(series,n)=>seriesURL(series)+"&edit="+n+"#cms";
export function seriesCards(settings){
  if(!settings)return '<section id="series" class="panel"><h2>Series update</h2><p class="notice">Series settings unavailable. Refresh to try again.</p></section>';
  return '<section id="series"><div class="section-head"><h2>Series update</h2><a class="new-series-button" href="/?new=1#series-settings">+ New series</a></div><div class="series-grid">'+Object.entries(settings).map(([key,d])=>{
    return '<a class="series-card" href="'+seriesURL(key)+'">'+seriesArtwork(d)+'<div><h3>'+esc(d.title)+'</h3>'+(profileUniverse(d,key)?'<p class="muted">'+esc(profileUniverse(d,key))+'</p>':'')+'<p class="muted">'+d.count+' planned episode'+(d.count===1?'':'s')+'</p>'+statusBadge(d.status)+(!d.published?'<span class="draft-note">Private draft</span>':d.draftChanged?'<span class="draft-note">Unpublished edits</span>':'')+'</div><span class="series-arrow" aria-hidden="true">›</span></a>';
  }).join("")+'</div></section>';
}
function characterRow(c={}){
  const photo=mediaURL(c.photo);
  return '<fieldset class="character-row"><legend>Character</legend><input type="hidden" name="character_id" value="'+esc(c.id||"")+'"><div class="character-fields"><div class="character-photo">'+(photo?'<img src="'+esc(photo)+'" alt="">':'<span aria-hidden="true">＋</span>')+'</div><div class="character-inputs"><label>Character name<input name="character_name" maxlength="120" value="'+esc(c.name||"")+'" placeholder="Name"></label><label>Character description<textarea name="character_bio" rows="3" maxlength="1500" placeholder="Role, personality or background">'+esc(c.bio||"")+'</textarea></label><label>Character photo (optional)<input type="file" name="character_photo" accept="image/jpeg,image/png,image/webp"></label>'+(photo?'<label class="check-label"><input type="checkbox" name="remove_photo_'+esc(c.id)+'" value="1"> Remove current photo</label>':'')+'<button type="button" class="remove-character">Remove character</button></div></div></fieldset>';
}
export function seriesSettingsPanel(series,settings,token,message="",creating=false){
  if(!creating&&(!settings||!settings[series]))return '<section id="series-settings" class="panel cms"><h2>Series settings</h2><p class="notice">Series settings unavailable. Refresh to try again.</p></section>';
  const d=creating?{title:"",synopsis:"",poster:"",characters:[],count:0,status:"upcoming",published:false}:settings[series];
  const playerLogo=creating?"":mediaURL(playerLogoOf(d,series));
  const soundtrackCover=creating?"":mediaURL(d.soundtrackCover);
  const featuredPoster=creating?"":mediaURL(d.featuredPoster);
  const featuredPosterField='<fieldset class="featured-poster-field" style="margin-top:1rem;padding:.8rem;border:1px solid #51435e;border-radius:12px"><legend>Featured home slider poster</legend>'+(featuredPoster?'<img src="'+esc(featuredPoster)+'" alt="Current featured slider poster" style="display:block;width:100%;max-width:180px;aspect-ratio:4/5;object-fit:cover;border-radius:8px;margin-bottom:.65rem">':'<p class="muted">Using the regular series poster.</p>')+'<label>Upload slider artwork<input type="file" name="featured_poster_file" accept="image/jpeg,image/png,image/webp"></label><p class="muted">Optional separate image for the Home carousel. Portrait 4:5 or 3:4 artwork works best; keep important subjects centred. Other posters and players are unchanged. Save and publish to apply.</p>'+(featuredPoster?'<label class="check-label"><input type="checkbox" name="remove_featured_poster" value="1"> Use regular series poster instead</label>':'')+'</fieldset>';
  const soundtrackCoverField='<fieldset id="soundtrack-playlist-settings" class="soundtrack-cover-field" style="margin:.8rem 0;padding:.8rem;border:1px solid #51435e;border-radius:12px"><legend>Playlist cover artwork</legend>'+(soundtrackCover?'<img src="'+esc(soundtrackCover)+'" alt="Current playlist cover" style="display:block;width:144px;max-width:100%;aspect-ratio:1;object-fit:cover;border-radius:8px;margin-bottom:.6rem">':'<p class="muted">Uses the series poster until you upload a custom cover.</p>')+'<label>Upload playlist cover<input type="file" name="soundtrack_cover_file" accept="image/jpeg,image/png,image/webp"></label><p class="muted">Square artwork (1:1), ideally 1000 × 1000 pixels. Save and publish to display it on your soundtrack card.</p>'+(soundtrackCover?'<label class="check-label"><input type="checkbox" name="remove_soundtrack_cover" value="1"> Remove custom cover (use series poster)</label>':'')+'</fieldset>';
  const logoField='<fieldset class="player-logo-field" style="margin-top:1rem;padding:.8rem;border:1px solid #51435e;border-radius:12px"><legend>Player title logo</legend>'+(playerLogo?'<div style="background:#08080a;border-radius:8px;padding:.75rem;margin-bottom:.7rem"><img src="'+esc(playerLogo)+'" alt="Current player title logo" style="display:block;max-width:100%;width:auto;height:auto;max-height:90px;object-fit:contain"></div>':'<p class="muted">No player title logo yet.</p>')+'<label>Upload title logo<input type="file" name="player_logo_file" accept="image/png,image/webp,image/jpeg"></label><p class="muted">Transparent PNG or WebP recommended. Appears at the top left of both vertical and landscape players. Save, then publish to update viewers.</p>'+(playerLogo?'<label class="check-label"><input type="checkbox" name="remove_player_logo" value="1"> Remove current player logo</label>':'')+'</fieldset>';
  const universeOptions=new Map();for(const [key,profile] of Object.entries(settings||{})){const name=profileUniverse(profile,key);if(name)universeOptions.set(name.toLowerCase(),name);}
  return '<section id="series-settings" class="panel cms"><div class="section-head"><h2>'+(creating?'New series':'Series settings')+'</h2>'+statusBadge(d.status)+'</div>'+(message?'<p role="status" class="notice">'+esc(message)+'</p>':'')+
  '<form id="series-profile" method="post" action="/cms/profile" enctype="multipart/form-data"><input type="hidden" name="csrf" value="'+esc(token)+'"><input type="hidden" name="series" value="'+esc(series||"")+'"><div class="profile-main"><div class="poster-upload">'+seriesArtwork(d,"profile-poster")+'<label>Upload poster<input type="file" name="poster_file" accept="image/jpeg,image/png,image/webp"></label><p class="muted">JPG, PNG or WebP. Large images are resized automatically.</p>'+(d.poster?'<label class="check-label"><input type="checkbox" name="remove_poster" value="1"> Remove current poster</label>':'')+featuredPosterField+logoField+'</div><div><label for="series-title">Title</label><input id="series-title" name="title" maxlength="160" value="'+esc(d.title)+'" required placeholder="Series title"><label for="series-category">Category / genre</label><input id="series-category" name="category" maxlength="160" value="'+esc(d.category??defaultCategory(series))+'" placeholder="BL · ROMANCE · FANTASY"><p class="muted">Appears below the series title. Separate categories with · or leave blank to hide the label.</p><label for="series-universe">Shared universe</label><input id="series-universe" name="universe" list="universe-options" maxlength="100" value="'+esc(profileUniverse(d,series))+'" placeholder="P.S. Universe"><datalist id="universe-options">'+Array.from(universeOptions.values()).map(name=>'<option value="'+esc(name)+'"></option>').join("")+'</datalist><p class="muted">Choose an existing universe or type a new one. Matching names link series together. Leave blank for a standalone series.</p><label for="series-synopsis">Synopsis</label><textarea id="series-synopsis" name="synopsis" rows="5" maxlength="3000" placeholder="What is the story about?">'+esc(d.synopsis||"")+'</textarea><label for="soundtrack-playlist">Epidemic Sound playlist (optional)</label><input id="soundtrack-playlist" name="soundtrack_playlist" type="url" maxlength="2000" value="'+esc(creating?"":profilePlaylist(d,series))+'" placeholder="https://www.epidemicsound.com/playlist/…"><p class="muted">Paste official playlist links below. Save and publish to automatically update the Soundtrack cards on Pluffyminis. Empty links are hidden.</p><label for="spotify-playlist">Spotify playlist (optional)</label><input id="spotify-playlist" name="spotify_playlist" type="url" maxlength="2000" value="'+esc(extraPlaylist(d,"spotify"))+'" placeholder="https://open.spotify.com/playlist/…"><label for="youtube-playlist">YouTube playlist (optional)</label><input id="youtube-playlist" name="youtube_playlist" type="url" maxlength="2000" value="'+esc(extraPlaylist(d,"youtube"))+'" placeholder="https://www.youtube.com/playlist?list=…">'+soundtrackCoverField+'<div class="settings-grid"><div><label for="episode-count">Planned number of episodes</label><input id="episode-count" name="episode_count" type="number" min="0" max="'+MAX_EPISODES+'" step="1" value="'+d.count+'" required></div><div><label for="series-status">Series status</label><select id="series-status" name="production_status">'+statusOptions(d.status)+'</select></div></div></div></div>'+
  '<h3>Episode access &amp; purchases</h3><p class="muted">All series default to EP01–03 free for guests, EP04–08 free with sign-in, and EP09 onwards paid. Override individual episodes below. US$0.99 per episode or US$6.99 per series pass. Paid checkout is only offered when a released private video is ready.</p>'+(!creating&&series!=="ps"?'<p class="muted">Upload MP4s to the private <b>pluffy-minis-paid</b> bucket using this series folder: <code>'+esc(episodePrefix(series))+'</code> (ep01.mp4, ep02.mp4, etc.). Keep every video for new series private, including guest previews.</p>':'')+
  '<h3>Characters</h3><div id="characters-list">'+(d.characters||[]).map(characterRow).join("")+'</div><template id="character-template">'+characterRow()+'</template><div class="actions"><button type="button" id="add-character">+ Add character</button></div><p class="muted">Photos appear on character cards on pluffyminis after you save and publish. Episode count and status are production notes.</p><p id="profile-status" role="status" class="notice"></p><div class="actions"><button type="submit">'+(creating?'Create series':'Save series changes')+'</button><a href="/#series">Back to all series</a></div><script src="/studio-profile.js" defer></script></form>'+
  (!creating?'<div class="publish-profile"><h3>Public catalogue</h3><p class="muted">'+(d.published?(d.draftChanged?'You have unpublished changes. Publish to update your featured slider artwork, title logo, soundtrack playlist and cover, character photos, series details and purchase settings on pluffyminis.':'The series is on the public catalogue.'):'This is a private draft. Publishing adds its title, category, universe, synopsis, poster, featured slider artwork, title logo, soundtrack playlist and cover, characters and teaser to the public catalogue, and enables playback for released, correctly uploaded private episodes.')+'</p><form method="post" action="/cms/profile/publish"><input type="hidden" name="csrf" value="'+esc(token)+'"><input type="hidden" name="series" value="'+esc(series)+'"><button type="submit">Publish to platform</button></form></div>':'<p class="muted">New series begin as private drafts. You can publish when ready.</p>')+'</section>';
}
export const profileScript="(()=>{\nconst form=document.getElementById(\"series-profile\");if(!form)return;const list=document.getElementById(\"characters-list\"),add=document.getElementById(\"add-character\"),template=document.getElementById(\"character-template\"),notice=document.getElementById(\"profile-status\");\nconst sync=()=>{add.disabled=list.children.length>=24;};add.addEventListener(\"click\",()=>{if(list.children.length<24){list.append(template.content.cloneNode(true));list.lastElementChild.querySelector('input[name=\"character_name\"]').focus();sync();}});list.addEventListener(\"click\",e=>{const b=e.target.closest(\".remove-character\");if(b){b.closest(\".character-row\").remove();sync();add.focus();}});sync();\nasync function compressLogo(file){\n if(![\"image/png\",\"image/jpeg\",\"image/webp\"].includes(file.type))throw Error(\"Use PNG, WebP or JPEG for the title logo.\");\n if(file.size>20*1024*1024)throw Error(\"Images must be under 20 MB before resizing.\");\n if(file.size<=750000)return file;\n const bitmap=await createImageBitmap(file);try{\n const canvas=document.createElement(\"canvas\");for(const edge of [1400,1100,850,650,450,320]){const scale=Math.min(1,edge/Math.max(bitmap.width,bitmap.height));canvas.width=Math.max(1,Math.round(bitmap.width*scale));canvas.height=Math.max(1,Math.round(bitmap.height*scale));const c=canvas.getContext(\"2d\");c.clearRect(0,0,canvas.width,canvas.height);c.drawImage(bitmap,0,0,canvas.width,canvas.height);for(const type of [\"image/png\",\"image/webp\"]){const b=await new Promise(ok=>canvas.toBlob(ok,type,.86));if(b&&b.size<=750000)return new File([b],b.type===\"image/webp\"?\"title-logo.webp\":\"title-logo.png\",{type:b.type});}}\n throw Error(\"Could not resize the title logo. Choose a smaller transparent image.\");}finally{bitmap.close();}\n}\nasync function compress(file){\n if(![\"image/png\",\"image/jpeg\",\"image/webp\"].includes(file.type))throw Error(\"Use JPEG, PNG or WebP.\");\n if(file.size>20*1024*1024)throw Error(\"Images must be under 20 MB before resizing.\");\n const bitmap=await createImageBitmap(file);try{const scale=Math.min(1,1400/Math.max(bitmap.width,bitmap.height)),canvas=document.createElement(\"canvas\");canvas.width=Math.max(1,Math.round(bitmap.width*scale));canvas.height=Math.max(1,Math.round(bitmap.height*scale));const ctx=canvas.getContext(\"2d\");ctx.fillStyle=\"#fff\";ctx.fillRect(0,0,canvas.width,canvas.height);ctx.drawImage(bitmap,0,0,canvas.width,canvas.height);let blob;for(const q of [.86,.75,.62,.48,.34]){blob=await new Promise(ok=>canvas.toBlob(ok,\"image/jpeg\",q));if(blob&&blob.size<=750000)break;}if(!blob||blob.size>750000)throw Error(\"Could not resize one image. Choose a smaller file.\");return new File([blob],\"image.jpg\",{type:\"image/jpeg\"});}finally{bitmap.close();}\n}\nlet busy=false;form.addEventListener(\"submit\",async e=>{if(busy){e.preventDefault();return;}e.preventDefault();busy=true;const button=form.querySelector('button[type=\"submit\"]');button.disabled=true;notice.textContent=\"Preparing images…\";try{for(const input of form.querySelectorAll('input[type=\"file\"]')){if(!input.files.length)continue;const img=await ((input.name===\"player_logo_file\"||input.name===\"soundtrack_cover_file\")?compressLogo(input.files[0]):compress(input.files[0])),dt=new DataTransfer();dt.items.add(img);input.files=dt.files;}const tokenResponse=await fetch(\"/csrf\",{credentials:\"same-origin\",cache:\"no-store\"});\nif(!tokenResponse.ok)throw Error(\"Your session expired. Sign in in another Studio tab, then retry here. Your details are still in the form.\");\nconst {csrf}=await tokenResponse.json();\nif(typeof csrf!==\"string\"||!/^[a-f0-9]{64}$/.test(csrf))throw Error(\"Unable to refresh the form. Please try again.\");\nform.elements.namedItem(\"csrf\").value=csrf;\nnotice.textContent=\"Saving series…\";\nconst response=await fetch(form.action,{method:\"POST\",body:new FormData(form),headers:{Accept:\"application/json\"},credentials:\"same-origin\",cache:\"no-store\"});\nif(response.status===401||response.status===403)throw Error(\"Your session changed. Sign in in another Studio tab and try saving again. Your details are still here.\");\nif(!response.ok){const result=await response.text(),doc=new DOMParser().parseFromString(result,\"text/html\");throw Error(doc.querySelector(\"p\")?.textContent||doc.body.textContent?.slice(0,300)||\"Unable to save. Please try again.\");}\nconst saved=await response.json();\nif(typeof saved.location!==\"string\"||!saved.location.startsWith(\"/?series=\"))throw Error(\"Unable to confirm save. Check Studio in another tab before retrying.\");\nlocation.assign(saved.location);}catch(err){notice.textContent=err.message||\"Upload failed.\";busy=false;button.disabled=false;}});\n})();";
function autoEpisodeStatus(series,n,d,videos){
  if(!videos)return "upcoming";
  const available=videos.has(episodeStorageKey(series,n));
  const release=d.release?Date.parse(d.release+"T08:00:00+08:00"):0;
  return available&&release<=Date.now()?"publish":"upcoming";
}
export function cmsPanel(series,settings,overrides,selected,token,message="",videos=null,thumbnailEditor="",storageLocked=false,subtitleEditor=""){
  if(!settings||!overrides)return '<section id="cms" class="panel cms"><h2>Video Episode Manager</h2><p class="notice">Episode storage unavailable. Try refreshing.</p></section>';
  const count=settings[series].count;
  if(!count)return '<section id="cms" class="panel cms"><h2>Video Episode Manager</h2><p>No episodes planned yet.</p><a href="#series-settings">Set the number of episodes in Series settings →</a></section>';
  const n=Math.min(episode(selected)||1,count),d=overrides[n]||defaultEpisode(series,n),custom=!!overrides[n];
  const automatic=autoEpisodeStatus(series,n,d,videos),chosen=validStatus(d.status)?d.status:automatic;
  const access=episodeAccess(series,n,d,settings[series].purchase),selectedAccess=d.access==="free"?(n<=3?"guest":"login"):(d.access||"default"),accessOptions=[["default","Series default ("+episodeAccess(series,n,null,settings[series].purchase)+")"],["guest","Free — anyone can watch"],["login","Login required — signed-in viewers"],["paid","Paid — episode or season pass"]].map(([k,label])=>'<option value="'+k+'"'+(selectedAccess===k?' selected':'')+'>'+esc(label)+'</option>').join("");
  const size=48,start=Math.floor((n-1)/size)*size+1,end=Math.min(start+size-1,count);
  const nav=Array.from({length:end-start+1},(_,i)=>{
    const num=start+i,ep=overrides[num]||defaultEpisode(series,num),state=validStatus(ep.status)?ep.status:autoEpisodeStatus(series,num,ep,videos);
    return '<a class="ep-pick st-'+state+(num===n?' selected':'')+'" href="'+episodeURL(series,num)+'" title="'+STATUSES[state]+' · '+episodeAccess(series,num,ep,settings[series].purchase)+'" aria-label="Episode '+num+' — '+STATUSES[state]+' · '+episodeAccess(series,num,ep,settings[series].purchase)+'"'+(num===n?' aria-current="page"':'')+'>'+num+'<small style="display:block;font-size:.6rem">'+(episodeAccess(series,num,ep,settings[series].purchase)==="paid"?'PAID':episodeAccess(series,num,ep,settings[series].purchase)==="login"?'LOGIN':'FREE')+'</small></a>';
  }).join("");
  const paging=(start>1?'<a href="'+episodeURL(series,start-1)+'">‹ Previous</a>':'')+(end<count?'<a href="'+episodeURL(series,end+1)+'">Next ›</a>':'');
  const available=videos?videos.has(episodeStorageKey(series,n)):null;
  const actual=series!=="ps"?(available===null?"Video availability unknown. ":available?"Private video uploaded. ":"Video not uploaded. ")+"Private R2 path: "+episodeStorageKey(series,n)+".":n>40?"Episode "+n+" is saved as a Studio planning entry; the current public player supports episodes 1–40.":available===null?"Video availability unknown.":available?"Video uploaded. Release still follows its date.":"Video not uploaded.";
  const canPublish=episodeNumber(series,n)&&settings[series].published;
  const publicPaid=!storageLocked&&videos?.has("public:"+episodeStorageKey(series,n));
  return '<section id="cms" class="panel cms"><div class="section-head"><h2>Video Episode Manager</h2><span class="muted">'+count+' planned</span></div><div class="episode-picker-layout"><div><form method="get" action="/#cms" class="jump-form"><input type="hidden" name="series" value="'+esc(series)+'"><label for="jump-episode">Go to episode</label><div class="jump-row"><input type="number" id="jump-episode" name="edit" min="1" max="'+count+'" value="'+n+'" required><button type="submit">Go</button></div></form><div class="ep-picks">'+nav+'</div><div class="pager"><span>'+start+'–'+end+' of '+count+'</span>'+paging+'</div></div><aside class="status-legend" aria-label="Episode status legend"><h3>Status guide</h3>'+Object.keys(STATUSES).map(k=>statusBadge(k)).join("")+'<p class="muted">Select a number to edit its details and status.</p></aside></div><div class="section-head episode-edit-title"><h3>Episode '+n+'</h3>'+statusBadge(chosen)+'</div><p class="muted">'+esc(actual)+' '+(custom?'Saved details.':'Default details.')+'</p>'+(message?'<p role="status" class="notice">'+esc(message)+'</p>':'')+(publicPaid?'<p class="notice">The legacy bucket still permits direct public links. Disable public bucket access once before choosing Login required or Paid. No video will be moved.</p>':'')+(episodeNumber(series,n)?videoUploadPanel(series,n,access,videos?!!(available||videos.has("public:"+episodeStorageKey(series,n))):null):"")+thumbnailEditor+subtitleEditor+'<form method="post" action="/cms/save"><input type="hidden" name="section" value="video"><input type="hidden" name="csrf" value="'+esc(token)+'"><input type="hidden" name="series" value="'+esc(series)+'"><input type="hidden" name="episode" value="'+n+'"><label for="episode-status">Episode status</label><select id="episode-status" name="production_status">'+statusOptions(validStatus(d.status)?d.status:"",automatic)+'</select><label for="episode-access">Viewer access</label><select id="episode-access" name="episode_access">'+accessOptions+'</select><p class="muted">Currently '+access.toUpperCase()+'. Choose Free for everyone, Login required for signed-in viewers, or Paid for purchasers, for any episode. Changing access only updates the access setting. Your video stays in the same Cloudflare folder; no copying, deleting, or uploading again. Existing purchase grants, episode price and season-pass price are unchanged.</p><label>Episode name (optional)</label><input name="name" maxlength="160" value="'+esc(d.name)+'"><label>Episode plot</label><textarea name="plot" rows="4" maxlength="2000">'+esc(d.plot)+'</textarea><label>Release date (08:00 MYT; empty = immediate, if uploaded)</label><input type="date" name="release" value="'+esc(d.release)+'"><p class="muted">'+(canPublish?'Saving title, plot and date updates public metadata.':'Episode details are saved privately in Studio.')+' Production status and viewer access are independent.</p><p><a href="#soundtrack">Manage episode soundtrack</a></p><div class="actions"><button name="action" value="save">'+(canPublish?'Save &amp; publish metadata':'Save episode')+'</button><button name="action" value="reset" formnovalidate>Restore video defaults</button></div></form></section>';
}


export async function albumList(env){const r=await stub(env).fetch("https://cms.internal/albums");if(!r.ok)throw Error("Album storage unavailable.");return r.json();}
export const validFestiveTheme=theme=>["off","christmas","new-year"].includes(theme);
export async function festiveTheme(env){
  const r=await stub(env).fetch("https://cms.internal/festive-theme");
  if(!r.ok)throw Error("Festive theme unavailable.");
  const body=await r.json();
  if(!validFestiveTheme(body.theme))throw Error("Festive theme unavailable.");
  return body.theme;
}
export async function saveFestiveTheme(form,env){
  const theme=form.get("theme");
  if(!validFestiveTheme(theme))throw Error("Invalid festive theme.");
  const response=await stub(env).fetch("https://cms.internal/festive-theme",{method:"POST",body:JSON.stringify({theme})});
  const body=await response.json();
  if(!response.ok||body.theme!==theme)throw Error("Theme could not be confirmed. Refresh Studio.");
  return theme;
}
export async function publicFestiveTheme(req,env){
  const headers={"Content-Type":"application/json","Cache-Control":"no-store, max-age=0","X-Content-Type-Options":"nosniff"};
  if(!["GET","HEAD"].includes(req.method))return new Response(null,{status:405,headers:{...headers,Allow:"GET, HEAD"}});
  try{return new Response(req.method==="HEAD"?null:JSON.stringify({theme:await festiveTheme(env)}),{headers});}
  catch{return new Response(req.method==="HEAD"?null:JSON.stringify({theme:"off",unavailable:true}),{status:503,headers});}
}
export async function siteStatuses(env){
  const r=await stub(env).fetch("https://cms.internal/site-status");
  if(!r.ok)throw Error("Site status unavailable.");
  const body=await r.json();
  if(typeof body.primary==="boolean"&&typeof body.backup==="boolean")return {primary:body.primary,backup:body.backup};
  if(typeof body.live==="boolean")return {primary:body.live,backup:body.live}; // compatibility during a rolling deployment
  throw Error("Site status unavailable.");
}
export async function siteLive(env,site="any"){
  const states=await siteStatuses(env);return site==="primary"?states.primary:site==="backup"?states.backup:states.primary||states.backup;
}
// Trust the exact known browser origin ahead of any URL hint. For media elements
// which omit Origin/Referer, the explicit site tag or aggregate status preserves
// playback on the active frontend. Account/purchase authorization is unchanged.
function requestSite(req,fallback="primary"){
  const origin=req.headers.get("Origin");
  const byOrigin=o=>o==="https://pluffyminis.tonysiganlapok.com"||o==="https://pluffyminis.pages.dev"?"primary":o==="https://tonysigan-rgb.github.io"?"backup":"";
  if(byOrigin(origin))return byOrigin(origin);
  try{const ref=req.headers.get("Referer");if(ref&&byOrigin(new URL(ref).origin))return byOrigin(new URL(ref).origin);}catch{}
  const site=new URL(req.url).searchParams.get("site");
  return site==="primary"||site==="backup"?site:fallback;
}
export async function siteLiveForRequest(req,env){return siteLive(env,requestSite(req,"any"));}
export async function saveSiteLive(form,env){
  const value=form.get("live"),site=form.get("site")||"both";
  if((value!=="0"&&value!=="1")||!["primary","backup","both"].includes(site))throw Error("Invalid site status.");
  const r=await stub(env).fetch("https://cms.internal/site-status",{method:"POST",body:JSON.stringify({live:value==="1",site})});
  const body=await r.json();
  if(!r.ok||typeof body.live!=="boolean"||body.live!==(value==="1"))throw Error("Site status was not confirmed. Refresh and verify.");
  if(site==="primary"&&body.primary!==body.live||site==="backup"&&body.backup!==body.live||site==="both"&&(body.primary!==body.live||body.backup!==body.live))throw Error("Site status was not confirmed. Refresh and verify.");
  return body.live;
}
export const maintenanceResponse=()=>Response.json({error:"Pluffyminis is temporarily under maintenance.",maintenance:true},{status:503,headers:{"Cache-Control":"no-store","Retry-After":"30"}});
export async function publicSiteStatus(req,env){
  if(!["GET","HEAD"].includes(req.method))return new Response(null,{status:405,headers:{"Allow":"GET, HEAD","Cache-Control":"no-store"}});
  try{
    const site=requestSite(req,"primary"),states=await siteStatuses(env),live=states[site],data={live};
    // Details are requested by the maintenance screen; legacy clients keep their {live} response.
    if(new URL(req.url).searchParams.get("details")==="1"){
      data.primary=states.primary;data.backup=states.backup;
      data.alternateUrl=site==="primary"&&states.backup?"https://tonysigan-rgb.github.io/tony-sigan-portfolio/app.html#/":site==="backup"&&states.primary?"https://pluffyminis.tonysiganlapok.com/":"";
    }
    return new Response(req.method==="HEAD"?null:JSON.stringify(data),{headers:{"Content-Type":"application/json","Cache-Control":"no-store, max-age=0","X-Content-Type-Options":"nosniff"}});
  }catch{return new Response(req.method==="HEAD"?null:JSON.stringify({live:false,unavailable:true}),{status:503,headers:{"Content-Type":"application/json","Cache-Control":"no-store","Retry-After":"30"}});}
}
export async function albumVisibility(env){const r=await stub(env).fetch("https://cms.internal/album/visibility");if(!r.ok)throw Error("Album visibility unavailable.");const b=await r.json();if(typeof b.visible!=="boolean")throw Error("Album visibility unavailable.");return b.visible;}
export async function saveAlbumVisibility(form,env){const value=form.get("visible");if(value!=="0"&&value!=="1")throw Error("Invalid album visibility.");const r=await stub(env).fetch("https://cms.internal/album/visibility",{method:"POST",body:JSON.stringify({visible:value==="1"})}),b=await r.json();if(!r.ok||typeof b.visible!=="boolean")throw Error(b.error||"Album visibility could not be saved.");return b.visible;}
export async function publicAlbumsAPI(req,env){
  const headers={"Access-Control-Allow-Origin":ORIGIN,"Access-Control-Expose-Headers":"X-Pluffy-Albums-Visible","X-Pluffy-Albums-Visible":"0","Cache-Control":"no-store","Content-Type":"application/json; charset=utf-8","X-Content-Type-Options":"nosniff"};
  if(req.method!=="GET")return new Response(null,{status:405,headers});
  try{const r=await stub(env).fetch("https://cms.internal/public-albums");if(!r.ok)throw Error("Albums unavailable");headers["X-Pluffy-Albums-Visible"]=r.headers.get("X-Pluffy-Albums-Visible")==="1"?"1":"0";return new Response(await r.text(),{headers});}catch{return new Response("[]",{status:503,headers});}
}
const commentHeaders={"Access-Control-Allow-Origin":ORIGIN,"Access-Control-Allow-Methods":"GET, POST, OPTIONS","Access-Control-Allow-Headers":"Content-Type, Authorization","Cache-Control":"no-store","Vary":"Origin","X-Content-Type-Options":"nosniff"};
const commentJSON=(body,status=200)=>Response.json(body,{status,headers:commentHeaders});
async function albumCommentCall(env,body){return stub(env).fetch("https://cms.internal/album/comments",{method:"POST",body:JSON.stringify(body)});}
export async function albumCommentsAPI(req,env){
  if(req.method==="OPTIONS")return isPublicOrigin(req.headers.get("Origin"))?new Response(null,{status:204,headers:commentHeaders}):commentJSON({error:"Forbidden"},403);
  if(!["GET","POST"].includes(req.method))return commentJSON({error:"Method not allowed"},405);
  if(req.method==="POST"&&!isPublicOrigin(req.headers.get("Origin")))return commentJSON({error:"Forbidden"},403);
  if(!env.FEATURE_LIMITER||!env.CMS)return commentJSON({error:"Comments temporarily unavailable."},503);
  try{
    if(!(await env.FEATURE_LIMITER.limit({key:"album-comments:"+(req.headers.get("CF-Connecting-IP")||"unknown")})).success)return commentJSON({error:"Try again shortly."},429);
    let body;
    if(req.method==="GET"){
      const q=new URL(req.url).searchParams,offset=q.get("offset")??"0";
      if(!/^\d{1,6}$/.test(offset))return commentJSON({error:"Invalid page."},400);
      body={album:q.get("album"),action:"list",offset:Number(offset)};
    }else{
      if(!env.VIEWER_DATA)return commentJSON({error:"Comments temporarily unavailable."},503);
      if(Number(req.headers.get("Content-Length")||0)>8192)return commentJSON({error:"Request too large."},413);
      let b;try{const raw=await req.text();if(raw.length>8192)return commentJSON({error:"Request too large."},413);b=JSON.parse(raw);}catch{return commentJSON({error:"Invalid request."},400);}
      let person;try{person=await authenticatedViewer((req.headers.get("Authorization")||"").replace(/^Bearer /,""),env);}catch{return commentJSON({error:"Sign in with Google again."},401);}
      if(!person.email||!viewerKey(person.uid))return commentJSON({error:"A verified Google account is required."},401);
      if(!b||!["list","post","delete"].includes(b.action))return commentJSON({error:"Invalid action."},400);
      body={album:b.album,action:b.action,uid:person.uid,offset:b.offset??0,id:b.id,body:b.text,displayName:b.displayName};
    }
    const r=await albumCommentCall(env,body);return commentJSON(await r.json(),r.status);
  }catch{return commentJSON({error:"Comments temporarily unavailable."},503);}
}
export async function studioAlbumComments(env,album,offset=0){const r=await albumCommentCall(env,{album,offset,studio:true});if(!r.ok)throw Error("Comments unavailable.");return r.json();}
export async function removeAlbumComment(form,env){const album=form.get("album"),id=form.get("comment"),r=await albumCommentCall(env,{album,id,action:"delete",studio:true});if(!r.ok)throw Error((await r.json()).error||"Could not remove comment.");return album;}
export async function saveAlbum(form,env){const r=await stub(env).fetch("https://cms.internal/album/save",{method:"POST",body:form}),b=await r.json();if(!r.ok)throw Error(b.error||"Album could not be saved.");return b.album;}
export async function publishAlbum(form,env,published){const album=form.get("album"),r=await stub(env).fetch("https://cms.internal/album/publish",{method:"POST",body:JSON.stringify({album,published})}),b=await r.json();if(!r.ok)throw Error(b.error||"Album could not be updated.");return album;}
export function albumPanel(albums,settings,token,{selected="",creating=false,series="",message="",comments=null,commentPage=0,visibility=null}={}){
  if(!albums||!settings)return '<section class="panel cms"><h2>Album management</h2><p class="notice">Album storage unavailable. Refresh to try again.</p></section>';
  const field=token=>'<input type="hidden" name="csrf" value="'+esc(token)+'">',target='/?albums=1';
  const status=a=>a.published?(a.draftChanged?'Published · draft changes':'Published'):'Draft';
  const rows=albums.map(a=>'<a class="album-admin-card" href="'+target+'&amp;album='+esc(a.id)+'">'+(a.draft.photos[0]?'<img src="'+esc(mediaURL(a.draft.photos[0]))+'" alt="">':'<span aria-hidden="true">▧</span>')+'<div><h3>'+esc(a.draft.title)+'</h3><p class="muted">'+esc(settings[a.draft.series]?.title||"Unknown series")+' · '+a.draft.photos.length+' photos</p><small>'+status(a)+'</small></div></a>').join("");
  const item=albums.find(a=>a.id===selected);
  const top='<nav class="actions series-nav"><a href="/#series">‹ All series</a><a href="'+target+'">All albums</a><a class="new-series-button" href="'+target+'&amp;newAlbum=1'+(seriesKey(series)?'&amp;forSeries='+esc(series):'')+'">+ Create album</a></nav>';
  const visibilityControl='<div class="album-visibility"><div><h3>Show Albums on pluffyminis</h3><p class="muted">'+(visibility===null?'Visibility unavailable. Refresh to try again.':visibility?'Visible to viewers.':'Hidden from viewers. Your albums and comments are kept.')+'</p></div>'+(visibility===null?'':'<form method="post" action="/cms/album/visibility">'+field(token)+'<button class="album-switch" type="submit" role="switch" aria-label="Show Albums on pluffyminis" aria-checked="'+visibility+'" name="visible" value="'+(visibility?"0":"1")+'"><span aria-hidden="true"></span><strong>'+(visibility?"ON":"OFF")+'</strong></button></form>')+'</div>';
  if(!creating&&!item)return top+'<section class="panel cms" id="albums"><h2>Album management</h2><p class="muted">Create photo collections for your series, including character artwork, posters and behind-the-scenes images.</p>'+visibilityControl+(message?'<p class="notice" role="status">'+esc(message)+'</p>':'')+(selected?'<p class="notice">Album not found.</p>':'')+'<div class="album-admin-grid">'+(rows||'<p class="muted">No albums yet. Create your first album.</p>')+'</div></section>';
  const draft=item?.draft||{series:hasProfile(settings,series)?series:"",title:"",description:"",photos:[]};
  const photos=draft.photos.map((id,i)=>'<div class="album-photo"><img src="'+esc(mediaURL(id))+'" alt="Album photo '+(i+1)+'"><label>Picture caption<textarea name="caption_'+esc(id)+'" maxlength="500" rows="3" placeholder="Optional caption">'+esc(draft.captions?.[id]||"")+'</textarea></label><label class="check-label"><input type="checkbox" name="remove_'+esc(id)+'" value="1"> Remove</label></div>').join("");
  const options='<option value="">Choose a series</option>'+Object.entries(settings).map(([key,v])=>'<option value="'+esc(key)+'"'+(key===draft.series?' selected':'')+'>'+esc(v.title)+(v.published?'':' (draft)')+'</option>').join("");
  return top+'<section id="albums" class="panel cms"><div class="section-head"><h2>'+(item?'Edit album':'Create album')+'</h2>'+(item?'<span class="draft-note">'+status(item)+'</span>':'')+'</div>'+visibilityControl+(message?'<p role="status" class="notice">'+esc(message)+'</p>':'')+
    '<form id="album-form" method="post" enctype="multipart/form-data" action="/cms/album">'+field(token)+'<input type="hidden" name="album" value="'+esc(item?.id||"")+'"><label for="album-series">Series</label><select id="album-series" name="series" required>'+options+'</select><label for="album-title">Album title</label><input id="album-title" name="title" value="'+esc(draft.title)+'" maxlength="160" required placeholder="e.g. Behind the scenes"><label for="album-description">Description (optional)</label><textarea id="album-description" name="description" rows="3" maxlength="2000">'+esc(draft.description)+'</textarea><h3>Photos</h3>'+(photos?'<div class="album-photo-grid">'+photos+'</div>':'<p class="muted">No photos uploaded yet.</p>')+'<label for="album-files">Add photos</label><input type="file" id="album-files" name="album_photo" accept="image/jpeg,image/png,image/webp" multiple><p class="muted">Choose several photos at once or add more in another batch. Add an individual caption to each photo. Up to 24 photos per album; the first photo is the cover.</p><div class="album-photo-grid" id="new-album-photos"></div><p id="album-status" class="notice" role="status"></p><div class="actions"><button type="submit">'+(item?'Save album changes':'Create album')+'</button><a href="'+target+'">Back to albums</a></div></form>'+
    (item?'<div class="publish-profile"><h3>Public album</h3><p class="muted">'+(item.published?(item.draftChanged?'Publish again to apply saved changes.':(visibility?'This album is published and visible on pluffyminis.':'This album is published. The Albums section is currently hidden.')):'This album is private until you publish it. The linked series must also be published.')+'</p><div class="actions"><form method="post" action="/cms/album/publish">'+field(token)+'<input type="hidden" name="album" value="'+esc(item.id)+'"><button type="submit">Publish album</button></form>'+(item.published?'<form method="post" action="/cms/album/unpublish">'+field(token)+'<input type="hidden" name="album" value="'+esc(item.id)+'"><button type="submit">Unpublish album</button></form><a href="https://pluffyminis.tonysiganlapok.com/pluffy-albums.html#'+esc(item.id)+'" target="_blank" rel="noopener">View public album ↗</a>':'')+'</div></div>':'')+(item?albumModeration(item,token,comments,commentPage):'')+'<script src="/studio-album.js" defer></script></section>';
}

function albumModeration(item,token,data,offset){
  const target="/?albums=1&amp;album="+esc(item.id)+"&amp;commentPage=";
  const rows=data?.comments?.map(c=>'<article class="album-admin-comment"><strong>'+esc(c.name)+'</strong> <small>'+esc(new Date(c.created).toLocaleString("en-MY",{timeZone:"Asia/Kuala_Lumpur"}))+'</small><p>'+esc(c.text)+'</p><form method="post" action="/cms/album/comment/delete"><input type="hidden" name="csrf" value="'+esc(token)+'"><input type="hidden" name="album" value="'+esc(item.id)+'"><input type="hidden" name="comment" value="'+esc(c.id)+'"><button type="submit">Remove comment</button></form></article>').join("");
  return '<section id="album-comments" class="publish-profile"><h3>Album comments</h3><p class="muted">Signed-in viewers can comment on published albums. You can remove inappropriate comments here.</p>'+(data?(rows||'<p class="muted">No comments on this page.</p>')+'<div class="actions">'+(offset>0?'<a href="'+target+Math.max(0,offset-COMMENT_PAGE)+'#album-comments">Newer comments</a>':'')+(data.nextOffset!==null?'<a href="'+target+data.nextOffset+'#album-comments">Older comments</a>':'')+'</div>':'<p class="notice">Comments could not be loaded. Refresh to retry.</p>')+'</section>';
}
export const albumScript="(()=>{const form=document.getElementById(\"album-form\");if(!form)return;const notice=document.getElementById(\"album-status\"),files=document.getElementById(\"album-files\"),button=form.querySelector('button[type=\"submit\"]'),grid=document.getElementById(\"new-album-photos\");\nasync function compress(file){\n if(![\"image/png\",\"image/jpeg\",\"image/webp\"].includes(file.type))throw Error(\"Use JPEG, PNG or WebP.\");\n if(file.size>20*1024*1024)throw Error(\"Images must be under 20 MB before resizing.\");\n const bitmap=await createImageBitmap(file);try{const scale=Math.min(1,1400/Math.max(bitmap.width,bitmap.height)),canvas=document.createElement(\"canvas\");canvas.width=Math.max(1,Math.round(bitmap.width*scale));canvas.height=Math.max(1,Math.round(bitmap.height*scale));const ctx=canvas.getContext(\"2d\");ctx.fillStyle=\"#fff\";ctx.fillRect(0,0,canvas.width,canvas.height);ctx.drawImage(bitmap,0,0,canvas.width,canvas.height);let blob;for(const q of [.86,.75,.62,.48,.34]){blob=await new Promise(ok=>canvas.toBlob(ok,\"image/jpeg\",q));if(blob&&blob.size<=750000)break;}if(!blob||blob.size>750000)throw Error(\"Could not resize one image. Choose a smaller file.\");return new File([blob],\"image.jpg\",{type:\"image/jpeg\"});}finally{bitmap.close();}\n}\n\nlet busy=false,queued=[];\nconst kept=()=>form.querySelectorAll('.album-photo input[type=\"checkbox\"]:not(:checked)').length;\nconst add=(file)=>{\n  const row=document.createElement(\"div\"),img=document.createElement(\"img\"),label=document.createElement(\"label\"),caption=document.createElement(\"textarea\"),remove=document.createElement(\"button\");\n  const url=URL.createObjectURL(file);row.className=\"album-photo pending-photo\";img.src=url;img.alt=file.name;label.textContent=\"Picture caption\";caption.maxLength=500;caption.rows=3;caption.placeholder=\"Optional caption\";label.append(caption);remove.type=\"button\";remove.textContent=\"Remove photo\";\n  const item={file,caption,url,row};queued.push(item);row.append(img,label,remove);grid.append(row);\n  remove.addEventListener(\"click\",()=>{if(busy)return;queued=queued.filter(x=>x!==item);URL.revokeObjectURL(url);row.remove();notice.textContent=queued.length+\" new photo(s) selected.\";});\n};\nfiles.addEventListener(\"change\",()=>{\n  if(busy)return;let skipped=0;\n  for(const file of files.files){if(kept()+queued.length>=24||![\"image/jpeg\",\"image/png\",\"image/webp\"].includes(file.type)||file.size>20*1024*1024){skipped++;continue;}\n   if(queued.some(x=>x.file.name===file.name&&x.file.size===file.size&&x.file.lastModified===file.lastModified)){skipped++;continue;}add(file);\n  }\n  files.value=\"\";notice.textContent=queued.length+\" new photo(s) selected.\"+(skipped?\" Some files were skipped (duplicate, unsupported, too large or album limit).\":\"\");\n});\nform.addEventListener(\"submit\",async e=>{e.preventDefault();if(busy)return;busy=true;button.disabled=true;let locked=[];try{\n if(kept()+queued.length>24)throw Error(\"An album can contain up to 24 photos.\");\n const data=new FormData(form);data.delete(\"album_photo\");const batch=queued.map(x=>({file:x.file,caption:x.caption.value}));\n locked=[...form.querySelectorAll(\"input:not([type=hidden]), textarea, select, button[type=button]\")].filter(x=>!x.disabled);locked.forEach(x=>x.disabled=true);\n for(let i=0;i<batch.length;i++){notice.textContent=\"Preparing photo \"+(i+1)+\" of \"+batch.length+\"…\";data.append(\"album_photo\",await compress(batch[i].file));data.append(\"new_photo_caption\",batch[i].caption); }\n const tr=await fetch(\"/csrf\",{credentials:\"same-origin\",cache:\"no-store\"});\n if(!tr.ok)throw Error(\"Sign in in another Studio tab, then retry here. Your album details are still in the form.\");\n const {csrf}=await tr.json();if(typeof csrf!==\"string\"||!/^[a-f0-9]{64}$/.test(csrf))throw Error(\"Unable to refresh the form.\");\n data.set(\"csrf\",csrf);notice.textContent=\"Saving album…\";\n const r=await fetch(form.action,{method:\"POST\",body:data,headers:{Accept:\"application/json\"},credentials:\"same-origin\",cache:\"no-store\"});\n if(r.status===401||r.status===403)throw Error(\"Your session changed. Sign in in another Studio tab and retry.\");\n if(!r.ok){const doc=new DOMParser().parseFromString(await r.text(),\"text/html\");throw Error(doc.querySelector(\"p\")?.textContent||doc.body.textContent?.slice(0,250)||\"Unable to save album.\");}\n const saved=await r.json();if(typeof saved.location!==\"string\"||!saved.location.startsWith(\"/?albums=1&album=\"))throw Error(\"Unable to confirm save. Check your albums before retrying.\");location.assign(saved.location);\n}catch(err){notice.textContent=err.message||\"Upload failed.\";busy=false;button.disabled=false;locked.forEach(x=>x.disabled=false);}});})();";


export function soundtrackSeriesPanel(settings){
  return '<section id="soundtrack" class="panel cms"><div class="section-head"><h2>Soundtrack Manager</h2></div><p class="muted">Choose a series to manage its song credits, streaming links, artwork and embedded players.</p><div class="series-grid">'+(settings?Object.entries(settings).map(([key,d])=>'<a class="series-card" href="'+seriesURL(key)+'#soundtrack">'+seriesArtwork(d)+'<div><h3>'+esc(d.title)+'</h3><p class="muted">'+d.count+' planned episode'+(d.count===1?'':'s')+'</p></div><span class="series-arrow" aria-hidden="true"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m9 18 6-6-6-6"/></svg></span></a>').join(""):'<p class="notice">Series settings unavailable. Refresh to try again.</p>')+'</div></section>';
}
export function soundtrackPanel(series,settings,overrides,selected,token,message=""){
  if(!settings||!overrides)return '<section id="soundtrack" class="panel cms"><h2>Soundtrack Manager</h2><p class="notice">Episode storage unavailable. Try refreshing.</p></section>';
  const count=settings[series].count;
  if(!count)return '<section id="soundtrack" class="panel cms"><h2>Soundtrack Manager</h2><p>No episodes planned yet.</p><a href="#series-settings">Set episode count</a></section>';
  const n=Math.min(episode(selected)||1,count),d=overrides[n]||defaultEpisode(series,n),tracks=Array.isArray(d.tracks)?d.tracks:[];
  const size=48,start=Math.floor((n-1)/size)*size+1,end=Math.min(start+size-1,count);
  const url=num=>seriesURL(series)+"&edit="+num+"#soundtrack";
  const nav=Array.from({length:end-start+1},(_,i)=>{const num=start+i,ep=overrides[num]||defaultEpisode(series,num),songs=Array.isArray(ep.tracks)?ep.tracks.length:0;return '<a class="ep-pick'+(num===n?' selected':'')+'" href="'+url(num)+'" aria-label="Episode '+num+' — '+songs+' songs"'+(num===n?' aria-current="page"':'')+'>'+num+'<small style="display:block;font-size:.65rem">'+songs+' songs</small></a>';}).join("");
  const paging=(start>1?'<a href="'+url(start-1)+'">Previous</a>':'')+(end<count?'<a href="'+url(end+1)+'">Next</a>':'');
  return '<section id="soundtrack" class="panel cms"><div class="section-head"><h2>Soundtrack Manager</h2><a href="/#soundtrack">All soundtracks</a></div><p class="muted">Select an episode to edit its music credits independently of video uploads, release dates and viewer access.</p><p><a href="#soundtrack-playlist-settings">Playlist and cover settings</a></p><form method="get" action="/#soundtrack" class="jump-form"><input type="hidden" name="series" value="'+esc(series)+'"><label for="soundtrack-jump">Go to episode</label><div class="jump-row"><input type="number" id="soundtrack-jump" name="edit" min="1" max="'+count+'" value="'+n+'" required><button type="submit">Go</button></div></form><div class="ep-picks">'+nav+'</div><div class="pager"><span>'+start+'–'+end+' of '+count+'</span>'+paging+'</div><div class="section-head episode-edit-title"><h3>Episode '+n+' · Soundtrack</h3><span class="muted">'+tracks.length+' saved song'+(tracks.length===1?'':'s')+'</span></div>'+(message?'<p role="status" class="notice">'+esc(message)+'</p>':'')+'<form method="post" action="/cms/save"><input type="hidden" name="csrf" value="'+esc(token)+'"><input type="hidden" name="series" value="'+esc(series)+'"><input type="hidden" name="episode" value="'+n+'"><input type="hidden" name="section" value="soundtrack"><input type="hidden" name="song_form" value="1"><input type="hidden" name="source_form" value="1"><p class="muted">Paste one or more official music links into the Song sources box, one per line. Spotify, YouTube, Apple Music and SoundCloud embed URLs enable inline players. Epidemic Sound remains an external track link.</p><div id="songs">'+(tracks.length?tracks.map(songRow).join(""):songRow())+'</div><template id="song-template">'+songRow()+'</template><p><button type="button" id="add-song">+ Add another song</button></p><script src="/cms-form.js" defer></script><div class="actions"><button name="action" value="save">'+(settings[series].published?'Save &amp; publish soundtrack':'Save soundtrack')+'</button></div></form></section>';
}
