import importlib.util
import pathlib
import unittest
from unittest.mock import patch

spec=importlib.util.spec_from_file_location("auto_subs",pathlib.Path(__file__).resolve().parents[1]/"scripts"/"auto_subs.py")
m=importlib.util.module_from_spec(spec);spec.loader.exec_module(m)

class AutomaticSubtitleTests(unittest.TestCase):
    def source(self,name,tag="a"*32,bucket=m.PRIVATE_BUCKET):
        return m.parse_episode({"key":name,"etag":tag,"size":12345},bucket)
    def test_inventory_supports_every_series_and_private_wins(self):
        name="series/i-dont-want-to-live-yet/ep01.mp4"
        private=[{"key":name,"etag":"a"*32,"size":12345},{"key":"series/s-"+"b"*32+"/ep100.mp4","etag":"c"*32,"size":100}]
        legacy=[{"key":name,"etag":"d"*32,"size":12345},{"key":m.PS_PREFIX+"ps-ep01.mp4","etag":"e"*32,"size":100}]
        sources=m.sources_from_inventory(private,legacy)
        self.assertEqual(len(sources),3)
        self.assertEqual(next(s for s in sources if s["series"]=="i-dont-want-to-live-yet")["etag"],"a"*32)
        self.assertIsNone(self.source("test/preview.mp4"))
        self.assertIsNone(self.source("series/malicious/ep01.mp4"))
    def test_replaced_uploads_regenerate_and_curated_seed_preserved_only_first_time(self):
        first=self.source(m.PS_PREFIX+"ps-ep01.mp4")
        new=self.source(m.PS_PREFIX+"ps-ep01.mp4","b"*32)
        curated=[{"s":0,"e":1,**{l:"test" for l in m.LANGS}}]
        with patch.object(m,"seed_cues",return_value=curated):
            job=m.choose_pending([first],[])[0]
            self.assertTrue(job["seed"]);self.assertFalse(job["asr"])
            self.assertEqual(m.choose_pending([first],[m.caption_key(first)]),[])
            replacement=m.choose_pending([new],[m.caption_key(first)])[0]
            self.assertTrue(replacement["asr"]);self.assertTrue(replacement["mt"]);self.assertFalse(replacement["seed"])
    def test_cue_validation_requires_all_eight_languages(self):
        c={"s":0,"e":1,**{l:"test" for l in m.LANGS}}
        m.validate_cues([c])
        m.validate_cues([])
        del c["ja"]
        with self.assertRaises(ValueError):m.validate_cues([c])
    def test_uses_private_caption_key_and_never_video_path(self):
        source=self.source("series/i-dont-want-to-live-yet/ep01.mp4")
        self.assertEqual(m.caption_key(source),"captions/v1/i-dont-want-to-live-yet/ep01/"+"a"*32+".json")
        self.assertNotEqual(m.caption_key(source),source["key"])

if __name__=="__main__":unittest.main()
