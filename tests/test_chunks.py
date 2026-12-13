import json
import sys
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch

sys.path.insert(0,"bin")
from user.weatherprism.chunks import publish_recent


class Chunks(unittest.TestCase):
    def setUp(self):
        tmp=tempfile.TemporaryDirectory(dir="dist")
        self.addCleanup(tmp.cleanup)
        self.root=Path(tmp.name)
        self.data=self.root/"data"
        self.report=dict(times=[86400,87000], durations=[600,600],series={"outTemp":[0,1]})
        self.old=publish_recent(self.root,self.report)

    def test_change_one_day_and_preserve_unrelated(self):
        note=self.data/"recent"/"operator.txt"
        note.write_text("test")
        self.report["series"]["outTemp"][0]=3
        from user.weatherprism.publication import atomic_write
        with patch("user.weatherprism.chunks.atomic_write", wraps=atomic_write) as writes:
            new=publish_recent(self.root,self.report)
            self.assertEqual(writes.call_count,1)
        self.assertNotEqual(new["revision"],self.old["revision"])
        self.assertEqual(new["chunks"][1],self.old["chunks"][1])
        self.assertFalse((note.parent/self.old["chunks"][0]["file"]).exists())
        self.assertTrue(note.exists())

    def test_empty_and_repeated(self):
        self.assertEqual(publish_recent(self.root,self.report),self.old)
        empty=publish_recent(self.root,dict(times=[],durations=[],series={}))
        self.assertFalse(empty["chunks"])
        self.assertFalse(list((self.data/"recent").iterdir()))

    def test_interrupted(self):
        self.report["series"]["outTemp"][0]=9
        with patch("user.weatherprism.chunks.publish",side_effect=OSError):
            with self.assertRaises(OSError):
                publish_recent(self.root,self.report)
        self.assertEqual(json.loads((self.data/"current.json").read_bytes()),self.old)
        for block in self.old["chunks"]:
            self.assertTrue((self.data/"recent"/block["file"]).exists())
