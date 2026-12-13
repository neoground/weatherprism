"""Disposable SQLite measurement of daily aggregation and publication, excluding fixture setup."""
from itertools import chain
from pathlib import Path
import sys
import tempfile
from time import perf_counter

import weewx
from weewx.manager import Manager
from weewx.schemas.wview_extended import schema

root = Path(__file__).resolve().parents[1]
sys.path[:0] = [str(root/"bin"), str(root)]
from fixtures.climate import older
from fixtures.station import samples, END, OPTIONS
from user.weatherprism.archive import aggregate
from user.weatherprism.report import convert
from user.weatherprism.chunks import publish_recent

fields = ["outTemp","rain","outHumidity","barometer","windSpeed","windGust"]
recent = list(samples())


def rows():
    for row in chain(older(recent[0]["dateTime"]), recent):
        yield dict(row, usUnits=weewx.METRICWX)


class Counted:
    def __init__(self,db):
        self.db = db
        self.count = 0

    def firstGoodStamp(self):
        return self.db.firstGoodStamp()

    def genBatchRecords(self,start,stop):
        for row in self.db.genBatchRecords(start,stop):
            self.count += 1
            yield row


with tempfile.TemporaryDirectory(dir=root/"dist") as tmp:
    path = Path(tmp)
    config = dict(driver="weedb.sqlite",SQLITE_ROOT=tmp,database_name="benchmark.sdb")
    with Manager.open_with_create(config,schema=schema) as db:
        db.addRecord(rows(),log_success=False)
        previous = None
        for label in ("initial","repeat","rebuild"):
            measured = Counted(db)
            start = perf_counter()
            options = dict(OPTIONS,archive_revision=2 if label=="rebuild" else 1)
            index = aggregate(path,measured,END,options,fields,fields,convert)
            publish_recent(path,dict(times=[],durations=[],series={},archive=index))
            elapsed = perf_counter()-start
            print(label,measured.count,"rows read,",round(elapsed,3),"seconds")
            assert len(index["years"]) == 6
            if previous:
                assert previous == index["years"]
            previous = index["years"]
        print(sum(p.stat().st_size for p in (path/"data/archive").glob("*.json")),"aggregate bytes")
