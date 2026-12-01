"""Offline regression checks for the map refresh deferral status."""
import json
from pathlib import Path
import sys
import tempfile
import unittest
from unittest.mock import patch

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "tools"))
import import_yeongeon as importer


class ProviderErrors(unittest.TestCase):
    def test_failed_refresh_preserves_last_map(self):
        timeout = TimeoutError("read timed out")
        gateway = importer.TemporaryProviderError("Provider HTTP 502")
        corrupt = json.JSONDecodeError("invalid JSON", "?", 0)
        cases = [
            ("all transient", [timeout, gateway], SystemExit, 75),
            ("corrupt JSON", [timeout, gateway, corrupt], SystemExit, None),
            ("empty data", [timeout, gateway, {"elements": []}], SystemExit, None),
            ("unexpected error", [timeout, gateway, KeyError("broken")], KeyError, None),
        ]
        for label, outcomes, error, expected_code in cases:
            with self.subTest(label=label), tempfile.TemporaryDirectory() as directory:
                path = Path(directory) / "campus-yeongeon.json"
                previous = b'{"previous":"verified"}'
                path.write_bytes(previous)
                with patch.object(importer, "request_json", side_effect=outcomes + [timeout] * 10):
                    with self.assertRaises(error) as caught:
                        importer.osm(path)
                if isinstance(caught.exception, SystemExit):
                    if expected_code is None:
                        self.assertNotEqual(caught.exception.code, 75)
                    else:
                        self.assertEqual(caught.exception.code, expected_code)
                self.assertEqual(path.read_bytes(), previous)
