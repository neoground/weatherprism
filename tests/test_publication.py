import json
import sys
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch
from zipfile import ZipFile

sys.path.insert(0, "bin")
from user.weatherprism.publication import snapshot, publish


def sample(record, fields=("outTemp", "rain"), convert=lambda row, key, unit: row[key]):
    return snapshot(record, name="Test", zone="UTC", generated=2000,
                    fields=fields, convert=convert, demo=True)


class PublicationTests(unittest.TestCase):
    def setUp(self):
        self.row = dict(dateTime=1200, interval=7, outTemp=-0.023, rain=0, inTemp=20)

    def test_precision_and_zero(self):
        data = sample(self.row)
        self.assertEqual(data["intervalSeconds"], 420)
        self.assertEqual(data["values"], dict(outTemp=-0.023, rain=0))

    def test_privacy_before_conversion(self):
        seen = []
        def convert(row, key, unit):
            seen.append((key, unit))
            return row[key]
        data = sample(self.row, ["rain", "inTemp"], convert)
        self.assertEqual(seen, [("rain", "mm")])
        self.assertNotIn("inTemp", json.dumps(data))
        self.assertNotIn("outTemp", json.dumps(data))

    def test_missing_and_invalid(self):
        del self.row["rain"]
        for invalid in [None, float("nan"), float("inf"), True, "unknown"]:
            self.row["outTemp"] = invalid
            self.assertEqual(sample(self.row)["values"], {"outTemp": None})

    def test_empty(self):
        self.assertIsNone(sample(None)["observedAt"])
        self.assertEqual(sample(None)["values"], {})

    def test_bad_interval(self):
        self.row["interval"] = 0
        with self.assertRaises(ValueError):
            sample(self.row)

    def test_interrupted_write(self):
        with tempfile.TemporaryDirectory(dir="dist") as root:
            data = sample(self.row)
            publish(root, data)
            with patch("os.replace", side_effect=OSError):
                with self.assertRaises(OSError):
                    publish(root, sample(None))
            files = list((Path(root) / "data").iterdir())
            self.assertEqual(len(files), 1)
            self.assertEqual(json.loads(files[0].read_text(encoding="utf-8")), data)

    def test_bundle(self):
        from scripts.release import ZIP
        with ZipFile(ZIP) as archive:
            self.assertIsNone(archive.testzip())
            self.assertIn("weatherprism/install.py", archive.namelist())
            self.assertIn("weatherprism/bin/user/weatherprism/report.py", archive.namelist())
            from io import BytesIO
            from PIL import Image
            root = "weatherprism/skins/WeatherPrism/"
            manifest = json.loads(archive.read(root+"manifest.webmanifest"))
            self.assertEqual(manifest["scope"], "./")
            self.assertNotIn(b"__VERSION__", archive.read(root+"sw.js"))
            for icon in manifest["icons"]:
                with Image.open(BytesIO(archive.read(root+icon["src"]))) as image:
                    self.assertEqual(image.size, tuple(map(int, icon["sizes"].split("x"))))
                    image.verify()
            for path in archive.namelist():
                self.assertFalse(path.endswith((".json", ".pyc")))
                if path.endswith(".py"):
                    compile(archive.read(path), path, "exec")
