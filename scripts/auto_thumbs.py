"""Episode thumbnails from private/public R2, via authenticated Pluffy Studio.

Sample six distributed frames and publish the selected 360x640 JPEG to private R2.
The public thumbnail endpoint only exposes images for released episodes.
"""
import io, os, re, sys, tempfile, urllib.request

import av
import numpy as np
from PIL import Image
try:
    import cv2
    FACES = cv2.CascadeClassifier(cv2.data.haarcascades + "haarcascade_frontalface_default.xml")
except Exception:          # face detection is a bonus; without OpenCV the picker still works
    cv2 = FACES = None

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, "assets", "thumbs")
UA = {"User-Agent": "Mozilla/5.0 (pluffy-auto-thumbs)"}


def fingerprint(img):
    g = np.asarray(img.convert("L").resize((9, 16)), dtype=np.int16)
    return (g[:, 1:] > g[:, :-1]).flatten()             # 128-bit difference hash


def similar(fp, others):
    return any((fp != o).sum() < 22 for o in others)


def score(img):
    a = np.asarray(img.convert("RGB").resize((180, 320)), dtype=np.float32)
    gray = a.mean(axis=2)
    bright = gray.mean()
    if bright < 40 or bright > 215 or gray.std() < 25:
        return -1                                   # too dark, too bright or flat (fades, title cards)
    sharp = (np.abs(np.diff(gray, axis=0)).mean() + np.abs(np.diff(gray, axis=1)).mean())
    rg, yb = a[..., 0] - a[..., 1], 0.5 * (a[..., 0] + a[..., 1]) - a[..., 2]
    colour = np.sqrt(rg.std() ** 2 + yb.std() ** 2) + 0.3 * np.sqrt(rg.mean() ** 2 + yb.mean() ** 2)
    centre = gray[60:220, 30:150].std()             # something happening in the middle (faces, action)
    base = sharp * (1 + colour / 60) * (0.6 + centre / 80)
    if FACES is not None:
        g = cv2.cvtColor(np.asarray(img.convert("RGB").resize((360, 640))), cv2.COLOR_RGB2GRAY)
        faces = FACES.detectMultiScale(g, scaleFactor=1.1, minNeighbors=6, minSize=(40, 40))
        if len(faces):
            big = max(w * h for (x, y, w, h) in faces) / (360 * 640)
            base *= 2.5 + min(big, 0.12) * 25 + 0.4 * min(len(faces), 3)   # clear faces win, two-shots a bit more
    return base


def best_frame(path, avoid=()):
    with av.open(path) as box:
        st=box.streams.video[0]
        dur=float(box.duration/av.time_base) if box.duration else float(st.duration*st.time_base)
        best,best_s=None,-float("inf")
        for fraction in (0.18,0.30,0.43,0.55,0.67,0.77):
            t=max(0,dur*fraction)
            box.seek(int(t/st.time_base),stream=st,any_frame=False,backward=True)
            for frame in box.decode(st):
                if frame.time is not None and frame.time>=t-0.05:
                    img=frame.to_image()
                    rating=score(img)
                    if rating>0 and similar(fingerprint(img),avoid):rating*=0.05
                    if rating>best_s:best,best_s=img,rating
                    break
        return best


# Studio session and CSRF use the existing encrypted Actions secrets.
# Range requests keep video sampling fast and avoid downloading whole episodes.
import http.cookiejar
import json
import urllib.parse
from collections import OrderedDict
from concurrent.futures import ThreadPoolExecutor

STUDIO = "https://pluffy-studio.tonysigan.workers.dev"

class Studio:
    def __init__(self):
        self.opener = urllib.request.build_opener(urllib.request.HTTPCookieProcessor(http.cookiejar.CookieJar()))
        self.request("/")
        cookies = self.opener.handlers
        jar = next(h.cookiejar for h in cookies if isinstance(h, urllib.request.HTTPCookieProcessor))
        csrf = next(c.value for c in jar if c.name == "__Host-pluffy_csrf")
        form = urllib.parse.urlencode({"csrf":csrf,"username":os.environ["ADMIN_USER"],"password":os.environ["ADMIN_PASSWORD"]}).encode()
        self.request("/login",form,{"Content-Type":"application/x-www-form-urlencoded","Origin":STUDIO})
        self.csrf = json.loads(self.request("/csrf"))["csrf"]

    def request(self, path, data=None, headers=None, timeout=45):
        req=urllib.request.Request(STUDIO+path,data=data,headers={**UA,**(headers or {})})
        with self.opener.open(req,timeout=timeout) as response:
            return response.read()

class RangeVideo(io.RawIOBase):
    """Seekable MP4 data with a small LRU block cache."""
    block=2*1024*1024
    def __init__(self,studio,job):
        super().__init__()
        self.studio=studio;self.size=int(job["size"]);self.pos=0
        self.path="/studio/thumbnail-source?"+urllib.parse.urlencode({k:job[k] for k in ("series","ep","source")})
        self.cache=OrderedDict()
    def readable(self):return True
    def seekable(self):return True
    def tell(self):return self.pos
    def seek(self,offset,whence=0):
        base=0 if whence==0 else self.pos if whence==1 else self.size if whence==2 else None
        if base is None or base+offset<0:raise OSError("Invalid video seek")
        self.pos=base+offset;return self.pos
    def read(self,n=-1):
        if self.pos>=self.size:return b""
        end=self.size if n is None or n<0 else min(self.size,self.pos+n)
        pieces=[]
        while self.pos<end:
            start=self.pos//self.block*self.block
            if start not in self.cache:
                stop=min(self.size,start+self.block)
                data=self.studio.request(self.path,headers={"Range":f"bytes={start}-{stop-1}"})
                if len(data)!=stop-start:raise OSError("Unexpected range response")
                self.cache[start]=data
                if len(self.cache)>8:self.cache.popitem(last=False)
            self.cache.move_to_end(start)
            data=self.cache[start];offset=self.pos-start;count=min(end-self.pos,len(data)-offset)
            pieces.append(data[offset:offset+count]);self.pos+=count
        return b"".join(pieces)
    def readinto(self,buf):
        result=self.read(len(buf));buf[:len(result)]=result;return len(result)

def generate(studio,job):
    label=f"{job['series']} EP{job['ep']:02d}"
    try:
        with RangeVideo(studio,job) as video:
            img=best_frame(video)
        if img is None:raise RuntimeError("No usable frame")
        w,h=img.size
        tw=min(w,max(1,int(h*9/16)))
        image=img.crop(((w-tw)//2,0,(w-tw)//2+tw,h)).resize((360,640),Image.Resampling.LANCZOS)
        out=io.BytesIO()
        image.save(out,"JPEG",quality=82,optimize=True)
        url="/studio/thumbnail?"+urllib.parse.urlencode({k:job[k] for k in ("series","ep","source")})
        studio.request(url,out.getvalue(),{"Content-Type":"image/jpeg","Origin":STUDIO,"X-CSRF-Token":studio.csrf})
        print(f"{label}: saved {len(out.getvalue())//1024} KB",flush=True)
        return True
    except Exception as exc:
        print(f"{label}: thumbnail pending ({type(exc).__name__})",flush=True)
        return False

def main():
    studio=Studio()
    jobs=json.loads(studio.request("/studio/thumbnail-jobs"))
    print(f"{len(jobs)} pending or changed episode(s)",flush=True)
    # Prioritize new/highest numbered episodes and bound simultaneous video decoding.
    with ThreadPoolExecutor(max_workers=3) as pool:
        results=list(pool.map(lambda job:generate(studio,job),jobs))
    return 0 if all(results) else 1

if __name__ == "__main__":
    sys.exit(main())
