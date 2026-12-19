"""Station-calendar daily aggregates. Only the configured historical channels leave the station."""
import hashlib
import marshal
from functools import lru_cache
from itertools import chain, groupby
import json
import re
from datetime import datetime, timedelta
from pathlib import Path
from zoneinfo import ZoneInfo

from .history import usable_intervals
from .publication import atomic_write, number
from .registry import definition

NAME = re.compile(r"year-[0-9a-f]{64}\.json")
KINDS = {"temperature", "humidity", "pressure", "wind", "amount", "rate", "solar", "uv", "air", "height", "soil"}


def daily(records, zone, channels, convert):
    """Stream ordered rows. Aligned intervals only count as complete coverage."""
    yield from _days(records, zone, channels, convert)


@lru_cache(maxsize=8)
def _recent_days(root, version):
    # Per station and aggregate definition. Only small summaries survive a run.
    return {}


def _days(records, zone, channels, convert, cache=None, start=None):
    def station_day(row):
        return datetime.fromtimestamp(row["dateTime"]-1, zone).date()

    fresh = {}
    accepted = usable_intervals(records, "historical")
    for day, rows in groupby(accepted, station_day):
        midnight = datetime.combine(day, datetime.min.time(), zone)
        if cache is None or midnight.timestamp() < start:
            yield _summarize(rows, midnight, channels, convert)
            continue
        # The report passes only time, interval, unit system and configured
        # archive fields for the replay window. Fingerprint after overlap checks.
        rows = list(rows)
        # Version 2 encodes primitive values without reference sharing. Never
        # deserialize or persist this process-local fingerprint.
        try:
            digest = hashlib.sha256(marshal.dumps(rows, 2)).digest()
        except ValueError:
            yield _summarize(rows, midnight, channels, convert)
            continue
        entry = cache.get(digest)
        if entry is None:
            entry = _summarize(rows, midnight, channels, convert)
        fresh[digest] = entry
        yield entry
    if cache is not None:
        cache.clear()
        cache.update(fresh)


def _summarize(rows, start, channels, convert):
    midnight = int(start.timestamp())
    length = int((start + timedelta(days=1)).timestamp()) - midnight
    entry = {"date": start.date().isoformat(), "length": length, "values": {}}
    for row in rows:
        t, seconds = row["dateTime"], row["interval"] * 60
        # Direction and sunshine are opt-in aggregate inputs, never scalar means.
        if "windDir" in channels and "windSpeed" in channels:
            speed = number(row.get("windSpeed"))
            bearing = number(row.get("windDir"))
            if speed is not None and speed >= 0 and t-seconds >= midnight:
                wind = entry.setdefault("wind", [0] * 17)
                if speed == 0:
                    wind[16] += seconds
                elif bearing is not None and 0 <= bearing <= 360:
                    wind[int((bearing+11.25)//22.5) % 16] += seconds
        if "sunshineDur" in channels and number(row.get("sunshineDur")) is not None:
            duration = number(convert(row, "sunshineDur", "second"))
            if duration is not None and 0 <= duration <= seconds and t-seconds >= midnight:
                entry["sunSeconds"] = entry.get("sunSeconds", 0) + duration
                entry["sunValid"] = entry.get("sunValid", 0) + seconds
        for key, spec in channels.items():
            if key in ("windDir", "sunshineDur"):
                continue
            value = number(row.get(key))
            if value is None:
                continue
            if spec["target"]:
                value = number(convert(row, key, spec["target"]))
            if value is None:
                continue
            if value < 0 and (spec["kind"] in {"amount", "rate", "wind"}):
                continue
            # Duration bins describe archived readings, not inferred extremes.
            if key == "outTemp":
                band = 0 if value < 0 else 1 if value <= 7.2 else 2 if value < 30 else 3
                entry.setdefault("thermalSeconds", [0]*4)[band] += seconds
            elif key == "rainRate":
                band = 0 if value == 0 else 1 if value < 2.5 else 2 if value < 10 else 3
                entry.setdefault("rateSeconds", [0]*4)[band] += seconds
            v = entry["values"].setdefault(key, {"valid": 0, "count": 0})
            v["count"] += 1
            v["valid"] += seconds
            if t-seconds < midnight:
                v["crossing"] = True
            if spec["kind"] == "amount":
                v["sum"] = v.get("sum", 0) + value
                continue
            v["weighted"] = v.get("weighted", 0) + value*seconds
            if "low" not in v or value < v["low"]:
                v["low"], v["lowAt"] = value, t
            if "high" not in v or value > v["high"]:
                v["high"], v["highAt"] = value, t
    return entry


def write_years(root, days, zone, channels, version):
    directory = Path(root) / "data/archive"
    directory.mkdir(parents=True, exist_ok=True)
    entries = {}
    # daily() emits chronological station dates. Serialize one year at a time.
    for year, rows in groupby(days, key=lambda day: day["date"][:4]):
        payload = json.dumps(list(rows), sort_keys=True, allow_nan=False, separators=(",", ":")).encode()
        name = "year-" + hashlib.sha256(payload).hexdigest() + ".json"
        path = directory / name
        if not path.exists() or path.read_bytes() != payload:
            atomic_write(path, payload)
        entries[year] = name
    return {"years": entries, "zone": zone, "version": version,
            "sensors": {key: {k: v for k, v in spec.items() if k != "target"}
                        for key, spec in channels.items() if key not in ("windDir", "sunshineDur")}}


def historical_records(manager, since, stamp):
    """PyMySQL buffers results. Keep each query to at most one elapsed week."""
    if getattr(getattr(manager, "connection", None), "dbtype", None) != "mysql":
        yield from manager.genBatchRecords(since, stamp)
        return
    while since < stamp:
        stop = min(since + 7 * 86400, stamp)
        yield from manager.genBatchRecords(since, stop)
        since = stop


def aggregate(root, manager, stamp, options, allowed, requested, convert, *, recent=None):
    if stamp is None:
        return None
    fields = {}
    for key in requested:
        if key in allowed:
            spec = definition(key, options.get("Sensors", {}).get(key, {}))
            if (spec["kind"] in KINDS or key in ("windDir", "sunshineDur")) and spec["target"]:
                fields[key] = spec
    if "windSpeed" not in fields:
        fields.pop("windDir", None)
    if not set(fields).difference({"windDir", "sunshineDur"}):
        return None
    zone = ZoneInfo(options["time_zone"])
    first = manager.firstGoodStamp()
    if first is None:
        return None
    identity = [3, str(zone), first, fields, str(options.get("archive_revision", "1"))]
    version = hashlib.sha256(json.dumps(identity, sort_keys=True).encode()).hexdigest()
    directory = Path(root) / "data"
    prefix = []
    reusable = {}
    since = first-1
    try:
        old = json.loads((directory / "current.json").read_bytes())["archive"]
        if old["version"] == version:
            cutoff = min(datetime.fromtimestamp(stamp, zone).date() - timedelta(days=7),
                         datetime.fromtimestamp(old["through"], zone).date())
            for year, name in sorted(old["years"].items()):
                path = directory / "archive" / name
                if not NAME.fullmatch(name) or not path.is_file():
                    raise ValueError("Invalid year filename")
                if int(year) < cutoff.year:
                    reusable[year] = name
                    continue
                if int(year) > cutoff.year:
                    continue
                payload = path.read_bytes()
                if name != "year-" + hashlib.sha256(payload).hexdigest() + ".json":
                    raise ValueError("Year digest mismatch")
                prefix.extend(day for day in json.loads(payload) if day["date"] < cutoff.isoformat())
            if reusable:
                since = int(datetime(cutoff.year, 1, 1, tzinfo=zone).timestamp())
            if prefix:
                # Cover downtime as well as late edits in the recent window.
                resume = datetime.fromisoformat(prefix[-1]["date"]).replace(tzinfo=zone) + timedelta(days=1)
                since = int(resume.timestamp())
    except (OSError, KeyError, TypeError, ValueError, AttributeError):
        prefix = []
        reusable = {}
        since = first-1
    if recent is None:
        records = historical_records(manager, since, stamp)
    else:
        start, tail = recent
        older = historical_records(manager, since, start) if since < start else ()
        records = chain(older, tail)
    days = (daily(records, zone, fields, convert) if recent is None else
            _days(records, zone, fields, convert, _recent_days(Path(root).resolve(), version), start))
    index = write_years(root, chain(prefix, days), str(zone), fields, version)
    index["years"] = {**reusable, **index["years"]}
    index["through"] = stamp
    return index


@lru_cache(maxsize=48)
def _brief_rows(directory, name):
    """Retain four small values per day, keyed by immutable archive content."""
    if not NAME.fullmatch(name):
        return ()
    payload = (directory / name).read_bytes()
    if name != "year-" + hashlib.sha256(payload).hexdigest() + ".json":
        return ()
    result = []
    for row in json.loads(payload):
        def complete(key):
            value = row["values"].get(key, {})
            return value if value.get("valid") == row["length"] and not value.get("crossing") else {}
        temp = complete("outTemp")
        result.append((datetime.fromisoformat(row["date"]).date(), temp.get("low"),
                       temp.get("high"), complete("rain").get("sum")))
    return tuple(result)


def brief_history(root, archive, times):
    """Comparisons end before the selected station day, including during replay."""
    if not times or not {"outTemp", "rain"}.intersection(archive["sensors"]):
        return []
    zone = ZoneInfo(archive["zone"])
    first, last = (datetime.fromtimestamp(t-1, zone).date() for t in (times[0], times[-1]))
    rows = {}
    for year, name in sorted(archive["years"].items()):
        # Very old years can only contribute to same-month comparisons.
        for day, low, high, rain in _brief_rows(Path(root) / "data/archive", name):
            if day < last and (day.month in (first.month, last.month) or (last-day).days <= 100):
                rows[day] = (low, high, rain)
    result = []
    for n in range((last-first).days+1):
        today = first + timedelta(days=n)
        start = datetime.combine(today, datetime.min.time(), zone)
        item = dict(start=int(start.timestamp()), stop=int((start+timedelta(days=1)).timestamp()))
        prior = [(day.year, low, high) for day, (low,high,_) in rows.items()
                 if day.month == today.month and day.year < today.year and low is not None and high is not None]
        if len(prior) >= 60 and len({y for y,_,_ in prior}) >= 3:
            lows = sorted(v for _,v,_ in prior)
            highs = sorted(v for _,_,v in prior)
            item.update(low=lows[0], high=highs[-1], cold=lows[len(lows)//10],
                        warm=highs[-1-len(highs)//10], samples=len(prior))
        recent = [rows.get(today-timedelta(days=i), (None,None,None)) for i in range(1,91)]
        totals = [rain for _,_,rain in recent if rain is not None]
        if len(totals) == 90:
            item["rainMax"] = max(totals)
        for key, index, qualifies in (("wetDays",2,lambda v:v>=1), ("dryDays",2,lambda v:v==0),
                                       ("hotDays",1,lambda v:v>=30), ("iceDays",1,lambda v:v<0)):
            count = 0
            for values in recent:
                if values[index] is None or not qualifies(values[index]):
                    break
                count += 1
            if count >= 3:
                item[key] = count
        if len(item)>2:
            result.append(item)
    return result
