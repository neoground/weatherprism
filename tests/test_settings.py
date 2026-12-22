import json
from pathlib import Path
import sys
import unittest

from configobj import ConfigObj
sys.path[:0] = ["bin", "."]
from fixtures.station import samples
from user.weatherprism.history import history
from user.weatherprism.settings import preferences


class StationSettings(unittest.TestCase):
    def setUp(self):
        self.base = dict(public_name="Test", time_zone="UTC")

    def parse(self, **kw):
        return preferences({**self.base, **kw}, ["outTemp", "rain"])

    def test_public_languages(self):
        opts = self.parse(language="de", location_de="München", footer_label_1_de="Impressum",
                          footer_url_1_de="impressum.html", footer_url_1_en="imprint.html")
        self.assertEqual(opts["footer_url_1_de"], "impressum.html")
        with self.assertRaises(ValueError):
            self.parse(footer_label_1="Info", footer_url_1="info.html", footer_url_1_fr="javascript:void(0)")

    def test_inventory(self):
        import sqlite3
        from user.weatherprism.inventory import inventory
        db = sqlite3.connect(":memory:")
        self.addCleanup(db.close)
        db.execute("CREATE TABLE archive(dateTime, outTemp, custom, rain)")
        db.executemany("INSERT INTO archive VALUES (?,?,?,?)", [
            (0, 7, 8, 1), (604799, None, 1, None), (604800, 0, 2, None)])
        self.assertEqual({k:n for k,n,_ in inventory(db)}, {"outTemp":1, "custom":2, "rain":0})
        self.assertEqual(db.total_changes, 3)

    def test_examples(self):
        examples = list(Path("examples").glob("*.conf"))
        self.assertEqual(len(examples), 6)
        for path in examples:
            with self.subTest(path=path):
                config = ConfigObj("skin/skin.conf", encoding="utf-8")
                config.merge(ConfigObj(str(path), encoding="utf-8"))
                options = config["WeatherPrism"]
                fields = options.as_list("publish")
                result = history([next(samples())], options=options, fields=fields,
                                 generated=0, convert=lambda row,key,target: row[key])
                self.assertEqual(result["order"], fields)
                self.assertNotIn("privateReading", json.dumps(result))
                self.assertEqual(result["preferences"]["media"], {})

    def test_public_projection(self):
        p = self.parse(Webcam=dict(enabled="no", source="hidden"),
                       Radar=dict(enabled="yes", animated="true", source="radar.gif",
                                  poster="still.png", alt_de="Regen", secret="hidden"))
        self.assertNotIn("hidden", json.dumps(p))
        self.assertEqual(p["media"]["Radar"]["alt_de"], "Regen")
        self.assertEqual(self.parse(instruments="rain")["instruments"], ["rain"])
        self.assertEqual(self.parse(instruments="none")["instruments"], [])

    def test_localized_station_defaults(self):
        for language, region in [
            ("fr", "fr-FR"), ("es", "es-ES"), ("es", "es-MX"),
            ("pt", "pt-PT"), ("pt", "pt-BR"), ("it", "it-IT"), ("pl", "pl-PL"),
        ]:
            with self.subTest(language=language, region=region):
                p = self.parse(language=language, region=region)
                self.assertEqual(p["language"], language)
                self.assertEqual(p["region"], region)

    def test_auto_and_aviation_presets(self):
        defaults = ConfigObj("skin/skin.conf", encoding="utf-8")["WeatherPrism"]
        self.assertEqual(defaults["language"], "auto")
        self.assertEqual(defaults["preset"], "auto")
        self.assertEqual(self.parse(language="auto", preset="auto")["preset"], "auto")
        self.assertEqual(self.parse(preset="aviation")["preset"], "aviation")

    def test_invalid(self):
        for path, opts in [
            ("time_zone", dict(time_zone="Invalid/Zone")),
            ("pages", dict(pages=["overview"])),
            ("footer_url_1", dict(footer_label_1="Link", footer_url_1="javascript:alert(1)")),
            ("footer_label_2", dict(footer_url_2="privacy.html")),
            ("publish_minutes", dict(publish_minutes=3)),
            ("theme", dict(theme="dakr")),
            ("instruments", dict(instruments=["inTemp"])),
            ("scene_minutes", dict(scene_minutes=4)),
            ("refresh_seconds", dict(refresh_seconds=0)),
            ("Radar.poster", dict(Radar=dict(enabled=True, animated=True, source="rain.gif"))),
            ("Webcam.enabled", dict(Webcam=dict(enabled="oops"))),
        ]:
            with self.subTest(path=path), self.assertRaisesRegex(ValueError, "WeatherPrism."+path):
                self.parse(**opts)
        for url in ["http://test.org", "//bad", "https://a:b@example.org", "../outside",
                    "javascript:alert(1)", "data:image/png,x", "%2e%2e/test", "https://"]:
            with self.subTest(url=url), self.assertRaisesRegex(ValueError, "Webcam.source"):
                self.parse(Webcam=dict(enabled=True, source=url))

class Tips(unittest.TestCase):
    def test_switch(self):
        config = dict(public_name="Test",time_zone="UTC")
        self.assertTrue(preferences(config,[])["scene_wildlife"])
        self.assertFalse(preferences(dict(config, scene_wildlife="false"),[])["scene_wildlife"])
        self.assertTrue(preferences(config,[])["weather_tips"])
        self.assertFalse(preferences(dict(config, weather_tips="false"),[])["weather_tips"])
