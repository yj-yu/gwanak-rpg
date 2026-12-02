import io
import json
import unittest
from unittest.mock import patch
from urllib.error import HTTPError, URLError
from mapillary_evidence import query, select_candidates, rank
from mapillary_report import validate, summarize, validate_inventory

class ReportTest(unittest.TestCase):
    def setUp(self):
        self.campus = {"campus": "yeongeon", "origin": [127, 37.58], "b": [{}], "r": [{}]}
        self.dry = {"queries": 1, "samples": [[127.001, 37.58]]}

    def test_valid_sample(self):
        self.assertEqual(validate(self.campus, self.dry, "yeongeon"), 1)

    def test_wrong_region(self):
        with self.assertRaises(ValueError):
            validate(self.campus, self.dry, "gwanak")

    def test_zero_samples(self):
        with self.assertRaises(ValueError):
            validate(self.campus, {"queries": 0, "samples": []}, "yeongeon")

    def test_wrong_coordinate_frame(self):
        with self.assertRaises(ValueError):
            validate(self.campus, {"queries": 1, "samples": [[126, 37]]}, "yeongeon")

    def test_empty_coverage(self):
        self.assertIn("no images returned", summarize({"provider":"Mapillary","query_count":1,"unique_images":0,"buildings":[]}, "yeongeon"))

    def test_metadata_not_photo_review(self):
        result = summarize({"provider":"Mapillary","query_count":2,"unique_images":1,"buildings":[{"building":"4","candidates":[{"id":"123"}]}]}, "yeongeon")
        self.assertIn("metadata collected", result)
        self.assertIn("not performed", result)
        self.assertIn("| 4 | 1 | Unreviewed |", result)

    def test_inconsistent_ids(self):
        with self.assertRaises(ValueError):
            summarize({"provider":"Mapillary","query_count":1,"unique_images":0,"buildings":[{"candidates":[{"id":"123"}]}]}, "yeongeon")

    def inventory_fixture(self):
        campus = {"campus":"yeongeon","origin":[127,37.58],
                  "b":[{"d":"4","n":"Library","c":[1,2]},
                       {"n":"Street","c":[3,4]}],"r":[{}]}
        dry = {"queries":1,"samples":[[127.001,37.58]],"buildings":["4",None],"campus_sha256":"a"*64}
        data = {"query_count":1,"samples":[[127.001,37.58]],"campus_sha256":"a"*64,"buildings":[
            {"building":"4","name":"Library","center":[1,2]},
            {"building":None,"name":"Street","center":[3,4]}]}
        return campus, dry, data

    def test_fresh_inventory_matches_map(self):
        self.assertEqual(validate_inventory(*self.inventory_fixture(), "yeongeon", "a"*64), 2)

    def test_historical_extra_building_rejected(self):
        campus, dry, data = self.inventory_fixture()
        data["buildings"].append({"building":None,"name":"Old","center":[5,6]})
        with self.assertRaises(ValueError):
            validate_inventory(campus, dry, data, "yeongeon", "a"*64)

    def test_changed_center_rejected(self):
        campus, dry, data = self.inventory_fixture()
        data["buildings"][0]["center"] = [2,2]
        with self.assertRaises(ValueError):
            validate_inventory(campus, dry, data, "yeongeon", "a"*64)

    def test_query_count_mismatch_rejected(self):
        campus, dry, data = self.inventory_fixture()
        data["query_count"] = 2
        with self.assertRaises(ValueError):
            validate_inventory(campus, dry, data, "yeongeon", "a"*64)

    def test_gwanak_selected_subset(self):
        campus, dry, data = self.inventory_fixture()
        campus["campus"] = "gwanak"
        dry["buildings"] = ["4"]
        data["buildings"] = data["buildings"][:1]
        self.assertEqual(validate_inventory(campus, dry, data, "gwanak", "a"*64), 1)

    def test_same_count_wrong_sample_rejected(self):
        campus, dry, data = self.inventory_fixture()
        data["samples"] = [[127.002,37.58]]
        with self.assertRaises(ValueError):
            validate_inventory(campus, dry, data, "yeongeon", "a"*64)

    def test_changed_map_hash_rejected(self):
        campus, dry, data = self.inventory_fixture()
        with self.assertRaises(ValueError):
            validate_inventory(campus, dry, data, "yeongeon", "b"*64)

    def test_missing_fresh_hash_rejected(self):
        campus, dry, data = self.inventory_fixture()
        del data["campus_sha256"]
        with self.assertRaises(ValueError):
            validate_inventory(campus, dry, data, "yeongeon", "a"*64)

class QueryTest(unittest.TestCase):
    def response(self, data):
        return patch("mapillary_evidence.urlopen", return_value=io.BytesIO(json.dumps(data).encode()))

    def test_valid_empty_response_is_not_api_failure(self):
        with self.response({"data": []}):
            self.assertEqual(query("test-token", 127, 37.58), [])

    def test_valid_ids(self):
        with self.response({"data": [{"id": "123"}, {"id": 456}]}):
            self.assertEqual(len(query("test-token", 127, 37.58)), 2)

    def test_invalid_response_shapes(self):
        for payload in [None, [], {}, {"data": {}}, {"data": [], "error": {}},
                        {"data": [None]}, {"data": [{}]}, {"data": [{"id": "bad"}]},
                        {"data": [{"id": 0}]}, {"data": [{"id": True}]}]:
            with self.subTest(payload=payload), self.response(payload):
                with self.assertRaises(RuntimeError):
                    query("test-token", 127, 37.58)

    def test_malformed_json_is_redacted(self):
        with patch("mapillary_evidence.urlopen", return_value=io.BytesIO(b"test-token")):
            with self.assertRaisesRegex(RuntimeError, "^Mapillary response is not valid JSON$"):
                query("test-token", 127, 37.58)

    def test_http_auth_and_network_errors_are_distinct_and_redacted(self):
        for exc, message in [(HTTPError("https://example.invalid/test-token", 401, "test-token", {}, None), "Mapillary HTTP 401"),
                             (URLError("test-token"), "Mapillary network error"),
                             (TimeoutError("test-token"), "Mapillary network error")]:
            with self.subTest(message=message), patch("mapillary_evidence.urlopen", side_effect=exc):
                with self.assertRaises(RuntimeError) as ctx:
                    query("test-token", 127, 37.58)
                self.assertEqual(str(ctx.exception), message)

class CandidateTest(unittest.TestCase):
    def candidate(self, ident, score, date=None, sequence=None):
        return dict(id=str(ident), score=score, captured_at=date, sequence=sequence)

    def test_recent_photo_preferred_only_in_comparable_geometry_band(self):
        old = self.candidate(1, 10.0, 1600000000000)
        recent = self.candidate(2, 14.9, 1700000000000)
        far = self.candidate(3, 15.0, 1800000000000)
        unknown = self.candidate(4, 10.1)
        self.assertEqual([v["id"] for v in select_candidates([far, old, unknown, recent])],
                         ["2", "1", "4", "3"])

    def test_string_and_object_sequence_share_cap(self):
        candidates = [self.candidate(i, 10, sequence="abc" if i % 2 else {"id":"abc"})
                      for i in range(1, 7)]
        candidates += [self.candidate(7, 10), self.candidate(8, 10, sequence="7")]
        self.assertEqual([v["id"] for v in select_candidates(candidates)], ["1","2","3","7","8"])

    def test_duplicate_image_and_global_cap(self):
        candidates = [self.candidate(i, 10) for i in range(1, 15)]
        selected = select_candidates(candidates + candidates)
        self.assertEqual(len(selected), 12)
        self.assertEqual(len({v["id"] for v in selected}), 12)
        self.assertEqual(selected, select_candidates(list(reversed(candidates))))

    def test_invalid_dates_and_sequences_normalized(self):
        b = {"c":[0,0], "p":[[-1,-1],[1,-1],[1,1],[-1,1]]}
        row = {"id":"123","geometry":{"coordinates":[127,37.58]},
               "sequence":{"id":"abc"}, "captured_at":"invalid"}
        result = rank(row, b, [127,37.58])
        self.assertEqual(result["sequence"], "abc")
        self.assertIsNone(result["captured_at"])

if __name__ == "__main__":
    unittest.main()
