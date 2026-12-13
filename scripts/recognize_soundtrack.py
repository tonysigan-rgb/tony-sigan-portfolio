"""Identify candidate music in one episode using AudD. No changes to public credits."""
import argparse
import json
import math
import os
from pathlib import Path
import re
import subprocess
import tempfile
import requests

ROOT = Path(__file__).resolve().parents[1]

def episode_url(n):
    text = (ROOT / "pluffy-data.js").read_text(encoding="utf-8")
    base = re.search(r'videoBase:\s*"([^"]+)"', text).group(1).rstrip("/") + "/"
    pattern = re.search(r'videoPattern:\s*"([^"]+)"', text).group(1)
    return base + pattern.replace("{nn}", f"{n:02d}")

def recognize(path, token):
    with path.open("rb") as f:
        response = requests.post("https://api.audd.io/", data={"api_token": token, "return": "apple_music,spotify"}, files={"file": ("sample.mp3", f, "audio/mpeg")}, timeout=60)
    if not response.ok:
        raise RuntimeError(f"Recognition HTTP error {response.status_code}")
    data = response.json()
    if data.get("status") != "success":
        raise RuntimeError(f"Recognition API error {data.get('error', {}).get('error_code', 'unknown')}")
    return data.get("result")

def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--episode", type=int, required=True)
    args = parser.parse_args()
    n = args.episode
    if not 1 <= n <= 40:
        parser.error("Episode must be 1–40")
    token = os.environ.get("AUDD_API_TOKEN")
    if not token:
        raise SystemExit("Set the AUDD_API_TOKEN repository secret first.")
    candidates = {}
    misses = 0
    with tempfile.TemporaryDirectory() as tmp:
        work = Path(tmp)
        video = work / "episode.mp4"
        with requests.get(episode_url(n), stream=True, timeout=(20,120)) as r:
            r.raise_for_status()
            with video.open("wb") as f:
                for chunk in r.iter_content(1024*1024):
                    f.write(chunk)
        duration = float(subprocess.check_output(["ffprobe","-v","error","-show_entries","format=duration","-of","default=noprint_wrappers=1:nokey=1",str(video)], text=True))
        if not math.isfinite(duration) or duration <= 0:
            raise RuntimeError("Invalid episode duration")
        # Cover the timeline using 12-second excerpts, at most 24 paid requests per run.
        count = min(24, max(1, math.ceil(duration/12)))
        starts = [round(i*max(0,duration-12)/max(1,count-1),2) for i in range(count)]
        clip = work / "sample.mp3"
        for start in starts:
            subprocess.run(["ffmpeg","-nostdin","-v","error","-y","-ss",str(start),"-i",str(video),"-t","12","-vn","-ac","1","-ar","22050","-b:a","64k",str(clip)], check=True)
            result = recognize(clip, token)
            if not result:
                misses += 1
                continue
            title, artist = str(result.get("title") or "").strip(), str(result.get("artist") or "").strip()
            if not title or not artist:
                misses += 1
                continue
            apple = result.get("apple_music") or {}
            spotify = result.get("spotify") or {}
            label = str(result.get("label") or (spotify.get("album") or {}).get("label") or apple.get("recordLabel") or "")
            key = (title.casefold(), artist.casefold())
            row = candidates.setdefault(key, {"title":title,"artist":artist,"label":label,"sample_starts_seconds":[],"song_link":result.get("song_link"),"epidemic_label_hint": "epidemic sound" in label.casefold()})
            row["sample_starts_seconds"].append(start)
            if label and not row["label"]:
                row["label"] = label
                row["epidemic_label_hint"] = "epidemic sound" in label.casefold()
    output = {"episode":n,"duration_seconds":duration,"samples":count,"unmatched_samples":misses,"candidates":list(candidates.values()),"note":"Candidate matches only; sample starts are not exact cue times. Verify each track against Epidemic Sound before publishing."}
    dest = ROOT / "soundtrack-review"
    dest.mkdir(exist_ok=True)
    (dest / f"ps-ep{n:02d}.json").write_text(json.dumps(output,ensure_ascii=False,indent=2)+"\n",encoding="utf-8")
    print(f"EP{n:02d}: {len(candidates)} candidates, {misses}/{count} samples unmatched. Review JSON artifact.")

if __name__ == "__main__":
    main()
