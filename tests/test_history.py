import json
import sys
import unittest

sys.path.insert(0, "bin")
from user.weatherprism.history import history, WINDOW
from user.weatherprism.registry import definition


class RecentTests(unittest.TestCase):
    def make(self, rows, fields=("outTemp", "rain"), **config):
        return history(rows, fields=fields, generated=900, demo=True,
                       options=dict(public_name="Test", time_zone="UTC", **config),
                       convert=lambda r, key, target: r[key])

    def test_opt_in_station_fields(self):
        rows = [dict(dateTime=60, interval=1, outTemp=8, txBatteryStatus=0, signal2=None, private=7)]
        self.assertNotIn("txBatteryStatus", self.make(rows, ["outTemp"])["order"])
        report = self.make(rows, ["outTemp"], telemetry="true")
        self.assertEqual(report["order"], ["outTemp", "txBatteryStatus"])
        self.assertEqual(report["series"]["txBatteryStatus"], [0])
        self.assertEqual(report["sensors"]["txBatteryStatus"]["section"], "Station")

    def test_alignment(self):
        report = self.make([dict(dateTime=300, interval=5, rain=0, private=9),
                            dict(dateTime=900, interval=10, outTemp=-2.31, rain=float("nan"))])
        self.assertEqual(report["series"], dict(outTemp=[None, -2.31], rain=[0, None]))
        self.assertEqual(report["durations"], [300, 600])
        self.assertNotIn("private", json.dumps(report, allow_nan=False))

    def test_skip_conflicts_but_enforce_window(self):
        rows = [dict(dateTime=end, interval=1, outTemp=i)
                for i, end in enumerate((60, 60, 110, 120))]
        with self.assertLogs(level="WARNING"):
            report = self.make(rows)
        self.assertEqual(report["times"], [60, 120])
        self.assertEqual(report["series"]["outTemp"], [0, 3])
        with self.assertRaises(ValueError):
            self.make([rows[0], dict(dateTime=60+WINDOW, interval=1)])

    def test_custom_sensor(self):
        config = {"CO2": dict(label="Greenhouse", unit="ppm", digits="0")}
        row = dict(dateTime=60, interval=1, CO2=512, usUnits=1)
        with self.assertRaises(ValueError):
            self.make([row], ["CO2"])
        report = self.make([row], ["CO2"], Sensors=config)
        self.assertEqual(report["sensors"]["CO2"]["unit"], "ppm")
        with self.assertRaises(ValueError):
            self.make([row, dict(row,dateTime=120,usUnits=16)], ["CO2"], Sensors=config)

    def test_channels(self):
        self.assertEqual(definition("snowDepth", {})["target"], "mm")
        self.assertEqual(definition("lightning_strike_count", {})["target"], "count")
        self.assertEqual(definition("soilTemp12", {})["target"], "degree_C")
        self.assertEqual(definition("extraHumid7", {})["unit"], "%")
        self.assertEqual(definition("consBatteryVoltage", {})["section"], "Station")
        with self.assertRaises(ValueError):
            definition("bad/key", {"unit": "kg"})
        with self.assertRaises(ValueError):
            definition("pondTemp", {"unit": "°F", "kind": "temperature"})

    def test_analysis_config(self):
        labels = definition("soilTemp1",dict(label_de="Garten", secret="test", label_internal="skip"))
        self.assertEqual(labels["labels"], {"de":"Garten"})
        settings = self.make([], language="de", region="de-CH", preset="marine",
                             pressure="kPa", clock="12")["preferences"]
        self.assertEqual(settings["region"],"de-CH")
        self.assertEqual(settings["pressure"],"kPa")
        prefs = self.make([], rain_break_minutes="30", hemisphere="south",
                          climate_profile="temperate", secret="test")["preferences"]
        self.assertEqual(prefs["rain_break_minutes"], 30)
        self.assertEqual(prefs["hemisphere"], "south")
        self.assertNotIn("secret", prefs)
        for invalid in (dict(hemisphere="invalid"),dict(rain_break_minutes="0"),
                        dict(rain_break_minutes="1441"),dict(climate_profile="invalid")):
            with self.assertRaises(ValueError):
                self.make([], **invalid)
