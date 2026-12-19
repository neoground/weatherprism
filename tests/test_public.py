import json
from pathlib import Path
import sys
import unittest

sys.path.insert(0, "bin")
from user.weatherprism.history import history
from user.weatherprism.public import snapshot


class Public(unittest.TestCase):
    def render(self, rows=(), **kw):
        report = history(rows, options=dict(public_name="Orchard", time_zone="Europe/Berlin", **kw),
                         fields=["outTemp"], generated=1800000000, convert=lambda row,key,target: row[key])
        return snapshot(Path("frontend/index.html").read_text(), report), report

    def test_zero_and_privacy(self):
        html, _ = self.render([dict(dateTime=1791720000, interval=1, outTemp=0, inTemp=98765)],
                              title_en='A <B> & "C"', canonical_url="https://example.org/hill/",
                              description="legacy", description_en="English", description_de="Deutsch",
                              indexing="false", profile_enabled="true", profile_note="</article><img>",
                              profile_url="notes.html")
        for value in ("Stale at generation", "0.0 °C", "2026-10-11T14:00:00+02:00", "noindex",
                      "A &lt;B&gt; &amp; &quot;C&quot;", "&lt;img&gt;", "English", "notes.html"):
            self.assertIn(value, html)
        self.assertEqual(html.count("https://example.org/hill/"), 2)
        for key in ("98765", "legacy", "Deutsch"):
            self.assertNotIn(key, html)

    def test_empty(self):
        html, report = self.render(profile_url="private.jpg", profile_note="secret", title_en=" ")
        self.assertIn("No observations available", html)
        self.assertNotIn("canonical", html)
        self.assertNotIn("secret", json.dumps(report))
        self.assertNotIn("private.jpg", json.dumps(report))
        for kw in [dict(canonical_url="x"),dict(canonical_url="https://example.org/#foo"),
                   dict(preview_image="https://user@example.com/x"),
                   dict(profile_enabled="true",profile_photo="../private.jpg"),
                   dict(profile_enabled="true",profile_url="javascript:alert(1)")]:
            with self.assertRaises(ValueError):
                self.render(**kw)
