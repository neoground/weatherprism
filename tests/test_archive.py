import json
import sys
import tempfile
import unittest
from datetime import datetime
from pathlib import Path
from zoneinfo import ZoneInfo

sys.path.insert(0,"bin")
from user.weatherprism.archive import daily, aggregate
from user.weatherprism.chunks import publish_recent
from user.weatherprism.registry import definition


def passthrough(row, key, unit):
    return row[key]


def summarize(rows, zone="UTC"):
    fields = {k: definition(k, {}) for k in ("outTemp", "rain")}
    return list(daily(rows, ZoneInfo(zone), fields, passthrough))


class ClimateInputs(unittest.TestCase):
    def test_sectors_and_duration(self):
        rows = [dict(dateTime=i*60, interval=1, windSpeed=s, windDir=d, sunshineDur=t)
                for i,(s,d,t) in enumerate([(0,None,0),(1,359,60),(2,11.25,10),
                                            (3,None,61),(4,360,-1)],1)]
        fields = {k:definition(k,{}) for k in ("windSpeed","windDir","sunshineDur")}
        day, = daily(rows,ZoneInfo("UTC"),fields,passthrough)
        self.assertEqual(day["wind"],[120,60]+[0]*14+[60])
        self.assertEqual((day["sunSeconds"],day["sunValid"]),(70,180))
        self.assertEqual(set(day["values"]),{"windSpeed"})
        del fields["windDir"]
        self.assertNotIn("wind",next(daily(rows,ZoneInfo("UTC"),fields,passthrough)))


class Records:
    def __init__(self):
        self.rows = [dict(dateTime=i*86400, interval=1440, outTemp=i, rain=0., inTemp=90.)
                     for i in range(1,21)]
        self.scanned = []

    def firstGoodStamp(self):
        return self.rows[0]["dateTime"]

    def genBatchRecords(self, start, stop):
        self.scanned = [r for r in self.rows if start < r["dateTime"] <= stop]
        return self.scanned


class HistoryTests(unittest.TestCase):
    def test_irregular_intervals_missing_and_extrema(self):
        day = summarize([dict(dateTime=300, interval=5, outTemp=-2, rain=0),
                         dict(dateTime=900, interval=10, outTemp=10, rain=None),
                         dict(dateTime=1200, interval=5, outTemp=None, rain=0.4)])[0]
        temp = day["values"]["outTemp"]
        self.assertEqual(temp["weighted"]/temp["valid"],6)
        self.assertEqual((temp["lowAt"],temp["highAt"]),(300,900))
        self.assertEqual(day["values"]["rain"],dict(valid=600,count=2,sum=0.4))

    def test_leap_day_midnight(self):
        t = int(datetime(2024,3,1,tzinfo=ZoneInfo("UTC")).timestamp())
        a,b = summarize([dict(dateTime=t,interval=10,outTemp=1),
                         dict(dateTime=t+600,interval=10,outTemp=2)])
        self.assertEqual([a["date"],b["date"]],["2024-02-29","2024-03-01"])
        self.assertNotIn("rain",a["values"])

    def test_dst_day_lengths(self):
        for month,day,hours in [(3,29,23),(10,25,25)]:
            t = int(datetime(2026,month,day,12,tzinfo=ZoneInfo("Europe/Berlin")).timestamp())
            result = summarize([dict(dateTime=t,interval=60,outTemp=0)],"Europe/Berlin")
            self.assertEqual(result[0]["length"],hours*3600)

    def test_damaged_intervals_do_not_poison_later_totals(self):
        rows = [dict(dateTime=60, interval=1, rain=1),
                dict(dateTime=120, interval=5, rain=90),
                dict(dateTime=180, interval=0, rain=90),
                dict(dateTime=240, interval=None, rain=90),
                dict(dateTime=300, interval=1, rain=2)]
        with self.assertLogs(level="WARNING") as logs:
            day, = summarize(rows)
        self.assertEqual(day["values"]["rain"], dict(valid=120, count=2, sum=3))
        self.assertEqual(len(logs.output), 1)
        self.assertIn("skipped 3", logs.output[0])
        self.assertIn("dateTime=120", logs.output[0])

    def test_recent_cache_respects_corrections(self):
        with tempfile.TemporaryDirectory(dir="dist") as tmp:
            root, db = Path(tmp), Records()
            def run():
                meta = aggregate(root, db, 20*86400, dict(time_zone="UTC"), ["outTemp"],
                                 ["outTemp"], passthrough, recent=(13*86400, db.rows[-7:]))
                return json.loads((root/"data/archive"/meta["years"]["1970"]).read_bytes())
            original = run()
            self.assertEqual(original, run())
            db.rows[-3]["outTemp"] = -12
            self.assertEqual(run()[-3]["values"]["outTemp"]["low"], -12)

    def test_revision_and_revocation(self):
        with tempfile.TemporaryDirectory(dir="dist") as tmp:
            root = Path(tmp)
            db = Records()
            def run(version, allowed):
                meta = aggregate(root, db, 20*86400, dict(time_zone="UTC",archive_revision=version),
                                 allowed, ["outTemp","rain","inTemp"], passthrough)
                publish_recent(root,dict(times=[],durations=[],series={},archive=meta))
                return root/"data/archive"/meta["years"]["1970"]
            original=run(1,["outTemp","rain"])
            self.assertNotIn("inTemp",original.read_text())
            db.rows[0]["outTemp"]=-12
            self.assertEqual(original,run(1,["outTemp","rain"]))
            self.assertLessEqual(len(db.scanned),8)
            corrected=run(2,["outTemp","rain"])
            self.assertFalse(original.exists())
            self.assertEqual(json.loads(corrected.read_bytes())[0]["values"]["outTemp"]["low"],-12)
            redacted=run(2,["rain"])
            self.assertFalse(corrected.exists())
            self.assertNotIn("outTemp",redacted.read_text())


class BufferedBackendTests(unittest.TestCase):
    def test_week_boundary(self):
        from types import SimpleNamespace
        from user.weatherprism.archive import historical_records
        week = 7 * 86400
        calls = []

        def records(start, stop):
            calls.append((start, stop))
            return (t for t in (0, week, week+1, 2*week, 2*week+1) if start<t<=stop)

        manager = SimpleNamespace(connection=SimpleNamespace(dbtype="mysql"), genBatchRecords=records)
        self.assertEqual(list(historical_records(manager, 0, 2*week+1)), [week, week+1, 2*week, 2*week+1])
        self.assertEqual(calls, [(0,week), (week,2*week), (2*week,2*week+1)])

class DurationBands(unittest.TestCase):
    def test_thresholds(self):
        rows = [dict(dateTime=i*60, interval=1, outTemp=t, rainRate=r)
                for i, (t,r) in enumerate(zip([-1,7.2,8,30],[0,1,2.5,10]),1)]
        fields = {k: definition(k,{}) for k in ("outTemp","rainRate")}
        entry = next(daily(rows, ZoneInfo("UTC"), fields, passthrough))
        for key in ("thermalSeconds","rateSeconds"):
            self.assertEqual(entry[key], [60]*4)
