import unittest
from mapillary_report import validate, summarize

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

if __name__ == "__main__":
    unittest.main()
