"""EP07 Korean pilot. Review copies only; no production uploads."""
import json, subprocess, sys, tempfile, urllib.request
from pathlib import Path
import numpy as np
import soundfile as sf
from supertonic import TTS

ROOT=Path(__file__).resolve().parents[1]
BASE="https://pub-defd093bf93442e4b37f513a47e645b2.r2.dev/P.S.%20I%20Think%2C%20I%20Like%20You/"
RATE=44100
MARK="created by tonysiganlapok"

def ff(*args):
    subprocess.run(["ffmpeg","-nostdin","-hide_banner","-loglevel","error","-y",*map(str,args)],check=True)

def read(path,channels=2):
    a,sr=sf.read(path,dtype="float32",always_2d=True)
    if sr!=RATE or a.shape[1]!=channels:
        raise RuntimeError(f"Unexpected sample rate or channels: {path}")
    return a

def fit(a,n):
    return np.pad(a[:n],((0,max(0,n-len(a))),(0,0)))

def main():
    cues=json.loads((ROOT/"subs/data/ps-ep07.json").read_text(encoding="utf-8"))["cues"]
    if not cues or any(not c.get(l) for c in cues for l in ("ko",)):
        raise RuntimeError("Translations incomplete")
    out=ROOT/"dub-preview";out.mkdir(exist_ok=True)
    report=["EP07 — experimental dub review","Supertonic 3 Korean preset voices M1 and M2; tentative speaker mapping from the dialogue, not voice cloning. Demucs suppresses original vocals only around subtitle cues. Music vocals and effects may be altered. Subtitle timings may not capture all dialogue; listen before publication. No lip-sync edits."]
    with tempfile.TemporaryDirectory() as td:
        p=Path(td);src=p/"episode.mp4";mix=p/"original.wav"
        with urllib.request.urlopen(urllib.request.Request(BASE+"ps-ep07.mp4",headers={"User-Agent":"pluffy-dubbing-preview"}),timeout=120) as r,src.open("wb") as f:
            while chunk:=r.read(1024*1024):f.write(chunk)
        ff("-i",src,"-vn","-ac",2,"-ar",RATE,"-c:a","pcm_f32le",mix)
        orig=read(mix);n=len(orig)
        if n<1 or cues[-1]["e"]>n/RATE:raise RuntimeError("Audio/cue duration mismatch")
        subprocess.run([sys.executable,"-m","demucs","-d","cpu","-n","htdemucs","--two-stems","vocals","--float32","-o",str(p/"stems"),str(mix)],check=True)
        backing=fit(read(p/"stems/htdemucs/original/no_vocals.wav"),n)
        for lang in ["ko"]:
            print("Generating",lang,flush=True)
            model=TTS();styles={name:model.get_voice_style(name) for name in ("M1","M2")}
            voice=np.zeros((n,2),dtype=np.float32);mask=np.zeros(n,dtype=np.float32)
            for i,c in enumerate(cues):
                start=round(c["s"]*RATE);end=round(c["e"]*RATE)
                # End no later than the next spoken line, with a small natural pause.
                next_start=round(cues[i+1]["s"]*RATE) if i+1<len(cues) else n
                max_end=min(n,next_start-round(.04*RATE),end+round(.35*RATE))
                if max_end<=start:raise RuntimeError("Invalid cue window")
                raw=p/f"{lang}-{i}.wav";norm=p/f"{lang}-{i}-norm.wav"
                speaker="M2" if i in (3,4) else "M1"  # tentative Theo/Owen mapping; review required
                wav,_=model.synthesize(c[lang],voice_style=styles[speaker],lang="ko",speed=1.05)
                model.save_audio(wav,str(raw))
                ff("-i",raw,"-af","silenceremove=start_periods=1:start_duration=0.02:start_threshold=-45dB,areverse,silenceremove=start_periods=1:start_duration=0.02:start_threshold=-45dB,areverse","-ac",1,"-ar",RATE,"-c:a","pcm_f32le",norm)
                a=read(norm,1)[:,0]
                if not len(a):raise RuntimeError("Empty synthesized speech")
                target=max_end-start
                ratio=max(1,len(a)/target*1.03)
                if ratio>1:
                    sped=p/f"{lang}-{i}-fit.wav"
                    filters=[]
                    remaining=ratio
                    while remaining>2:filters.append("atempo=2");remaining/=2
                    filters.append(f"atempo={remaining:.6f}")
                    ff("-i",norm,"-af",",".join(filters),"-ac",1,"-ar",RATE,"-c:a","pcm_f32le",sped)
                    a=read(sped,1)[:,0]
                if len(a)>target:
                    report.append(f"Review {lang} cue {i+1}: final audio trimmed by {(len(a)-target)/RATE:.3f}s")
                    a=a[:target]
                if ratio>1.5:report.append(f"Review {lang} cue {i+1}: accelerated {ratio:.2f}x")
                rms=float(np.sqrt(np.mean(a*a)+1e-9))
                a*=min(4,.09/max(rms,.001))
                peak=float(np.max(np.abs(a)))
                if peak>.65:a*=.65/peak
                fade=min(round(.012*RATE),len(a)//2)
                if fade:a[:fade]*=np.linspace(0,1,fade);a[-fade:]*=np.linspace(1,0,fade)
                voice[start:start+len(a),:]+=a[:,None]
                lo=max(0,start-round(.09*RATE));hi=min(n,max(end,start+len(a))+round(.1*RATE))
                m=np.ones(hi-lo,dtype=np.float32);f=min(round(.06*RATE),len(m)//2)
                if f:m[:f]=np.linspace(0,1,f);m[-f:]=np.linspace(1,0,f)
                mask[lo:hi]=np.maximum(mask[lo:hi],m)
                report.append(f"{lang} {i+1}: {c['s']:.2f}s · {c[lang]} · voice {len(a)/RATE:.2f}s")
            m=mask[:,None];dub=orig*(1-m)+backing*m*.82+voice
            dub=np.clip(dub,-.98,.98);audio=p/f"{lang}-mix.wav";sf.write(audio,dub,RATE,subtype="PCM_16")
            target=out/f"ps-ep07.{lang}.mp4"
            filt="drawtext=fontfile=/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf:text='"+MARK+"':fontcolor=white@0.82:fontsize=h/48:borderw=2:bordercolor=black@0.7:x=w-tw-w*0.04:y=h*0.045"
            ff("-i",src,"-i",audio,"-map","0:v:0","-map","1:a:0","-vf",filt,"-c:v","libx264","-crf",18,"-preset","fast","-pix_fmt","yuv420p","-c:a","aac","-b:a","192k","-movflags","+faststart",target)
            subprocess.run(["ffmpeg","-nostdin","-v","error","-xerror","-i",str(target),"-f","null","-"],check=True)
            print("Rendered",target.name,flush=True)
            del model
    (out/"REVIEW.txt").write_text("\n".join(report)+"\n",encoding="utf-8")
if __name__=="__main__":main()
