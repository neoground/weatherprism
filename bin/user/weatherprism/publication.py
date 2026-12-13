"""Common publication boundary for archive and synthetic records."""
import json
import math
import os
from pathlib import Path
from tempfile import NamedTemporaryFile
from zoneinfo import ZoneInfo

# JSON unit and WeeWX conversion target, respectively.
FIELDS = {
    "outTemp": ("°C", "degree_C"),
    "outHumidity": ("%", "percent"),
    "barometer": ("hPa", "hPa"),
    "windSpeed": ("m/s", "meter_per_second"),
    "windDir": ("°", "degree_compass"),
    "rain": ("mm", "mm"),
}


def number(value):
    if type(value) in (float, int) and math.isfinite(value):
        return value
    return None


def snapshot(record, *, name, zone, generated, fields, convert, demo=False):
    """Select public data before conversion. Empty archives have no interval."""
    if not demo:
        ZoneInfo(zone)
    selected = {key: FIELDS[key] for key in fields if key in FIELDS}
    values = {}
    observed = duration = None
    if record is not None:
        observed = record["dateTime"]
        minutes = record["interval"]
        if type(observed) is not int or type(minutes) is not int or minutes <= 0:
            raise ValueError("Invalid archive timestamp or duration")
        duration = minutes * 60
        for key, (_, target) in selected.items():
            if key not in record:
                continue
            value = number(record[key])
            if value is not None:
                value = number(convert(record, key, target))
            values[key] = value
    return dict(schemaVersion=1, demo=demo, station=name, timeZone=zone,
                generatedAt=generated, observedAt=observed, intervalSeconds=duration,
                units={key: selected[key][0] for key in values}, values=values)


def publish(root, document):
    directory = Path(root) / "data"
    directory.mkdir(parents=True, exist_ok=True)
    payload = json.dumps(document, allow_nan=False, ensure_ascii=False, sort_keys=True)
    target = directory / "current.json"
    atomic_write(target, (payload + "\n").encode())


def atomic_write(target, payload):
    directory = target.parent
    temporary = None
    try:
        with NamedTemporaryFile("wb", dir=directory, delete=False) as stream:
            temporary = Path(stream.name)
            stream.write(payload)
        temporary.chmod(target.stat().st_mode & 0o777 if target.exists() else 0o644)
        os.replace(temporary, target)
    finally:
        if temporary:
            temporary.unlink(missing_ok=True)

