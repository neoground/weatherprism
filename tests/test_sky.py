import sys
import unittest
from datetime import datetime, timezone

sys.path.insert(0,"bin")
from user.weatherprism.sky import almanac


def noon(month,day):
    return int(datetime(2026,month,day,12,tzinfo=timezone.utc).timestamp())


class Astronomy(unittest.TestCase):
    def test_station_day_length(self):
        report=almanac([noon(3,29),noon(10,25)],"Europe/Berlin",50.3,8.9)
        for day,hours in zip(report["days"],[23,25],strict=True):
            self.assertEqual(day["stop"]-day["start"],hours*3600)
            self.assertEqual(len(day["path"]),2*hours+1)
            self.assertLess(day["dawn"],day["rise"])
            self.assertLess(day["rise"],day["noon"])
            self.assertLess(day["noon"],day["set"])
            self.assertLess(day["set"],day["dusk"])

    def test_polar(self):
        sky=almanac([noon(6,21),noon(12,21)],"UTC",80,0)
        for day in sky["days"]:
            self.assertIsNone(day["rise"])
            self.assertIsNone(day["set"])
        self.assertGreater(min(sky["days"][0]["path"]),0)
        self.assertLess(max(sky["days"][1]["path"]),0)

    def test_equator_at_equinox(self):
        sky=almanac([noon(3,20)],"UTC",0,0)
        self.assertGreater(sky["positions"][0][0],87)
        day=sky["days"][0]
        self.assertAlmostEqual(day["set"]-day["rise"],43200,delta=600)

    def test_extended_against_weewx(self):
        from weewx.almanac import Almanac
        stamp = noon(10,11)
        native = Almanac(stamp,50.3,8.9,pressure=0,horizon=-34/60)
        sky = almanac([stamp-7*86400,stamp],"Europe/Berlin",50.3,8.9)
        day = sky["days"][-1]
        for field, event in (("moonrise", native.moon.rise), ("moonset", native.moon.set),
                             ("moonTransit",native.moon.transit)):
            self.assertAlmostEqual(day[field], event.raw, delta=2)
        self.assertLess(day["astronomicalDawn"],day["nauticalDawn"])
        self.assertLess(day["nauticalDawn"],day["dawn"])
        self.assertLess(day["dusk"],day["nauticalDusk"])
        self.assertLess(day["nauticalDusk"],day["astronomicalDusk"])
        events = sky["events"]
        self.assertEqual(events,sorted(events,key=lambda e:e["time"]))
        new = [e["time"] for e in events if e["kind"]=="new"]
        self.assertLess(new[0],stamp)
        self.assertAlmostEqual(new[1],native.next_new_moon.raw,delta=2)
        full = next(e["time"] for e in events if e["kind"]=="full")
        self.assertAlmostEqual(full,native.next_full_moon.raw,delta=2)

    def test_no_polar_crossings(self):
        day = almanac([noon(6,21)],"UTC",89,0)["days"][0]
        for key in ("moonrise","moonset","nauticalDawn","astronomicalDusk"):
            self.assertIsNone(day[key])
