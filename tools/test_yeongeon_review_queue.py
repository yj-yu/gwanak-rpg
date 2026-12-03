import hashlib
import json
import unittest

from yeongeon_review_queue import build_queue


class ReviewQueueTests(unittest.TestCase):
    def setUp(self):
        b = [{"d": None, "n": "street", "c": [0, 0]},
             {"d": "D", "n": "hospital", "c": [1, 1]},
             {"d": "4", "n": "library", "c": [2, 2]}]
        self.campus = json.dumps({"campus": "yeongeon", "origin": [127, 37],
                                  "b": b, "r": [{"p": [[0, 0], [1, 1]]}]}).encode()
        sha = hashlib.sha256(self.campus).hexdigest()
        self.dry = {"campus_sha256": sha, "queries": 1,
                    "samples": [[127, 37]], "buildings": [None, "D", "4"]}
        self.data = {"provider": "Mapillary", "campus_sha256": sha,
                     "query_count": 1, "samples": [[127, 37]], "unique_images": 2,
                     "buildings": [
                         {"building": None, "name": "street", "center": [0, 0],
                          "candidates": [{"id": "123"}, {"id": "456"}]},
                         {"building": "D", "name": "hospital", "center": [1, 1],
                          "candidates": [{"id": "456"}]},
                         {"building": "4", "name": "library", "center": [2, 2],
                          "candidates": []}]}

    def queue(self):
        return build_queue(self.campus, self.dry, self.data)

    def test_deduplicate_and_prioritize(self):
        q = self.queue()
        self.assertEqual([t["image_id"] for t in q["review_tasks"]], ["456", "123"])
        self.assertEqual([t["map_index"] for t in q["review_tasks"][0]["targets"]], [1, 0])
        self.assertEqual(q["buildings_with_candidates"], 2)
        self.assertEqual(q["buildings_without_candidates"][0]["building"], "4")

    def test_no_claim_of_photo_observation(self):
        q = self.queue()
        self.assertEqual(q["photo_review"], "not_performed")
        self.assertTrue(all(t["status"] == "unreviewed" for t in q["review_tasks"]))
        self.assertEqual(q["review_tasks"][0]["source_url"], "https://www.mapillary.com/app/?pKey=456")

    def test_stale_map_rejected(self):
        self.data["campus_sha256"] = "old"
        with self.assertRaises(ValueError):
            self.queue()

    def test_invalid_candidate_rejected(self):
        self.data["buildings"][0]["candidates"][0]["id"] = "not-an-id"
        with self.assertRaises(ValueError):
            self.queue()

    def test_map_index_is_not_filtered_index(self):
        campus = json.loads(self.campus)
        campus["b"].insert(0, {"n": "no center"})
        self.campus = json.dumps(campus).encode()
        sha = hashlib.sha256(self.campus).hexdigest()
        self.dry["campus_sha256"] = self.data["campus_sha256"] = sha
        self.assertEqual(self.queue()["review_tasks"][0]["targets"][0]["map_index"], 2)

    def test_named_medical_target_without_number_is_prioritized(self):
        campus = json.loads(self.campus)
        campus["b"][0]["n"] = self.data["buildings"][0]["name"] = "치의학대학원"
        self.campus = json.dumps(campus).encode()
        sha = hashlib.sha256(self.campus).hexdigest()
        self.dry["campus_sha256"] = self.data["campus_sha256"] = sha
        self.assertEqual(self.queue()["review_tasks"][0]["image_id"], "123")

    def test_zero_coverage_is_not_reviewed(self):
        self.data["unique_images"] = 0
        for b in self.data["buildings"]:
            b["candidates"] = []
        q = self.queue()
        self.assertEqual(q["review_tasks"], [])
        self.assertEqual(len(q["buildings_without_candidates"]), 3)
        self.assertEqual(q["photo_review"], "not_performed")


if __name__ == "__main__":
    unittest.main()
