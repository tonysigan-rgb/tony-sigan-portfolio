"""Generate watermarked distribution copies; never overwrite or delete source MP4s."""
import argparse, hashlib, json, os, re, subprocess, tempfile, urllib.error, urllib.request
from pathlib import Path
from urllib.parse import quote

ROOT = Path(__file__).resolve().parents[1]
BUCKET = "pluffy-minis"
PREFIX = "P.S. I Think, I Like You/"
DEST = "watermarked-v1/" + PREFIX
MARK = "created by tonysiganlapok"
FONT = "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf"
PUBLIC = "https://pub-defd093bf93442e4b37f513a47e645b2.r2.dev/"
UA = {"User-Agent": "pluffy-watermark/1", "Cache-Control": "no-cache"}

def url(key):
    return PUBLIC + quote(key, safe="/")

def head(key):
    try:
        with urllib.request.urlopen(urllib.request.Request(url(key), headers=UA, method="HEAD"), timeout=30) as r:
            return r.headers
    except urllib.error.HTTPError as e:
        if e.code == 404:
            return None
        raise

def download(key, output):
    with urllib.request.urlopen(urllib.request.Request(url(key), headers=UA), timeout=120) as r, output.open("wb") as f:
        while chunk := r.read(1024*1024):
            f.write(chunk)

def put(key, path, mime):
    subprocess.run(["wrangler", "r2", "object", "put", BUCKET+"/"+key, "--remote", "--file", str(path), "--content-type", mime, "--cache-control", "public, max-age=300"], check=True)

def probe(path):
    return json.loads(subprocess.check_output(["ffprobe","-v","error","-show_streams","-show_format","-of","json",str(path)], text=True))

def sha(path):
    with path.open("rb") as f:
        return hashlib.file_digest(f,"sha256").hexdigest()

def encode(src, out):
    # Small white text with a dark outline, inset from the top and right, on every frame.
    filt = "drawtext=fontfile="+FONT+":text='"+MARK+"':fontcolor=white@0.82:fontsize=h/48:borderw=2:bordercolor=black@0.7:x=w-tw-w*0.04:y=h*0.045"
    subprocess.run(["ffmpeg","-nostdin","-hide_banner","-loglevel","error","-y","-i",str(src),"-map","0:v:0","-map","0:a?","-vf",filt,"-c:v","libx264","-preset","fast","-crf","18","-pix_fmt","yuv420p","-c:a","aac","-b:a","192k","-movflags","+faststart","-metadata","comment="+MARK,str(out)],check=True)
    original, result = probe(src), probe(out)
    sv = next(s for s in original["streams"] if s["codec_type"]=="video")
    dv = next(s for s in result["streams"] if s["codec_type"]=="video")
    if (sv["width"],sv["height"]) != (dv["width"],dv["height"]):
        raise RuntimeError("Output dimensions differ; inspect source rotation before publishing")
    if abs(float(original["format"]["duration"])-float(result["format"]["duration"])) > 1.0:
        raise RuntimeError("Output duration differs from source")
    if sum(s["codec_type"]=="audio" for s in original["streams"]) != sum(s["codec_type"]=="audio" for s in result["streams"]):
        raise RuntimeError("Audio track count differs")
    # Decode the entire output to check integrity before upload.
    subprocess.run(["ffmpeg","-nostdin","-v","error","-xerror","-i",str(out),"-f","null","-"],check=True)

def run(n):
    name=f"ps-ep{n:02d}.mp4"
    source, dest=PREFIX+name, DEST+name
    marker=dest+".watermark.json"
    info=head(source)
    if info is None:
        print(f"EP{n:02d}: no source upload")
        return False
    etag=info.get("ETag")
    if not etag:
        raise RuntimeError("Source lacks ETag; cannot safely track its revision")
    with tempfile.TemporaryDirectory() as tmp:
        p=Path(tmp)
        manifest=p/"marker.json"
        if head(marker) is not None:
            download(marker,manifest)
            previous=json.loads(manifest.read_text())
            existing=head(dest)
            if previous.get("source_etag")==etag and previous.get("watermark")==MARK and existing and previous.get("output_etag")==existing.get("ETag"):
                print(f"EP{n:02d}: existing verified watermarked copy")
                return True
        src,out,check=p/"source.mp4",p/"watermarked.mp4",p/"verify.mp4"
        download(source,src)
        after=head(source)
        if not after or after.get("ETag")!=etag:
            raise RuntimeError("Source changed during download; retry")
        encode(src,out)
        put(dest,out,"video/mp4")
        download(dest,check)
        if sha(check)!=sha(out):
            raise RuntimeError("Uploaded copy did not match local render")
        info_out=head(dest)
        if not info_out or not info_out.get("ETag"):
            raise RuntimeError("Missing output ETag")
        manifest.write_text(json.dumps({"watermark":MARK,"source_etag":etag,"output_etag":info_out.get("ETag"),"sha256":sha(out),"bytes":out.stat().st_size},indent=2)+"\n")
        put(marker,manifest,"application/json")
        print(f"EP{n:02d}: verified watermarked distribution copy")
        return True

def main():
    parser=argparse.ArgumentParser()
    parser.add_argument("--episode",type=int,default=0,help="0 = all available episodes")
    args=parser.parse_args()
    if not 0<=args.episode<=40:
        parser.error("Episode must be 0–40")
    failures=[]; ready=[]
    for n in [args.episode] if args.episode else range(1,41):
        try:
            if run(n):
                ready.append(n)
        except Exception as e:
            print(f"EP{n:02d}: FAILED: {type(e).__name__}: {e}")
            failures.append(n)
    print("Verified watermarked copies:",ready)
    print("Failed:",failures)
    if failures or not ready:
        raise SystemExit(1)

if __name__=="__main__":
    main()
