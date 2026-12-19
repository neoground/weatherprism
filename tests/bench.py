"""Run one disposable profile per process. Linux RSS includes fixture creation."""
from contextlib import chdir
import argparse
import weedb
import gzip
import json
from pathlib import Path
import resource
import sys
import tempfile
import time
from types import SimpleNamespace
from unittest.mock import patch

from weewx import METRICWX
from weewx.manager import Manager

sys.path.insert(0, "bin")
from user.weatherprism.report import WeatherPrism

parser = argparse.ArgumentParser()
parser.add_argument("minutes", type=int, choices=[1, 5, 10])
parser.add_argument("years", type=int, choices=[1, 10, 25])
parser.add_argument("channels", type=int, choices=[10, 50, 150])
parser.add_argument("--maria", action="store_true", help="isolated wp_lab container only")
parser.add_argument("--stream", action="store_true", help="16-day fixture and three consecutive appends")
parser.add_argument("--sky", action="store_true", help="include extended almanac")
args = parser.parse_args()
if args.maria and not (Path("/.dockerenv").exists() and Path("/tmp/wp-disposable").exists()):
    parser.error("Use a fresh disposable container with the wp-disposable marker")
step = args.minutes * 60
end = 1791720000
count = (16 if args.stream else args.years * 365) * 86400 // step
base = ["outTemp","rain","outHumidity","barometer","windSpeed","windGust",
        "windDir","radiation","rxCheckPercent","consBatteryVoltage"]
extra = {f"probe{i}": {"unit":"°C","kind":"temperature"} for i in range(args.channels-10)}
fields = base + list(extra)
options = dict(public_name="Lab", time_zone="Europe/Berlin", Sensors=extra,
               publish=fields, archive_fields=base[:7], almanac=args.sky, extended_almanac=args.sky)


def records():
    for i in range(count):
        age = (count-i)*step
        if 2*86400 < age <= 4*86400 or i % 997 == 0:
            continue
        temp = 10 + (i % 43)/10
        values = [temp, 0.2 if i%87 == 1 else 0, 68, 1010, 2, 4, i%360,
                  None if i%17 == 0 else 250, 97, 3.2]
        yield (end-age, METRICWX, args.minutes, *values,
               *([temp if i > count//2 else None]*len(extra)))


def files(root):
    return {p:p.stat().st_mtime_ns for p in (root/"data").rglob("*.json")}


with tempfile.TemporaryDirectory() as tmp:
    root = Path(tmp)
    config = (dict(driver="weedb.mysql", database_name="wp_lab", user="wp_lab", host="127.0.0.1")
              if args.maria else dict(driver="weedb.sqlite", SQLITE_ROOT=tmp, database_name="lab.sdb"))
    schema = [("dateTime","INTEGER PRIMARY KEY"), ("usUnits","INTEGER"), ("interval","INTEGER")]
    schema += [(key,"REAL") for key in fields]
    with Manager.open_with_create(config, schema=schema) as db:
        assert db.lastGoodStamp() is None
        sql = "INSERT INTO archive VALUES (" + ",".join("?" for _ in schema) + ")"
        with weedb.Transaction(db.connection) as cursor:
            for row in records():
                cursor.execute(sql, row)
        fixture_peak = resource.getrusage(resource.RUSAGE_SELF).ru_maxrss
        # Linux process high-water mark includes setup. Reset only this process before each run.
        report = SimpleNamespace(skin_dict=dict(WeatherPrism=options, data_binding="lab", HTML_ROOT=tmp),
                                 stn_info=SimpleNamespace(latitude_f=50, longitude_f=9),
                                 config_dict={"WEEWX_ROOT":tmp}, gen_ts=end-step,
                                 db_binder=SimpleNamespace(get_manager=lambda _:db))
        phases = ("first", "unchanged", "append") + (("append", "append") if args.stream else ("correction",))
        for phase in phases:
            if phase == "append":
                end = report.gen_ts + step
                db.addRecord(dict(dateTime=end, usUnits=METRICWX, interval=args.minutes, outTemp=12))
                report.gen_ts = end
            if phase == "correction":
                db.connection.execute("UPDATE archive SET outTemp=42 WHERE dateTime=?", (end-30*86400,))
                options["archive_revision"] = 2
            before = files(root)
            Path("/proc/self/clear_refs").write_text("5")
            wall, cpu = time.perf_counter(), time.process_time()
            with patch("user.weatherprism.report.time", SimpleNamespace(time=lambda:end+len(phase),monotonic=time.monotonic)):
                report.first_run = phase == "first"
                with chdir("dist/preview"):
                    WeatherPrism.run(report)
            elapsed = time.perf_counter()-wall
            cpu = time.process_time()-cpu
            peak = int(next(line.split()[1] for line in Path("/proc/self/status").read_text().splitlines()
                            if line.startswith("VmHWM:")))
            after = files(root)
            changed = [p for p in after if before.get(p)!=after[p]]
            manifest = json.loads((root/"data/current.json").read_bytes())
            assert manifest["chunks"][-1]["last"] == report.gen_ts and manifest["archive"]["years"]
            if phase == "correction":
                assert any(day["values"]["outTemp"]["high"] == 42
                           for name in manifest["archive"]["years"].values()
                           for day in json.loads((root/"data/archive"/name).read_bytes()))
            print(json.dumps(dict(**vars(args), phase=phase, wall=round(elapsed,3), cpu=round(cpu,3),
                  fixtureKiB=fixture_peak, peakKiB=peak,
                  total=sum(p.stat().st_size for p in after), writes=len(changed),
                  written=sum(p.stat().st_size for p in changed),
                  recentGzip=sum(len(gzip.compress(p.read_bytes(),6)) for p in after if p.parent.name!="archive"))), flush=True)
