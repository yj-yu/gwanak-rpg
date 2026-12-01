"""Offline tests: no real token, network or game files required."""
import contextlib
import io
import json
import math
import os
from pathlib import Path
import sys
import tempfile
import unittest
from unittest.mock import patch
from urllib.error import HTTPError, URLError
from urllib.parse import urlsplit, parse_qs

import mapillary_evidence as m

ORIGIN = [126.951, 37.462]
X, Z = m.xy(127.0018, 37.5804, ORIGIN)
CAMPUS = {
    "campus": "yeongeon", "origin": ORIGIN,
    "b": [{"d": "4", "n": "Synthetic test library", "c": [X, Z],
           "p": [[X-5,Z-5],[X+5,Z-5],[X+5,Z+5],[X-5,Z+5]]}],
    "r": [{"t": "footway", "p": [[X-20,Z+15],[X+20,Z+15]]}]
}

class EvidenceTests(unittest.TestCase):
    def test_bbox_and_header(self):
        with patch.object(m, "urlopen", return_value=io.BytesIO(b'{"data":[{"id":"123"}]}')) as fetch:
            self.assertEqual(m.query("dummy", 127.0018, 37.5804, mode="bbox"), [{"id":"123"}])
        req = fetch.call_args.args[0]
        q = parse_qs(urlsplit(req.full_url).query)
        w,s,e,n = map(float,q["bbox"][0].split(","))
        self.assertLess(w,127.0018); self.assertGreater(e,127.0018)
        self.assertLess(s,37.5804); self.assertGreater(n,37.5804)
        self.assertLess((e-w)*(n-s),.01)
        self.assertEqual(req.get_header("Authorization"),"OAuth dummy")
        self.assertNotIn("dummy",req.full_url)
        self.assertNotIn("radius",q)
        self.assertIn("computed_geometry",q["fields"][0])

    def test_nearby_compatibility(self):
        with patch.object(m,"urlopen",return_value=io.BytesIO(b'{"data":[]}')) as fetch:
            self.assertEqual(m.query("dummy",127,37),[])
        q=parse_qs(urlsplit(fetch.call_args.args[0].full_url).query)
        self.assertEqual(q["radius"],["50"])
        self.assertNotIn("bbox",q)

    def test_errors_are_safe(self):
        for code,status in [(400,"api_http_error"),(401,"auth_or_permission_error"),
                            (403,"auth_or_permission_error"),(429,"rate_limited"),(500,"api_http_error")]:
            with patch.object(m,"urlopen",side_effect=HTTPError("https://example.invalid/dummy",code,"dummy",{},None)):
                with self.assertRaises(m.CollectionError) as cm:
                    m.query("dummy",127,37,"bbox")
                self.assertEqual(cm.exception.status,status)
                self.assertEqual(cm.exception.http_status,code)
                self.assertNotIn("dummy",str(cm.exception))
        with patch.object(m,"urlopen",side_effect=URLError("dummy")):
            with self.assertRaisesRegex(m.CollectionError,"network_error"):
                m.query("dummy",127,37)
        for body in [b'broken',b'{"data":null}',b'{"data":[{"id":"dummy"}]}']:
            with patch.object(m,"urlopen",return_value=io.BytesIO(body)):
                with self.assertRaisesRegex(m.CollectionError,"invalid_response"):
                    m.query("dummy",127,37)

    def run_inventory(self, token, response=None, error=None, dry=False, campus=CAMPUS):
        with tempfile.TemporaryDirectory() as tmp:
            inp,out=Path(tmp)/"campus.json",Path(tmp)/"out.json"
            inp.write_text(json.dumps(campus))
            argv=["mapillary_evidence.py","--campus",str(inp),"--all-buildings",
                  "--query-mode","bbox","--output",str(out)]
            if dry: argv.append("--dry-run")
            with patch.object(sys,"argv",argv), patch.dict(os.environ,{"MAPILLARY_TOKEN":token}), \
                    patch.object(m,"query",return_value=response,side_effect=error) as api, \
                    contextlib.redirect_stdout(io.StringIO()) as log:
                code=m.main()
            return code,json.loads(out.read_text()) if out.exists() else None,api.call_count,log.getvalue()

    def test_dry_run(self):
        code,d,calls,log=self.run_inventory("dummy",dry=True)
        self.assertIsNone(d)
        self.assertEqual(calls,0)
        self.assertGreater(json.loads(log)["queries"],0)

    def test_missing_invalid_empty_and_success(self):
        for token,status in [("   ","missing_token"),("du\nmmy","invalid_token_format")]:
            code,d,calls,log=self.run_inventory(token)
            self.assertEqual((code,d["status"],calls),(1,status,0))
            self.assertEqual(d["query_count"],0)
        code,d,calls,log=self.run_inventory("dummy",response=[])
        self.assertEqual((code,d["status"],d["unique_images"]),(0,"no_images",0))
        self.assertGreater(calls,0)
        self.assertEqual(d["query_count"],calls)
        row={"id":"123","geometry":{"coordinates":list(m.gps(X,Z+15,ORIGIN))},
             "camera_type":"spherical","sequence":{"id":"s1"}}
        code,d,calls,log=self.run_inventory("  dummy  ",response=[row,row])
        self.assertEqual((code,d["status"],d["unique_images"]),(0,"candidates_collected",1))
        self.assertEqual(len(d["buildings"][0]["candidates"]),1)
        self.assertEqual(d["query_count"],d["planned_queries"])
        self.assertNotIn("dummy",json.dumps(d)+log)

    def test_partial_failure_not_success(self):
        code,d,calls,log=self.run_inventory("dummy",error=m.CollectionError("api_http_error",500))
        self.assertEqual((code,d["status"],d["http_status"]),(1,"api_http_error",500))
        self.assertEqual(d["query_count"],0)
        self.assertEqual(d["unique_images"],0)

    def test_no_roads_not_coverage(self):
        code,d,calls,log=self.run_inventory("dummy",campus={**CAMPUS,"r":[]})
        self.assertEqual((code,d["status"],calls),(1,"no_samples",0))

if __name__ == "__main__":
    unittest.main()
