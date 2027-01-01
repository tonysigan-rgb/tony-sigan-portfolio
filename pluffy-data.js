/* ================================================================
   PLUFFY MINIS — EPISODE SCHEDULE (used by drama.html, pluffyminis.html, videos.html)

   Episodes play only from Cloudflare R2 (videoBase below). An episode is watchable once its file
   (ps-epNN.mp4) is in the Cloudflare folder; until then it shows as SOON. No YouTube links needed.
   release:  the Monday it unlocks on this website ("YYYY-MM-DD", unlocks 8:00 AM Malaysia time).
             Leave it out after the first dated episode and it is set automatically to the Monday
             one week after the previous episode (EP06 = 30 Nov 2026, EP07 = 7 Dec, ...).
             Unreleased episodes remain unavailable until the release date.
             Guest previews: EP01–03; later free episodes require a verified viewer account.
   plot:     optional one- or two-line summary (logline).
   thumbAt:  optional — the second of the episode to use as its thumbnail (otherwise picked automatically).
   name:     optional episode title, e.g. "The Wrong Person to Love" (keep title: "Episode N" as it is).
   ================================================================ */
window.PLUFFY = {
  channel: "https://www.youtube.com/@itsmetslFilms",
  subscribe: "https://www.youtube.com/@itsmetslFilms?sub_confirmation=1",
  handle: "@itsmetslFilms",
  // Every playback URL passes through the access-controlled Worker.
  videoBase: "https://pluffy-studio.tonysigan.workers.dev/api/free-video?ep=",
  videoPattern: "ps-ep{nn}.mp4",
  // Subtitles live in subs/ (ps-epNN.<lang>.vtt: en, ms, zh, ko, tl, th, vi, ja). Change the version after edits so phones fetch the new copy.
  subsVersion: "20261222-ja-ep01-08",
  // Episode comments server (Cloudflare Worker, code in cloudflare/comments-worker.js). Empty = "coming soon".
  commentsApi: "https://pluffy-comments.tonysigan.workers.dev",
  googleClientId: "537130988058-m8nk7l7ed010ioh3lbj83vr1vc40hti1.apps.googleusercontent.com",
  episodes: [
    { title: "Episode 1", plot: "A drunken mistake involving secret love letters and an unexpected kiss turns Theo's academic rivalry with Raymond into something far more complicated." },
    { title: "Episode 2", plot: "Theo struggles with the consequences of his confession as his longtime crush, Owen, and his academic rival, Raymond, begin competing for his affection." },
    { title: "Episode 3", thumbAt: 28, plot: "As Owen and Raymond grow closer to Theo, their increasingly romantic gestures leave him questioning his true feelings." },
    { title: "Episode 4", thumbAt: 73, plot: "Kristovian's unexpected affection complicates Theo's already tangled love life, turning a love triangle into a competition between three hearts.", release: "2026-11-09" },
    { title: "Episode 5", thumbAt: 108, plot: "Jealousy and misunderstandings push Raymond away as Theo's growing closeness with Kristovian threatens their fragile relationship.", release: "2026-11-23" },
    { title: "Episode 6", thumbAt: 56, name: "The Wrong Person to Love", plot: "A seemingly innocent house party turns into an emotional confrontation when Raymond forces Theo to face the hearts he has unknowingly hurt." },
    { title: "Episode 7", plot: "Owen feels like kissing Theo isn’t right." },
    { title: "Episode 8", plot: "" },
    { title: "Episode 9", plot: "" },
    { title: "Episode 10", plot: "" },
    { title: "Episode 11", plot: "" },
    { title: "Episode 12", plot: "" },
    { title: "Episode 13", plot: "" },
    { title: "Episode 14", plot: "" },
    { title: "Episode 15", plot: "" },
    { title: "Episode 16", plot: "" },
    { title: "Episode 17", plot: "" },
    { title: "Episode 18", plot: "" },
    { title: "Episode 19", plot: "" },
    { title: "Episode 20", plot: "" },
    { title: "Episode 21", plot: "" },
    { title: "Episode 22", plot: "" },
    { title: "Episode 23", plot: "" },
    { title: "Episode 24", plot: "" },
    { title: "Episode 25", plot: "" },
    { title: "Episode 26", plot: "" },
    { title: "Episode 27", plot: "" },
    { title: "Episode 28", plot: "" },
    { title: "Episode 29", plot: "" },
    { title: "Episode 30", plot: "" },
    { title: "Episode 31", plot: "" },
    { title: "Episode 32", plot: "" },
    { title: "Episode 33", plot: "" },
    { title: "Episode 34", plot: "" },
    { title: "Episode 35", plot: "" },
    { title: "Episode 36", plot: "" },
    { title: "Episode 37", plot: "" },
    { title: "Episode 38", plot: "" },
    { title: "Episode 39", plot: "" },
    { title: "Episode 40", plot: "" },
  ],
};

/* ================================================================
   SOUNDTRACK — songs per episode (all from Epidemic Sound), in the order you list them.
   Shown when viewers tap the music button above CC.  by / feat: [name, artist page]
   link: the song's own Epidemic Sound page (the title opens it). Without a link, the title opens
   Epidemic Sound's search for that song + artist.
   ================================================================ */
window.PLUFFY.soundtrack = {
  1: [
    { title: "Shut Your Mouth (and Kiss Me)", link: "https://www.epidemicsound.com/music/tracks/648d695c-02ac-4e99-b59b-52c7a2bc8efb/", by: [["Loving Caliber", "https://www.epidemicsound.com/artists/loving-caliber/"]] },
    { title: "Like It Like That", link: "https://www.epidemicsound.com/music/tracks/f942b50a-f928-46e7-afb3-78fe41186b85/", by: [["Mindme", "https://www.epidemicsound.com/artists/mindme/"]], feat: [["Le June", "https://www.epidemicsound.com/artists/le-june/"]] },
  ],
  2: [
    { title: "A Letter to Buddy", link: "https://www.epidemicsound.com/music/tracks/c00df26c-a8eb-437a-917f-a3a575d00a47/", by: [["Holy See", "https://www.epidemicsound.com/artists/holy-see/"]] },
    { title: "In Love", link: "https://www.epidemicsound.com/music/tracks/6fa0f12c-9285-3148-80c3-e3c629b16ac3/", by: [["Gamma Skies", "https://www.epidemicsound.com/artists/gamma-skies/"]] },
  ],
  3: [
    { title: "Why I Try", link: "https://www.epidemicsound.com/music/tracks/42c886c7-0545-3c98-9e83-9785dd6c8f15/", by: [["Loving Caliber", "https://www.epidemicsound.com/artists/loving-caliber/"]] },
    { title: "Skip the Small Talk", link: "https://www.epidemicsound.com/music/tracks/87fe8bef-def0-457b-9907-788016c7f86d/", by: [["Gamma Skies", "https://www.epidemicsound.com/artists/gamma-skies/"]] },
  ],
  4: [
    { title: "Fire", link: "https://www.epidemicsound.com/music/tracks/ca5077b3-661b-46ab-b0f2-bd7cb12a9b24/", by: [["Tilden Parc", "https://www.epidemicsound.com/artists/tilden-parc/"]] },
    { title: "Life of the Party", link: "https://www.epidemicsound.com/music/tracks/ad98eae7-2705-4190-bdff-b2fe50b455c8/", by: [["Maybe", "https://www.epidemicsound.com/artists/maybe-2/"]] },
    { title: "Number One", link: "https://www.epidemicsound.com/music/tracks/5b7d1e23-e612-37f5-92c4-bf8f923fbc14/", by: [["Romaro", "https://www.epidemicsound.com/artists/romaro/"]], feat: [["Elena Persson", "https://www.epidemicsound.com/artists/elena-persson/"]] },
  ],
  5: [
    { title: "I Do Believe", link: "https://www.epidemicsound.com/music/tracks/6e34314d-2bbf-3115-8d35-31f5ac1c6db6/", by: [["Craig Reever", "https://www.epidemicsound.com/artists/craig-reever/"]], feat: [["Mia Niles", "https://www.epidemicsound.com/artists/mia-niles/"]] },
    { title: "Stay with Me", link: "https://www.epidemicsound.com/music/tracks/34ed1964-6c8c-4bb6-9633-d405f2b55e09/", by: [["IFCHAN", "https://www.epidemicsound.com/artists/ifchan/"], ["SCENE", "https://www.epidemicsound.com/artists/scene/"]] },
  ],
  6: [
    { title: "Bad for You", link: "https://www.epidemicsound.com/music/tracks/73f51609-8331-4e98-a43f-e2ed49241b89/", by: [["Vicki Vox", "https://www.epidemicsound.com/artists/vicki-vox/"]] },
    { title: "Not Gonna Wake Up", link: "https://www.epidemicsound.com/music/tracks/1b4dcdcb-62e9-4d59-9103-f762b718fce6/", by: [["Mindme", "https://www.epidemicsound.com/artists/mindme/"]], feat: [["Mia Pfirrman", "https://www.epidemicsound.com/artists/mia-pfirrman/"]] },
    { title: "Safe and Sound", link: "https://www.epidemicsound.com/music/tracks/ec0a9f93-8587-3314-98fe-f9b9844f323d/", by: [["CLNGR", "https://www.epidemicsound.com/artists/clngr/"]] },
  ],
  7: [
    { title: "Pandemonium (Tribute Version)", link: "https://www.epidemicsound.com/music/tracks/fc3c3991-66b1-3144-8790-a5fca2e75481/", by: [["Mondays", "https://www.epidemicsound.com/artists/mondays/"]], feat: [["Hanna Stone", "https://www.epidemicsound.com/artists/hanna-stone/"]] },
    { title: "I’ll Do It All over Again", link: "https://www.epidemicsound.com/music/tracks/a7fe5f30-0723-4181-a74a-db3d344c3ee3/", by: [["Mindme", "https://www.epidemicsound.com/artists/mindme/"]] },
  ],
};

/* ================================================================
   MONDAY RELEASE SCHEDULE — every episode unlocks at 8:00 AM Malaysia time (UTC+8) on its Monday.
   Undated episodes after a dated one get the Monday one week later, so the weekly schedule keeps
   going on its own. Episodes unlock at their scheduled time.
   ================================================================ */
(function () {
  const P = window.PLUFFY;
  P.releaseHour = "08:00";
  let prev = null;
  P.episodes.forEach((e) => {
    if (e.release) { prev = e.release; e.releaseAuto = false; return; }
    if (!prev) return;
    const d = new Date(prev + "T00:00:00Z"); d.setUTCDate(d.getUTCDate() + 7);
    e.release = prev = d.toISOString().slice(0, 10); e.releaseAuto = true;
  });
  P.releaseAt = (e) => (e && e.release ? new Date(`${e.release}T${P.releaseHour}:00+08:00`).getTime() : 0);
})();

/* ================================================================
   CONTINUE WATCHING + THUMBNAILS + COUNTDOWN (shared by every page and the apps)
   - Progress is saved on this device only (no account): last episode, position, finished episodes.
   - Thumbnails: assets/thumbs/ps-epNN.jpg, made automatically from each uploaded episode.
   ================================================================ */
(function () {
  const P = window.PLUFFY;
  const KEY = "pluffy-progress-v1";
  const load = () => { try { return JSON.parse(localStorage.getItem(KEY) || "null") || { eps: {} }; } catch (_) { return { eps: {} }; } };
  const save = (p) => { try { localStorage.setItem(KEY, JSON.stringify(p)); } catch (_) {} };
  P.legacyThumbUrl = (n) => `assets/thumbs/ps-ep${String(n).padStart(2, "0")}.jpg`;
  P.thumbUrl = (n,key="ps") => `https://pluffy-studio.tonysigan.workers.dev/api/thumbnail?series=${encodeURIComponent(key)}&ep=${encodeURIComponent(n)}`;
  // remember where the viewer is in episode n (seconds t of dur)
  P.saveProgress = (n, t, dur) => {
    if (!(n > 0) || !(dur > 0)) return;
    const p = load();
    const done = t >= dur - 12;
    p.eps[n] = { t: Math.round(t), dur: Math.round(dur), done: done || (p.eps[n] && p.eps[n].done) || false, at: Math.max(Date.now(), (Number(p.historyClearedAt)||0)+1) };
    p.last = { ep: n, t: done ? 0 : Math.round(t), done, at: Date.now() };
    save(p);
  };
  P.progressOf = (n) => load().eps[n] || null;
  P.history = () => { const p=load();return Object.entries(p.eps||{}).map(([k,v])=>({...v,ep:Number(k),at:Number(v?.at)||((p.last?.ep===Number(k))?Number(p.last.at)||1:0)})).filter(v=>Number.isInteger(v.ep)&&v.ep>0&&v.ep<=P.episodes.length&&Number(v.dur)>0&&(Number(v.t)>0||v.done)).filter(v=>!p.historyClearedAt||v.at>Number(p.historyClearedAt)).sort((a,b)=>b.at-a.at||b.ep-a.ep); };
  // One history entry per playable series. Progress currently belongs to P.S. only.
  P.seriesHistory = () => {
    const items=[],history=P.history(),p=load();
    if(history.length){
      const latest=history[0],last=p.last&&p.last.ep===latest.ep?p.last:latest;
      let ep=latest.ep,t=Math.max(0,Math.floor(Number(last.t)||0)),next=false;
      if(last.done){
        const nextIndex=P.episodes.findIndex((e,i)=>i>=ep&&e.uploaded&&P.releaseAt(e)<=Date.now());
        if(nextIndex>=0){ep=nextIndex+1;const progress=p.eps[ep];t=progress&&!progress.done?Math.max(0,Math.floor(Number(progress.t)||0)):0;next=true;}
        else t=0;
      }
      items.push({key:"ps",ep,t,next,at:latest.at});
    }
    // Per-series local resume positions; keep unrelated series separated.
    try{
      const recent=JSON.parse(localStorage.getItem("pluffy-series-progress-v1")||"{}");
      const cleared=Number(localStorage.getItem("pluffy-series-history-cleared-v1")||0);
      for(const [key,v] of Object.entries(recent)){
        if(key!=="i-dont-want-to-live-yet"&&!/^s-[a-f0-9]{32}$/.test(key))continue;
        const ep=Number(v?.ep),at=Number(v?.at),t=Number(v?.t);
        if(Number.isInteger(ep)&&ep>0&&ep<=999&&Number.isFinite(at)&&at>cleared&&Number.isFinite(t)&&t>0)
          items.push({key,ep,t:Math.floor(t),next:false,at});
      }
    }catch(_){}
    return items.sort((a,b)=>b.at-a.at);
  };
  // Clear the history display without deleting resume positions or the saved series list.
  P.clearHistory = () => {
    try {
      const p=load();
      p.historyClearedAt=Math.max(Date.now(),...P.history().map(v=>v.at));
      localStorage.setItem(KEY,JSON.stringify(p));
      localStorage.setItem("pluffy-series-history-cleared-v1",String(Date.now()));
      window.dispatchEvent(new Event("pluffy-history-change"));
      return true;
    } catch (_) { return false; }
  };
  // where to pick up: the unfinished episode, or the next one after a finished episode
  P.resumePoint = () => {
    const p = load();
    if (!p.last) return null;
    const avail = (i) => P.episodes[i - 1] && P.episodes[i - 1].uploaded && P.releaseAt(P.episodes[i - 1]) <= Date.now();
    if (!p.last.done && p.last.t > 8 && avail(p.last.ep)) return { ep: p.last.ep, t: p.last.t, next: false };
    for (let i = p.last.ep + 1; i <= P.episodes.length; i++) if (avail(i)) { const e = p.eps[i]; return { ep: i, t: e && !e.done ? e.t : 0, next: true }; }
    return null;
  };
  P.clock = (s) => { s = Math.max(0, Math.floor(s)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`; };
  // "2d 14h" / "5h 12m" / "12m"
  P.countdown = (ts) => {
    let s = Math.max(0, Math.floor((ts - Date.now()) / 1000));
    const d = Math.floor(s / 86400); s -= d * 86400; const h = Math.floor(s / 3600); s -= h * 3600; const m = Math.max(1, Math.ceil(s / 60));
    return d ? `${d}d ${h}h` : h ? `${h}h ${String(m === 60 ? 59 : m).padStart(2, "0")}m` : `${m}m`;
  };
})();

/* ================================================================
   UPLOADED-EPISODE CHECK
   An episode can only be watched once its video file (ps-epNN.mp4) is in the Cloudflare folder.
   Until then it shows as SOON on every page and in the apps.
   Pages call PLUFFY.whenReady(fn): it asks Cloudflare which files exist, sets
   episode.uploaded = true / false, then runs fn. If Cloudflare can't be reached right now, the
   last result this device saw is used, so the episode list doesn't go blank.
   ================================================================ */
(function () {
  const P = window.PLUFFY;
  const publicFileUrl = i => P.videoBase + (i+1);
  P.catalog={};P.seriesEpisodes={};P.accessReady=false;
  // Display-only snapshot: never authorizes playback, checkout, or access.
  const DISPLAY_KEY="pluffy-availability-display-v1";
  P.displayAvailability=null;
  const readDisplay=()=>{try{
    const value=JSON.parse(localStorage.getItem(DISPLAY_KEY)||"null");
    return value && Date.now()-value.t<24*60*60*1000 && Date.now()>=value.t &&
      Array.isArray(value.status)&&value.status.length===P.episodes.length &&
      value.status.every(x=>x&&typeof x.out==="boolean"&&typeof x.early==="boolean"&&typeof x.paid==="boolean")?value.status:null;
  }catch{return null;}};
  P.episodeDisplayStatus=i=>P.displayAvailability?.[i]||null;
  // Public catalogue badges reflect confirmed released episodes, never series type.
  P.seriesReleaseCount=key=>key==="ps"?
    (P.displayAvailability?P.displayAvailability.filter(e=>e.out===true).length:null):
    (P.accessReady&&Object.hasOwn(P.catalog,key)?Object.values(P.seriesEpisodes[key]||{}).filter(e=>e?.released===true).length:null);
  P.seriesSoundtrackPlaylist=key=>{
    const raw=P.catalog?.[key]?.soundtrackPlaylist??(key==="ps"?"https://www.epidemicsound.com/playlist/73t08f4w20qjr9vem29r618nku6jr8bw/":"");
    if(typeof raw!=="string"||!raw)return "";
    try{const u=new URL(raw);return u.protocol==="https:"&&["www.epidemicsound.com","epidemicsound.com"].includes(u.hostname)&&!u.username&&!u.password&&!u.port&&/^\/playlist\/[A-Za-z0-9_-]+\/?$/.test(u.pathname)?u.href:"";}catch{return "";}
  };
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
  const providers=[["Epidemic Sound","epidemic"],["Spotify","spotify"],["YouTube","youtube"],["Apple Music","apple"],["SoundCloud","soundcloud"]];
  P.musicEmbedSource=value=>{
    for(const [,p] of providers){const url=musicURL(value,p,"track");if(!url)continue;const u=new URL(url);
      if(p==="spotify"&&u.pathname.startsWith("/embed/track/")||p==="youtube"&&u.pathname.startsWith("/embed/")||p==="apple"&&u.hostname==="embed.music.apple.com"||p==="soundcloud"&&u.hostname==="w.soundcloud.com")return url;
    }return "";
  };
  P.musicLinks=track=>{
    const raw=[...(Array.isArray(track?.sources)?track.sources:[]),track?.link,track?.spotifyLink,track?.youtubeLink,track?.appleMusicLink,track?.soundcloudLink];
    const links=[];
    for(const [provider,platform] of providers){
      const matches=raw.map(v=>musicURL(v,platform,"track")).filter(Boolean);
      const url=matches.find(P.musicEmbedSource)||matches[0];if(url)links.push({provider,url});
    }
    return links;
  };
  // Artwork metadata only. A series cover is always available as a visual fallback.
  const artCache=new Map();
  const metadata=(url)=>{try{return fetch(url,{credentials:"omit",...(typeof AbortSignal!=="undefined"&&typeof AbortSignal.timeout==="function"?{signal:AbortSignal.timeout(4000)}:{})}).then(r=>r.ok?r.json():null).catch(()=>null);}catch{return Promise.resolve(null);}};
  const safeImageURL=(value,domain)=>{try{const u=new URL(value);return u.protocol==="https:"&&!u.username&&!u.password&&!u.port&&domain(u.hostname)?u.href:"";}catch{return "";}};
  async function trackArtworkURL(links){
    const sp=(links||[]).find(p=>p.provider==="Spotify"&&musicURL(p.url,"spotify","track"));
    if(sp){
      const id=new URL(sp.url).pathname.match(/\/track\/([A-Za-z0-9]+)\/?$/)?.[1];
      if(id){const key="sp:"+id;if(!artCache.has(key))artCache.set(key,metadata("https://open.spotify.com/oembed?url="+encodeURIComponent("https://open.spotify.com/track/"+id)).then(v=>safeImageURL(v?.thumbnail_url,h=>h==="i.scdn.co"||h.endsWith(".spotifycdn.com")||h==="mosaic.scdn.co")));const art=await artCache.get(key);if(art)return art;}
    }
    const yt=(links||[]).find(p=>p.provider==="YouTube"&&musicURL(p.url,"youtube","track"));
    if(yt){const u=new URL(yt.url);const id=u.hostname==="youtu.be"?u.pathname.slice(1):u.pathname==="/watch"?u.searchParams.get("v"):u.pathname.match(/^\/(?:embed|shorts)\/([A-Za-z0-9_-]{11})\/?$/)?.[1];if(/^[A-Za-z0-9_-]{11}$/.test(id||""))return "https://i.ytimg.com/vi/"+id+"/mqdefault.jpg";}
    const apple=(links||[]).find(p=>p.provider==="Apple Music"&&musicURL(p.url,"apple","track"));
    if(apple){const u=new URL(apple.url),id=u.searchParams.get("i")||u.pathname.match(/\/(\d+)\/?$/)?.[1],country=u.pathname.split("/")[1];if(/^\d+$/.test(id||"")){const key="am:"+country+":"+id;if(!artCache.has(key))artCache.set(key,metadata("https://itunes.apple.com/lookup?id="+id+"&country="+encodeURIComponent(country)).then(v=>safeImageURL(v?.results?.find(x=>String(x.trackId)===id)?.artworkUrl100,h=>h==="mzstatic.com"||h.endsWith(".mzstatic.com"))));const art=await artCache.get(key);if(art)return art;}}
    const sc=(links||[]).find(p=>p.provider==="SoundCloud"&&musicURL(p.url,"soundcloud","track"));
    if(sc){const u=new URL(sc.url),url=u.hostname==="w.soundcloud.com"?u.searchParams.get("url"):u.href,key="sc:"+url;if(!artCache.has(key))artCache.set(key,metadata("https://soundcloud.com/oembed?format=json&url="+encodeURIComponent(url)).then(v=>safeImageURL(v?.thumbnail_url,h=>h==="sndcdn.com"||h.endsWith(".sndcdn.com"))));const art=await artCache.get(key);if(art)return art;}
    return "";
  }
  P.loadTrackArtwork=(img,links)=>{
    if(!img)return;const fallback=img.getAttribute("src")||"drama-icon.png";
    trackArtworkURL(links).then(url=>{if(!url||!img.isConnected)return;img.addEventListener("error",()=>{img.src=fallback;},{once:true});img.src=url;}).catch(()=>{});
  };
  P.seriesSoundtrackPlaylists=key=>[
    {provider:"Epidemic Sound",url:P.seriesSoundtrackPlaylist(key)},
    {provider:"Spotify",url:musicURL(P.catalog?.[key]?.spotifyPlaylist,"spotify","playlist")},
    {provider:"YouTube",url:musicURL(P.catalog?.[key]?.youtubePlaylist,"youtube","playlist")}
  ].filter(x=>x.url);
  P.seriesSoundtrackCover=key=>safeImage(P.catalog?.[key]?.soundtrackCover);
  P.seriesReleaseBadge=key=>{const count=P.seriesReleaseCount(key);return {count,live:count>0,label:count===null?"CHECK AVAILABILITY":count===0?"UPCOMING":count===1?"1 EPISODE OUT NOW":count+" EPISODES OUT NOW"};};
  P.isPremium=(key,n)=>{const cfg=P.catalog[key];return cfg?(Array.isArray(cfg.premiumEpisodes)?cfg.premiumEpisodes.includes(n):n>cfg.free&&n<=cfg.count):Number.isInteger(n)&&n>=9&&n<=(key==="ps"?40:999);};
  P.requiresLogin=(key,n)=>Number.isInteger(n)&&n>=1&&n<=(key==="ps"?40:999)&&!P.isPremium(key,n)&&(Array.isArray(P.catalog[key]?.loginEpisodes)?P.catalog[key].loginEpisodes.includes(n):n>=4);
  P.fileUrl=i=>P.accessReady&&!P.isPremium("ps",i+1)?P.episodes[i]?.playbackURL||"":"";
  // true / false per episode, or null if the check couldn't run
  const KEY = "pluffy-uploaded-v2", LAST = "pluffy-uploaded-last-v2", MAX_AGE = 5 * 60 * 1000;
  const lastKnown = () => { try { const l = JSON.parse(localStorage.getItem(LAST) || "null"); return Array.isArray(l) ? l : null; } catch (_) { return null; } };
  const head = (u) => fetch(u, { method: "HEAD", cache: "no-store", mode: "cors" }).then((r) => r.ok, () => null);
  async function check() {
    try { const c = JSON.parse(sessionStorage.getItem(KEY) || "null"); if (c && Date.now() - c.t < MAX_AGE && c.n === P.episodes.length) return c.list; } catch (_) {}
    const n = P.episodes.length, list = new Array(n).fill(false);
    let misses = 0;
    // check in small groups; stop after 3 missing in a row past the last uploaded file
    for (let i = 0; i < Math.min(n,3) && misses < 3; i += 3) {
      const idx = [i, i + 1, i + 2].filter((k) => k < Math.min(n,3));
      const res = await Promise.all(idx.map((k) => (publicFileUrl(k) ? head(publicFileUrl(k)) : false)));
      if (res.some((r) => r === null)) return null;   // Cloudflare unreachable / blocked
      res.forEach((ok, j) => { list[idx[j]] = ok; misses = ok ? 0 : misses + 1; });
    }
    try { sessionStorage.setItem(KEY, JSON.stringify({ t: Date.now(), n, list })); localStorage.setItem(LAST, JSON.stringify(list)); } catch (_) {}
    return list;
  }
  P.teasers = {ps:"3OxIWTSi5Rs","i-dont-want-to-live-yet":""};
  P.seriesProfiles={};
  const catalogueKey=k=>typeof k==="string"&&(k==="ps"||k==="i-dont-want-to-live-yet"||/^s-[a-f0-9]{32}$/.test(k));
  // Published bundled artwork is relative to the frontend currently in use. The
  // custom domain is primary, but the GitHub Pages backup remains self-contained.
  const safeImage=v=>{
    if(typeof v!=="string")return "";
    if(/^https:\/\/pluffy-studio\.tonysigan\.workers\.dev\/api\/media\/m-[a-f0-9]{32}$/.test(v)||v==="drama-icon.png")return v;
    const path=v.replace(/^https:\/\/(?:pluffyminis\.tonysiganlapok\.com\/|tonysigan-rgb\.github\.io\/tony-sigan-portfolio\/)/,"");
    return /^assets\/projects\/[A-Za-z0-9_.%-]+$/.test(path)?path:"";
  };
  P.applyCatalogue=(series)=>{
    for(const item of series)if((item.key==="ps"||item.key==="i-dont-want-to-live-yet")&&typeof item.universe!=="string")item.universe="P.S. Universe";
    for(const [key,profile] of Object.entries(P.seriesProfiles)){
      let item=series.find(s=>s.key===key);
      if(item){item.title=profile.title;item.blurb=profile.synopsis;item.poster=profile.poster||item.poster;}
      else {item={key,title:profile.title,poster:profile.poster||"drama-icon.png",blurb:profile.synopsis,tags:["PLUFFYMINIS ORIGINAL"],upcoming:true,status:"soon",label:"UPCOMING",link:"app.html#/series/"+key};series.push(item);}
      item.featuredPoster=safeImage(profile.featuredPoster);
      if(typeof profile.category==="string"){item.category=profile.category;item.tags=profile.category.split("·").map(s=>s.trim()).filter(Boolean);}
      if(typeof profile.universe==="string")item.universe=profile.universe;
    }
    return series;
  };
  const universeKey=name=>typeof name==="string"?name.trim().replace(/\s+/g," ").toLowerCase():"";
  P.relatedSeries=(series,current)=>{const key=universeKey(current?.universe);return key?series.filter(s=>s.key!==current.key&&universeKey(s.universe)===key):[];};
  async function loadCMS(){
    const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),/\/pluffy-explore(?:\.html)?$/.test(location.pathname)?8000:2500);
    try{
      const response=await fetch("https://pluffy-studio.tonysigan.workers.dev/api/cms",{cache:"no-store",signal:controller.signal,credentials:"omit"});
      if(!response.ok)return;
      const data=await response.json();
      const profiles={};
      for(const [key,v] of Object.entries(data.series||{})){
        if(!catalogueKey(key)||typeof v?.title!=="string"||!v.title||v.title.length>160||typeof v.synopsis!=="string")continue;
        profiles[key]={title:v.title,synopsis:v.synopsis.slice(0,3000),poster:safeImage(v.poster),featuredPoster:safeImage(v.featuredPoster),...(typeof v.category==="string"&&v.category.length<=160?{category:v.category}:{}),...(typeof v.universe==="string"&&v.universe.length<=100?{universe:v.universe}:{}),characters:Array.isArray(v.characters)?v.characters.filter(c=>typeof c?.name==="string"&&typeof c.bio==="string").slice(0,24).map(c=>({name:c.name.slice(0,120),bio:c.bio.slice(0,1500),photo:safeImage(c.photo)})):[]};
      }
      P.seriesProfiles=profiles;
      for(const [key,id] of Object.entries(data.teasers||{})){if(catalogueKey(key)&&(key==="ps"||key==="i-dont-want-to-live-yet"||Object.hasOwn(profiles,key))&&typeof id==="string"&&(/^[A-Za-z0-9_-]{11}$/.test(id)||(key!=="ps"&&id==="")))P.teasers[key]=id;}
      for(const [key,value] of Object.entries(data.episodes||{})){
        const n=Number(key),ep=P.episodes[n-1];if(!Number.isInteger(n)||!ep||!value)continue;
        if(typeof value.name==="string")ep.name=value.name;
        if(typeof value.plot==="string")ep.plot=value.plot;
        if(typeof value.release==="string"){ep.release=value.release;ep.releaseAuto=false;}
        if(Array.isArray(value.tracks))P.soundtrack[n]=value.tracks;
      }
    }catch(_){}finally{clearTimeout(timer);}
  }
  P.loadCMS = loadCMS;
  async function loadPaid(){
    // A slow mobile connection must not turn a released episode into "SOON".
    // AbortController also works on browsers lacking AbortSignal.timeout.
    for(let attempt=0;attempt<2;attempt++){
      const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),10000);
      try{
        const r=await fetch("https://pluffy-studio.tonysigan.workers.dev/api/paid-availability",{cache:"no-store",credentials:"omit",signal:controller.signal});
        if(r.ok){const data=await r.json();if(data.catalog?.ps&&data.episodes&&typeof data.episodes==="object")return data;}
      }catch(_){}finally{clearTimeout(timer);}
    }
    return null;
  }
  let done = null;
  P.whenReady = (fn) => {
    if (!done) {
      done = Promise.all([loadCMS(),loadPaid()]).then(async ([_,paid]) => {
        // Modern availability replies include public storage status. Avoid redundant HEADs.
        let fresh=null;
        if(paid&&!paid.publicEpisodes){
          let timer;try{fresh=await Promise.race([check().catch(()=>null),new Promise(ok=>{timer=setTimeout(()=>ok(null),6000)})]);}finally{clearTimeout(timer);}
        }
        P.checked = !!paid;
        const list = fresh || lastKnown() || [];
        P.catalog=paid?.catalog||{};P.seriesEpisodes=paid?.seriesEpisodes||{};P.paymentMode=paid?.paymentMode||"test";P.checkoutReady=!!paid?.checkoutReady;P.accessReady=!!paid?.catalog?.ps;
        P.episodes.forEach((e,i)=>{
          const n=i+1,privateItem=paid?.episodes?.[n],publicUploaded=paid?.publicEpisodes?!!paid.publicEpisodes[n]:i<3&&!!list[i];
          e.paid=P.isPremium("ps",n);e.paidReleased=e.paid&&!!privateItem?.released;
          e.playbackURL=P.accessReady&&!e.paid&&!P.requiresLogin("ps",n)?((publicUploaded||privateItem?.released)?publicFileUrl(i):""):"";
          e.uploaded=P.accessReady&&(e.paid?!!privateItem?.uploaded:publicUploaded||!!privateItem?.uploaded);
        });
        if(P.accessReady){
          const now=Date.now();
          P.displayAvailability=P.episodes.map(e=>({out:!!e.uploaded&&P.releaseAt(e)<=now,early:!!e.uploaded&&P.releaseAt(e)>now,paid:!!e.paid}));
          try{localStorage.setItem(DISPLAY_KEY,JSON.stringify({t:now,status:P.displayAvailability}));}catch(_){}
        }else{
          P.displayAvailability=readDisplay();
        }
        return list;
      });
    }
    done.then(() => fn());
  };
})();


