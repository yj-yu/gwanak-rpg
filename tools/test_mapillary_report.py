import io
import json
import unittest
from unittest.mock import patch
from urllib.error import HTTPError, URLError
from mapillary_evidence import query, select_candidates, rank, select_coverage_samples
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

    def test_duplicate_candidates_within_building_rejected(self):
        data = {"provider":"Mapillary","query_count":1,"unique_images":2,
                "buildings":[{"candidates":[{"id":"123"},{"id":"123"}]}]}
        with self.assertRaisesRegex(ValueError, "Duplicate candidate"):
            summarize(data, "yeongeon")

    def test_shared_candidate_across_buildings_allowed(self):
        data = {"provider":"Mapillary","query_count":1,"unique_images":1,
                "buildings":[{"candidates":[{"id":"123"}]},
                             {"candidates":[{"id":"123"}]}]}
        self.assertIn("Buildings with candidates: 2/2", summarize(data, "yeongeon"))

    def test_building_and_sequence_candidate_caps(self):
        for candidates, message in [
            ([{"id":str(i)} for i in range(1,14)], "Invalid building candidate count"),
            ([{"id":str(i),"sequence":"same"} for i in range(1,5)], "Candidate sequence cap exceeded"),
        ]:
            with self.subTest(message=message):
                data = {"provider":"Mapillary","query_count":1,"unique_images":13,
                        "buildings":[{"candidates":candidates}]}
                with self.assertRaisesRegex(ValueError, message):
                    summarize(data, "yeongeon")

    def test_invalid_candidate_ids_and_sequences(self):
        for candidate in [None, {"id":True}, {"id":"0"}, {"id":"１２３"},
                          {"id":"123","sequence":{}}, {"id":"123","sequence":" "}]:
            with self.subTest(candidate=candidate):
                data = {"provider":"Mapillary","query_count":1,"unique_images":1,
                        "buildings":[{"candidates":[candidate]}]}
                with self.assertRaises(ValueError):
                    summarize(data, "yeongeon")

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


    def test_invalid_computed_geometry_falls_back_to_original(self):
        b = {"c":[0,0], "p":[[-1,-1],[1,-1],[1,1],[-1,1]]}
        for bad in ["not an object", {"coordinates":[float("nan"),37.58]},
                    {"coordinates":[True,37.58]}, {"coordinates":[181,37.58]},
                    {"type":"LineString","coordinates":[127,37.58]}]:
            with self.subTest(bad=bad):
                row = {"id":"123", "computed_geometry":bad,
                       "geometry":{"type":"Point","coordinates":[127,37.58]}}
                self.assertEqual(rank(row,b,[127,37.58])["position"], [0,0])

    def test_no_valid_geometry_is_not_a_candidate(self):
        b = {"c":[0,0], "p":[[-1,-1],[1,-1],[1,1],[-1,1]]}
        for bad in [None, [], {"coordinates":"ab"}, {"coordinates":[127,91]},
                    {"coordinates":[127,float("inf")]}]:
            with self.subTest(bad=bad):
                self.assertIsNone(rank({"id":"123","geometry":bad},b,[127,37.58]))

    def test_optional_metadata_invalid_values_do_not_poison_score(self):
        b = {"c":[0,0], "p":[[-1,-1],[1,-1],[1,1],[-1,1]]}
        row = {"id":"123", "geometry":{"coordinates":[127,37.57999]},
               "computed_compass_angle":float("nan"), "compass_angle":0,
               "creator":"unknown", "camera_type":[]}
        result = rank(row,b,[127,37.58])
        self.assertIsNotNone(result)
        self.assertIsNone(result["creator"])
        self.assertIsNone(result["camera_type"])
        self.assertEqual(result["heading_error_deg"],0)
        row["compass_angle"] = float("inf")
        self.assertIsNone(rank(row,b,[127,37.58])["heading_error_deg"])

class RoadCoverageTest(unittest.TestCase):
    def test_budget_covers_previously_missed_center(self):
        points = [(0,0), (1,0), (100,0), (101,0)]
        centers = [(0,0), (100,0)]
        self.assertEqual(select_coverage_samples(points, centers, 2, radius=10),
                         [(0,0), (100,0)])

    def test_prioritize_multi_building_coverage(self):
        points = [(0,0), (30,0), (100,0)]
        centers = [(0,0), (30,0), (40,0), (100,0)]
        self.assertEqual(select_coverage_samples(points, centers, 2, radius=15),
                         [(30,0), (0,0)])

    def test_preserve_original_order_for_unused_budget_and_ties(self):
        points = [(0,0), (100,0), (101,0)]
        centers = [(100,0)]
        self.assertEqual(select_coverage_samples(points, centers, 2, radius=5),
                         [(100,0), (0,0)])
        self.assertEqual(select_coverage_samples(points, centers, 3), points)
        self.assertEqual(select_coverage_samples([], centers, 2), [])

if __name__ == "__main__":
    unittest.main()
