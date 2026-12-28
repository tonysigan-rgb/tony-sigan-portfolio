"""One-time read-only audio/subtitle QA. No media, cue text, or tokens in logs.
Uses the existing authorized private R2 credentials and CPU models.
Scores are diagnostic comparisons, not human-certified accuracy.
"""
import collections, difflib, json, os, re, statistics, subprocess, tempfile
import auto_subs as a

EP02=("i-dont-want-to-live-yet",2)

def words(text):
    return re.findall(r"[^\W_]+(?:['’][^\W_]+)?",text.lower().replace("’","'"), re.UNICODE)

def quiet_get(bucket,key,path):
    subprocess.run(["wrangler","r2","object","get",bucket+"/"+key,"--remote","--file",path],
                   check=True,timeout=900,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)

def compare(ref,cues):
    old=[(w,n) for n,c in enumerate(cues) for w in words(c["en"])]
    r=[w[0] for w in ref]; o=[w[0] for w in old]
    m=difflib.SequenceMatcher(None,r,o,autojunk=False)
    hits=collections.Counter(); offsets=[]; late=collections.Counter()
    for block in m.get_matching_blocks():
        for i in range(block.size):
            _,s,e,_=ref[block.a+i]; _,n=old[block.b+i]
            c=cues[n]; hits[n]+=1
            # Distance of matched spoken word from displayed cue interval.
            drift=max(c["s"]-e,s-c["e"],0)
            offsets.append(drift)
            if drift>.50:late[n]+=1
    review=[]
    for n,c in enumerate(cues):
        count=len(words(c["en"]))
        if (count>=3 and hits[n]/count<.60) or late[n]>=max(1,count*.25):
            review.append(round(c["s"],1))
    matched=sum(hits.values())
    return dict(reference_words=len(r),caption_words=len(o),matched_words=matched,
        reference_coverage_pct=round(100*matched/max(1,len(r)),1),
        existing_word_match_pct=round(100*matched/max(1,len(o)),1),
        out_of_cue_over_500ms=sum(x>.50 for x in offsets),
        matched_timing_words=len(offsets),median_outside_seconds=round(statistics.median(offsets),2) if offsets else None,
        english_review_cues=len(review),review_timestamps_seconds=review[:20])

def translation_check(cues,translator):
    out={}
    tok,model,torch=translator.tokenizer,translator.model,translator.torch
    for lang in a.LANGS[1:]:
        missing=sum(not str(c.get(lang) or "").strip() for c in cues)
        copied=sum(len(words(c["en"]))>=5 and words(c["en"])==words(c.get(lang,"")) for c in cues)
        translated=[(c["en"],c[lang]) for c in cues if c.get(lang) and len(words(c["en"]))>=5]
        weak=0
        tok.src_lang=lang
        for offset in range(0,len(translated),12):
            batch=translated[offset:offset+12]
            x=tok([v for _,v in batch],return_tensors="pt",padding=True,truncation=True,max_length=512)
            with torch.inference_mode():
                ids=model.generate(**x,forced_bos_token_id=tok.get_lang_id("en"),max_new_tokens=128,num_beams=2)
            for (en,_),back in zip(batch,tok.batch_decode(ids,skip_special_tokens=True)):
                a_words=collections.Counter(words(en));b_words=collections.Counter(words(back))
                n=sum((a_words&b_words).values())
                f=2*n/max(1,sum(a_words.values())+sum(b_words.values()))
                weak+=int(f<.30)
        out[lang]=dict(missing=missing,english_copy=copied,backtranslation_low_overlap=weak,reviewed=len(translated))
    return out

def audit(source,existing,model,translator):
    key,ep=source["series"],source["episode"]
    result=dict(series=key,episode=ep)
    if a.caption_key(source) not in existing:
        return {**result,"status":"missing_current_captions"}
    with tempfile.TemporaryDirectory() as tmp:
        mp4=os.path.join(tmp,"source.mp4");cap=os.path.join(tmp,"current.json")
        quiet_get(a.PRIVATE_BUCKET,a.caption_key(source),cap)
        if os.path.getsize(cap)>2_000_000:
            return {**result,"status":"invalid_size"}
        record=json.load(open(cap,encoding="utf-8"))
        if record.get("etag")!=source["etag"] or record.get("size")!=source["size"] or record.get("series")!=key or record.get("episode")!=ep:
            return {**result,"status":"wrong_source"}
        cues=record["cues"];a.validate_cues(cues)
        quiet_get(source["bucket"],source["key"],mp4)
        if os.path.getsize(mp4)!=source["size"]:
            return {**result,"status":"source_changed"}
        audio=a.load_audio(mp4);duration=len(audio)/16000
        names=("Theo, Raymond, Owen, Kristovian, Nathalie." if key=="ps" else "Antonio, Dustin, Timo, Stephanie." if key==EP02[0] else "Angga, Patih.")
        segments,info=model.transcribe(audio,language="en",task="transcribe",beam_size=5,vad_filter=True,
             vad_parameters={"min_silence_duration_ms":300},word_timestamps=True,
             condition_on_previous_text=False,initial_prompt=names)
        ref=[]
        for seg in segments:
            for w in seg.words or []:
                for token in words(w.word):
                    ref.append((token,w.start,w.end,w.probability))
        if not a.source_unchanged(source):
            return {**result,"status":"source_changed"}
        stats=compare(ref,cues)
        result.update(status="checked",duration_seconds=round(duration,1),cue_count=len(cues),
            reference_low_confidence_words=sum(w[3]<.6 for w in ref),
            cues_beyond_duration=sum(c["e"]>duration+.5 for c in cues),**stats)
        result["translations"]=translation_check(cues,translator)
        return result

def main():
    from faster_whisper import WhisperModel
    private=a.list_objects(a.PRIVATE_BUCKET,a.PS_PREFIX)+a.list_objects(a.PRIVATE_BUCKET,"series/")
    legacy=a.list_objects(a.LEGACY_BUCKET,a.PS_PREFIX)+a.list_objects(a.LEGACY_BUCKET,"series/")
    existing={o["key"] for o in a.list_objects(a.PRIVATE_BUCKET,a.CAPTION_PREFIX) if o.get("size",0)>0}
    sources=a.sources_from_inventory(private,legacy)
    sources.sort(key=lambda s:((s["series"],s["episode"])!=EP02,s["series"],s["episode"]))
    print("AUDIT_COUNT "+str(len(sources)),flush=True)
    model=WhisperModel("large-v3",device="cpu",compute_type="int8")
    translator=a.Translator()
    failed=0
    for source in sources:
        try:
            row=audit(source,existing,model,translator)
        except Exception as exc:
            failed+=1
            row={"series":source["series"],"episode":source["episode"],"status":"audit_error","error_type":type(exc).__name__}
        print("AUDIT_RESULT "+json.dumps(row,separators=(",",":"),default=lambda value: value.item()),flush=True)
    print("AUDIT_DONE "+str(len(sources))+" failed "+str(failed),flush=True)
    return 1 if failed else 0

if __name__=="__main__":
    raise SystemExit(main())
