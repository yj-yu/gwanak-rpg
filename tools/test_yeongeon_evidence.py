import os
import sys
import tempfile
import unittest
from unittest.mock import patch
from urllib.parse import urlsplit, parse_qs
from yeongeon_evidence import *

class YeongeonTests(unittest.TestCase):
    def test_bbox_and_auth(self):
        req=mapillary_request("FAKE_TEST_TOKEN",127.001,37.58)
        q=parse_qs(urlsplit(req.full_url).query)
        w,s,e,n=map(float,q["bbox"][0].split(","))
        self.assertLess((e-w)*(n-s),.01)
        self.assertTrue(w<127.001<e and s<37.58<n)
        self.assertNotIn("FAKE_TEST_TOKEN",req.full_url)
        self.assertEqual(req.headers["Authorization"],"OAuth FAKE_TEST_TOKEN")
        self.assertNotIn("radius",q)

    def test_token(self):
        with patch.dict(os.environ,{"MAPILLARY_TOKEN":"  test\n"}):
            self.assertEqual(token_from_env(),"test")
        with patch.dict(os.environ,{"MAPILLARY_TOKEN":"a b"}):
            with self.assertRaisesRegex(RuntimeError,"missing or invalid"): token_from_env()

    def test_geometry(self):
        p=lambda lon,lat:dict(lon=lon,lat=lat)
        a=p(127.001,37.58);b=p(127.0011,37.58);c=p(127.0011,37.5801)
        data={"elements":[{"type":"way","id":1,"tags":{"building":"yes","name":"Medical"},"geometry":[a,b,c,a]},
                          {"type":"way","id":2,"tags":{"highway":"footway"},"geometry":[a,b]}]}
        result=geometry(data)
        self.assertEqual(result["b"][0]["p"][0],[0,0])
        self.assertEqual(result["b"][0]["d"],"osm-way-1")
        self.assertEqual(len(result["r"]),1)
        self.assertTrue(sample_roads(result,[result["b"][0]["c"]]))
        with self.assertRaises(RuntimeError): geometry({"remark":"timeout","elements":[]})

    def test_geometry_only_without_named_buildings_or_token(self):
        a=dict(lon=127.001,lat=37.58)
        b=dict(lon=127.0011,lat=37.58)
        c=dict(lon=127.0011,lat=37.5801)
        raw={"elements":[{"type":"way","id":1,"tags":{"building":"yes"},"geometry":[a,b,c,a]},
                         {"type":"way","id":2,"tags":{"highway":"footway"},"geometry":[a,b]}]}
        with tempfile.TemporaryDirectory() as td:
            source=Path(td)/"osm.json"
            out=Path(td)/"geometry.json"
            source.write_text(json.dumps(raw))
            argv=["yeongeon_evidence.py","--osm",str(source),"--geometry",str(out),"--geometry-only"]
            with patch.object(sys,"argv",argv), patch("yeongeon_evidence.token_from_env",side_effect=AssertionError("token accessed")), patch("yeongeon_evidence.get_json",side_effect=AssertionError("unexpected request")):
                main()
            data=json.loads(out.read_text())
            self.assertEqual(data["region"],"yeongeon")
            self.assertEqual(data["license"],"ODbL")
            self.assertEqual(len(data["b"]),1)
            self.assertEqual(len(data["r"]),1)

    def test_sequence_cap(self):
        b={"p":[[-5,-5],[5,-5],[5,5],[-5,5]],"c":[0,0]}
        rows=[{"id":str(i+1),"sequence":{"id":"same"},"computed_geometry":{"coordinates":gps(0,10,ORIGIN)},
               "camera_type":"spherical","captured_at":i} for i in range(5)]
        result=select_candidates(rows,b,ORIGIN)
        self.assertEqual(len(result),3)
        self.assertEqual(result[0]["id"],"5")
if __name__=="__main__": unittest.main()
