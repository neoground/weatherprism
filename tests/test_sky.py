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

    def test_calendar_and_local_opportunities(self):
        def station(lat, lon, zone):
            return almanac([noon(7,30),noon(8,13),noon(12,21)],zone,lat,lon)
        north = station(52,0,'Europe/London')
        south = station(-34,151,'Australia/Sydney')
        def showers(report):
            return [{s['shower'] for s in day['observing'] if 'shower' in s}
                    for day in report['days']]
        self.assertEqual(showers(north),[set(),{'PER'},{'URS'}])
        self.assertEqual(showers(south),[{'SDA'},set(),set()])
        for sky,season in ((north,'winter'),(south,'summer')):
            self.assertEqual(next(e for e in sky['events'] if e['kind']=='solstice')['season'],season)
            for day in sky['days']:
                for item in day['observing']:
                    if 'planet' in item:
                        self.assertGreaterEqual(item['alt'],20)
                        self.assertTrue(0 <= item['az'] < 360)
        self.assertFalse(station(80,0,'UTC')['days'][0]['observing'])

    def test_today_survives_after_event(self):
        stamp = noon(12,21)+11*3600
        events = almanac([stamp],'Europe/London',52,0)['events']
        self.assertEqual(events[0]['kind'],'solstice')
        self.assertLess(events[0]['time'],stamp)
        self.assertTrue(any(e['kind']=='solstice' and e['time']>stamp for e in events))

    def test_daylight_against_noaa_approximation(self):
        # NOAA solar equations, geometric sunrise with conventional 90.833° zenith.
        from math import radians, pi, sin, cos, acos, degrees
        from user.weatherprism.sky import annual_sky
        lengths = annual_sky(2026, 'Europe/Berlin', 50.3, 8.9)['lengths'][7:]
        self.assertEqual(len(lengths),365)
        lat = radians(50.3)
        for i in (0,79,171,265,354):
            g = 2*pi*i/365
            dec = (.006918-.399912*cos(g)+.070257*sin(g)-.006758*cos(2*g)+.000907*sin(2*g)
                   -.002697*cos(3*g)+.00148*sin(3*g))
            angle = acos((cos(radians(90.833))-sin(lat)*sin(dec))/(cos(lat)*cos(dec)))
            self.assertAlmostEqual(lengths[i],degrees(angle)*480,delta=480)
        self.assertEqual(len(annual_sky(2024,'UTC',0,0)['lengths']),373)
