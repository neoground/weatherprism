import hashlib
from pathlib import Path
import tempfile
import unittest

from scripts.draft import reconcile


class Draft(unittest.TestCase):
    def setUp(self):
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.root = Path(tmp.name)
        sums = []
        for name in ("weatherprism-1.0.0.zip", "weewx-weatherprism_1.0.0-1_all.deb",
                     "weewx-weatherprism-1.0.0-1.noarch.rpm"):
            (self.root/name).write_bytes(name.encode())
            sums.append(hashlib.sha256(name.encode()).hexdigest()+"  "+name)
        (self.root/"SHA256SUMS").write_text("\n".join(sums)+"\n")
        self.releases = []
        self.calls = []

    def api(self, path, body=None, upload=False):
        self.calls.append(path)
        if path.startswith("git/ref/"):
            return {"ref":"refs/tags/v1.0.0"}
        if path.startswith("releases?"):
            return self.releases
        if path == "releases":
            self.assertTrue(body["draft"])
            self.releases.append(dict(body, id=1, assets=[]))
        if upload:
            self.releases[0]["assets"].append(dict(name=path.split("=")[1], state="uploaded",
                digest="sha256:"+hashlib.sha256(body).hexdigest()))
        return self.releases[0]

    def draft(self, event="push", ref="refs/tags/v1.0.0"):
        reconcile(self.root, event, ref, "v1.0.0", self.api)

    def test_gate(self):
        for event in ("pull_request", "workflow_dispatch"):
            with self.assertRaises(ValueError):
                self.draft(event)
        with self.assertRaises(ValueError):
            self.draft(ref="refs/tags/v2.0.0")
        rogue = self.root/"extra.tar.gz"
        rogue.touch()
        with self.assertRaises(ValueError):
            self.draft()
        rogue.unlink()
        (self.root/"weatherprism-1.0.0.zip").write_bytes(b"corrupt")
        with self.assertRaises(ValueError):
            self.draft()
        self.assertFalse(self.calls)

    def test_repair(self):
        self.draft()
        release, = self.releases
        self.assertEqual(len(release["assets"]), 4)
        release["body"] = "Review in progress"
        release["assets"].pop()
        self.draft()
        self.draft()
        self.assertEqual(len(self.releases), 1)
        self.assertEqual(len(release["assets"]), 4)
        self.assertEqual(release["body"], "Review in progress")
        release["assets"][0]["digest"] = "conflict"
        with self.assertRaises(ValueError):
            self.draft()
        release.update(draft=False, assets=[])
        with self.assertRaises(ValueError):
            self.draft()
        self.assertFalse(release["assets"])
