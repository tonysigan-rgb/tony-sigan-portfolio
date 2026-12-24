"""Automatic, private eight-language captioning for all Pluffyminis uploads.
Existing R2 credentials are used only on the CI runner. Never log dialogue or
commit new transcripts to the public repository. Captions follow source ETags.
"""
import datetime, json, os, re, subprocess, sys, tempfile, urllib.error, urllib.parse, urllib.request

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DATA = os.path.join(ROOT, "subs", "data")
LANGS = ["en", "ms", "zh", "ko", "tl", "th", "vi", "ja"]
PRIVATE_BUCKET = "pluffy-minis-paid"
LEGACY_BUCKET = "pluffy-minis"
PS_PREFIX = "P.S. I Think, I Like You/"
CAPTION_PREFIX = "captions/v1/"
SERIES_RE = r"(?:i-dont-want-to-live-yet|s-[a-f0-9]{32})"
ETAG_RE = re.compile(r"^[a-f0-9]{32}(?:-\d+)?$")
MAX_HEAVY = int(os.environ.get("MAX_PER_RUN", "1"))
MAX_SEEDS = 20
JUNK = re.compile(r"^(thanks for watching|thank you for watching|please subscribe|subscribe|like and subscribe)[.!]*$", re.I)

def api_call(bucket, suffix="", params=None, data=None):
    token = os.environ.get("CLOUDFLARE_API_TOKEN")
    account = os.environ.get("CLOUDFLARE_ACCOUNT_ID")
    if not token or not account:
        raise RuntimeError("Existing Cloudflare Actions credentials are missing.")
    url = f"https://api.cloudflare.com/client/v4/accounts/{account}/r2/buckets/{bucket}/objects{suffix}"
    if params:
        url += "?" + urllib.parse.urlencode(params)
    headers = {"Authorization": "Bearer " + token, "User-Agent": "pluffy-auto-subtitles"}
    if data is not None:
        headers["Content-Type"] = "application/json"
    req = urllib.request.Request(url, data=data, headers=headers, method="PUT" if data is not None else "GET")
    try:
        with urllib.request.urlopen(req, timeout=45) as response:
            result = json.load(response)
    except urllib.error.HTTPError as exc:
        raise RuntimeError(f"R2 API HTTP {exc.code} for {bucket}; check existing token permissions.") from None
    if not result.get("success"):
        raise RuntimeError(f"R2 API operation failed for {bucket}.")
    return result

def list_objects(bucket, prefix):
    objects, cursor = [], None
    for _ in range(100):
        params = {"prefix": prefix, "per_page": 1000}
        if cursor:
            params["cursor"] = cursor
        page = api_call(bucket, params=params)
        objects.extend(page.get("result") or [])
        info = page.get("result_info") or {}
        if not info.get("is_truncated"):
            return objects
        following = info.get("cursor")
        if not following or following == cursor:
            raise RuntimeError("R2 inventory pagination did not advance.")
        cursor = following
    raise RuntimeError("R2 inventory too large; refusing to silently skip episodes.")

def parse_episode(item, bucket):
    key = item.get("key", "")
    match = re.fullmatch(re.escape(PS_PREFIX) + r"ps-ep(\d{2})\.mp4", key)
    if match and 1 <= int(match[1]) <= 40:
        series, number = "ps", int(match[1])
    else:
        match = re.fullmatch(r"series/(" + SERIES_RE + r")/ep(\d{2,3})\.mp4", key)
        if not match or not 1 <= int(match[2]) <= 999:
            return None
        series, number = match[1], int(match[2])
        if key != f"series/{series}/ep{number:02d}.mp4":
            return None
    etag = str(item.get("etag") or "").strip('"').lower()
    size = item.get("size")
    if not ETAG_RE.fullmatch(etag) or not isinstance(size, int) or size <= 0:
        return None
    return {"series": series, "episode": number, "bucket": bucket, "key": key, "etag": etag, "size": size}

def caption_base(source):
    return f"{CAPTION_PREFIX}{source['series']}/ep{source['episode']:02d}/"

def caption_key(source):
    return caption_base(source) + source["etag"] + ".json"

def seed_cues(source):
    if source["series"] != "ps":
        return None
    path = os.path.join(DATA, f"ps-ep{source['episode']:02d}.json")
    if not os.path.isfile(path):
        return None
    with open(path, encoding="utf-8") as file:
        record = json.load(file)
    cues = record.get("cues")
    if not isinstance(cues, list) or not cues or not all(isinstance(c.get("en"), str) and c["en"].strip() for c in cues):
        return None
    return [{k: c[k] for k in ["s", "e", *LANGS] if k in c} for c in cues]

def sources_from_inventory(private, legacy):
    selected = {}
    for bucket, objects in [(LEGACY_BUCKET, legacy), (PRIVATE_BUCKET, private)]:
        for item in objects:
            src = parse_episode(item, bucket)
            if src:
                selected[src["series"], src["episode"]] = src
    return list(selected.values())

def choose_pending(sources, existing, test_episode=None, test_series="ps"):
    existing = set(existing)
    jobs = []
    for src in sources:
        if test_episode and (src["episode"] != int(test_episode) or src["series"] != test_series):
            continue
        if not test_episode and caption_key(src) in existing:
            continue
        # Preserve curated P.S. translations on first migration only. Subsequent
        # replacements have new ETags and must be transcribed from the new video.
        previous = any(key.startswith(caption_base(src)) for key in existing)
        seed = seed_cues(src) if not previous else None
        needs_asr = seed is None
        needs_mt = needs_asr or any(not all(str(c.get(lang) or "").strip() for c in seed) for lang in LANGS)
        jobs.append({"source": src, "seed": seed is not None, "asr": needs_asr, "mt": needs_mt})
    # Handle non-PS uploads first, and seed existing completed translations cheaply.
    jobs.sort(key=lambda j: (j["source"]["series"] == "ps", j["source"]["series"], j["source"]["episode"]))
    heavy = seeds = 0
    todo = []
    for job in jobs:
        if job["asr"] or job["mt"]:
            if heavy >= MAX_HEAVY:
                continue
            heavy += 1
        else:
            if seeds >= MAX_SEEDS:
                continue
            seeds += 1
        todo.append(job)
    return todo

def plan():
    private = list_objects(PRIVATE_BUCKET, PS_PREFIX) + list_objects(PRIVATE_BUCKET, "series/")
    legacy = list_objects(LEGACY_BUCKET, PS_PREFIX) + list_objects(LEGACY_BUCKET, "series/")
    existing = [item["key"] for item in list_objects(PRIVATE_BUCKET, CAPTION_PREFIX) if item.get("size", 0)>0 and item.get("key")]
    test = os.environ.get("TEST_EPISODE") or None
    key = os.environ.get("TEST_SERIES") or "ps"
    if test and (not test.isdigit() or not 1 <= int(test) <= 999 or not (key=="ps" or re.fullmatch(SERIES_RE,key))):
        raise ValueError("Invalid test series or episode.")
    return choose_pending(sources_from_inventory(private, legacy), existing, test, key)

def download_episode(source, path):
    # Existing authenticated R2 CLI, never the public video URL.
    subprocess.run(["wrangler", "r2", "object", "get", source["bucket"]+"/"+source["key"],
                    "--remote", "--file", path], check=True, timeout=900)
    if not os.path.isfile(path) or os.path.getsize(path) != source["size"]:
        raise RuntimeError("Episode download is missing or source changed; retry.")

def source_unchanged(source):
    # Re-check canonical source before making generated data available.
    for item in list_objects(source["bucket"], source["key"]):
        if item.get("key") == source["key"]:
            return str(item.get("etag") or "").strip('"').lower()==source["etag"] and item.get("size")==source["size"]
    return False

def load_audio(path):
    """MP4 -> 16 kHz mono float32 samples for Whisper (uses PyAV, which faster-whisper installs)."""
    import av, numpy as np
    out = []
    with av.open(path) as box:
        res = av.audio.resampler.AudioResampler(format="s16", layout="mono", rate=16000)
        for frame in box.decode(audio=0):
            for f in res.resample(frame) or []:
                out.append(f.to_ndarray().reshape(-1))
        for f in res.resample(None) or []:
            out.append(f.to_ndarray().reshape(-1))
    return (np.concatenate(out).astype(np.float32) / 32768.0) if out else np.zeros(0, np.float32)


def cues_from(segments):
    """Turn Whisper segments into readable subtitle cues (sentences, <= ~2 short lines, timed to the words)."""
    words = []
    for s in segments:
        if JUNK.match(s.text.strip()):
            continue
        for w in s.words or []:
            words.append([w.start, min(w.end, w.start + 1.0), w.word, w.probability])
    cues, cur = [], []

    def flush():
        if not cur:
            return
        text = "".join(w[2] for w in cur).strip()
        low = [w[2].strip() for w in cur if w[3] < 0.6]
        # a first word stranded far before the rest (Whisper timing slip): start at the second word
        start = cur[0][0]
        if len(cur) > 1 and cur[1][0] - cur[0][1] > 2.0:
            start = cur[1][0] - 0.3
        c = {"s": round(start, 2), "e": round(cur[-1][1] + 0.25, 2), "en": text}
        if low:
            c["check"] = "unclear word(s): " + ", ".join(low)
        cues.append(c)
        cur.clear()

    for w in words:
        if cur:
            gap = w[0] - cur[-1][1]
            text = "".join(x[2] for x in cur).strip()
            sentence_end = re.search(r"[.?!…]$", text)
            pause_ok = re.search(r"[,;:]$", text)
            if len(text) + len(w[2]) > 84 and not sentence_end:
                # too long for two lines: break after the last comma if there is one
                cut = max((i for i, x in enumerate(cur[:-1]) if re.search(r"[,;:]$", x[2].strip())), default=None)
                if cut is not None:
                    rest = cur[cut + 1:]; del cur[cut + 1:]; flush(); cur.extend(rest)
                    text = "".join(x[2] for x in cur).strip()
            tiny = sentence_end and len(text) <= 5 and gap < 0.4   # "Ah!", "Oh." stay with the next line
            if (sentence_end and not tiny) or len(text) + len(w[2]) > 84 or gap > 2.5 or (gap > 0.8 and pause_ok):
                # a lone word cut off from the rest of its sentence by a long gap joins the next cue
                if len(cur) == 1 and not sentence_end and not pause_ok and gap > 2.0:
                    cur.append(w)
                    continue
                flush()
        cur.append(w)
    flush()
    for i, c in enumerate(cues):
        nxt = cues[i + 1]["s"] if i + 1 < len(cues) else c["e"] + 5
        c["e"] = round(min(max(c["e"], c["s"] + 1.0), nxt - 0.04), 2)
    return cues



def validate_cues(cues):
    prev = 0.0
    for c in cues:
        if not isinstance(c.get("s"), (int,float)) or not isinstance(c.get("e"), (int,float)) or not (0 <= c["s"] < c["e"] <= 86400) or c["s"] < prev-0.001:
            raise ValueError("Invalid or overlapping caption timing.")
        prev = c["e"]
        if any(not isinstance(c.get(lang), str) or not c[lang].strip() or len(c[lang])>4000 for lang in LANGS):
            raise ValueError("Caption translation is missing or invalid.")

def transcribe(source, model):
    prompt = ("Theo, Raymond, Owen, Lizzie." if source["series"] == "ps" else
              "Antonio, Dustin, Timo, Stephanie." if source["series"] == "i-dont-want-to-live-yet" else "")
    with tempfile.TemporaryDirectory() as tmp:
        mp4 = os.path.join(tmp, "episode.mp4")
        download_episode(source, mp4)
        audio = load_audio(mp4)
        segments, info = model.transcribe(audio, task="translate", beam_size=5, vad_filter=True,
            vad_parameters={"min_silence_duration_ms":400}, word_timestamps=True,
            condition_on_previous_text=False, initial_prompt=prompt+" Spoken dialogue only, not music or background singing.")
        cues = cues_from(list(segments))
    # Normalize automatic word-timing overlaps, do not change curated timings.
    cleaned=[]
    for cue in cues:
        start=max(0.0,cue["s"],cleaned[-1]["e"] if cleaned else 0.0)
        end=cue["e"]
        if end <= start or not cue.get("en","").strip():
            continue
        cleaned.append({"s":round(start,2),"e":round(end,2),"en":cue["en"]})
    return cleaned, info.language

class Translator:
    def __init__(self):
        import torch
        from transformers import M2M100ForConditionalGeneration, M2M100Tokenizer
        torch.set_num_threads(max(1,min(4,os.cpu_count() or 1)))
        self.torch = torch
        self.tokenizer = M2M100Tokenizer.from_pretrained("facebook/m2m100_418M",src_lang="en")
        self.model = M2M100ForConditionalGeneration.from_pretrained("facebook/m2m100_418M").eval()
    def fill(self,cues):
        for lang in LANGS[1:]:
            missing=[c for c in cues if not str(c.get(lang) or "").strip()]
            for offset in range(0,len(missing),12):
                batch=missing[offset:offset+12]
                inputs=self.tokenizer([c["en"] for c in batch],return_tensors="pt",padding=True,truncation=True,max_length=512)
                with self.torch.inference_mode():
                    ids=self.model.generate(**inputs,forced_bos_token_id=self.tokenizer.get_lang_id(lang),max_new_tokens=128,num_beams=3)
                outputs=self.tokenizer.batch_decode(ids,skip_special_tokens=True)
                for c,value in zip(batch,outputs):
                    if not value.strip():
                        raise RuntimeError("Translation produced an empty caption; retry.")
                    c[lang]=value.strip()
            print(f"  {lang}: {len(missing)} translated",flush=True)

def write_record(source,cues,origin):
    validate_cues(cues)
    if not source_unchanged(source):
        print("Source was replaced during processing; will retry its new version.",flush=True)
        return False
    record={"version":1,"series":source["series"],"episode":source["episode"],"etag":source["etag"],"size":source["size"],
            "languages":LANGS,"status":"ready" if cues else "no-dialogue","source":origin,
            "updated":datetime.datetime.now(datetime.timezone.utc).isoformat(),"cues":cues}
    blob=json.dumps(record,ensure_ascii=False,separators=(",",":")).encode("utf-8")
    if len(blob)>2_000_000:raise RuntimeError("Caption record exceeds safe size limit.")
    api_call(PRIVATE_BUCKET,suffix="/"+urllib.parse.quote(caption_key(source),safe=""),data=blob)
    return True

def main():
    test=bool(os.environ.get("TEST_EPISODE"))
    plan_path=os.path.join(os.environ.get("RUNNER_TEMP",tempfile.gettempdir()),"pluffy-subtitle-plan.json")
    if "--check" in sys.argv:
        jobs=plan()
        with open(plan_path,"w",encoding="utf-8") as f:json.dump(jobs,f)
        print("Pending caption jobs:",[(j["source"]["series"],j["source"]["episode"],"curated" if j["seed"] else "new") for j in jobs],flush=True)
        if test and not jobs:raise RuntimeError("Requested episode is not uploaded.")
        if os.environ.get("GITHUB_OUTPUT"):
            with open(os.environ["GITHUB_OUTPUT"],"a") as out:
                out.write("new="+("yes" if jobs else "no")+"\n")
                out.write("asr="+("yes" if any(j["asr"] for j in jobs) else "no")+"\n")
                out.write("mt="+("yes" if any(j["mt"] for j in jobs) else "no")+"\n")
        return 0
    with open(plan_path,encoding="utf-8") as f:jobs=json.load(f)
    whisper=translator=None
    failures=0
    for job in jobs:
        source=job["source"]
        try:
            print(f"{source['series']} EP{source['episode']:02d}: preparing 8 languages",flush=True)
            cues=seed_cues(source) if job["seed"] else None
            if cues is None:
                if whisper is None:
                    from faster_whisper import WhisperModel
                    whisper=WhisperModel(os.environ.get("WHISPER_MODEL","large-v3"),device="cpu",compute_type="int8")
                cues,language=transcribe(source,whisper)
                origin="Whisper automatic English + M2M100"
            else:origin="Existing curated subtitles"
            if cues and any(not all(str(c.get(l) or "").strip() for c in cues) for l in LANGS):
                if translator is None:translator=Translator()
                translator.fill(cues)
                if job["seed"]:origin+=" + M2M100 for missing translations"
            validate_cues(cues)
            if test:print(f"Test: {len(cues)} cues; all 8 languages validated (no data published).",flush=True)
            elif write_record(source,cues,origin):print(f"Saved {len(cues)} cues, all 8 languages to private R2.",flush=True)
        except Exception as exc:
            # Never print cue text or source URLs/tokens. Failure remains pending.
            failures+=1
            safe=str(exc) if str(exc).startswith(("R2 API HTTP ","Episode download","Translation produced","Caption record","Existing Cloudflare")) else "processing failed; see stage above"
            print(f"Subtitle job failed: {type(exc).__name__}: {safe[:200]}",flush=True)
    return 1 if failures else 0

if __name__=="__main__":
    sys.exit(main())
