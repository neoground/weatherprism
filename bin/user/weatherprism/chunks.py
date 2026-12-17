"""Publish immutable UTC transport slices. Calendar aggregation stays station-local."""
import hashlib
import json
from itertools import groupby
from pathlib import Path
import re

from .publication import atomic_write, publish
from .archive import NAME as YEAR_NAME

NAME = re.compile(r"wp3-[0-9a-f]{64}\.json")


def encode(value):
    return json.dumps(value, allow_nan=False, sort_keys=True, separators=(",", ":")).encode()


def publish_recent(root, report):
    directory = Path(root) / "data"
    current = directory / "current.json"
    previous = set()
    previous_years = set()
    if current.is_file():
        try:
            old = json.loads(current.read_bytes())
            if old.get("schemaVersion") == 3:
                previous = {entry["file"] for entry in old["chunks"] if NAME.fullmatch(entry["file"])}
                previous_years = {n for n in old.get("archive", {}).get("years", {}).values()
                                  if YEAR_NAME.fullmatch(n)}
        except (ValueError, KeyError, TypeError, AttributeError):
            # A damaged manifest cannot authorize cleanup.
            previous = set()
    blocks = directory / "recent"
    blocks.mkdir(parents=True, exist_ok=True)
    manifest = {k: v for k, v in report.items() if k not in ("series", "times", "durations")}
    manifest.update(schemaVersion=3, chunks=[])
    sky = manifest.pop("sky", None)
    if sky:
        manifest["solarDays"] = sky["days"]
        if "calendar" in sky:
            manifest["skyCalendar"] = sky["calendar"]
        if "events" in sky:
            manifest["skyEvents"] = sky["events"]
    times = report["times"]
    for _, indices in groupby(range(len(times)), key=lambda i: (times[i] - 1) // 86400):
        positions = list(indices)
        section = slice(positions[0], positions[-1]+1)
        body = dict(times=times[section], durations=report["durations"][section],
                    series={k: v[section] for k, v in report["series"].items()})
        if sky:
            body["positions"] = sky["positions"][section]
        payload = encode(body)
        name = "wp3-" + hashlib.sha256(payload).hexdigest() + ".json"
        target = blocks / name
        if not target.is_file() or target.read_bytes() != payload:
            atomic_write(target, payload)
        manifest["chunks"].append(dict(file=name, count=len(positions),
                                       first=body["times"][0], last=body["times"][-1]))
    manifest["revision"] = hashlib.sha256(encode(manifest)).hexdigest()
    publish(root, manifest)
    for name in previous_years.difference(manifest.get("archive", {}).get("years", {}).values()):
        (directory / "archive" / name).unlink(missing_ok=True)
    for name in previous.difference(entry["file"] for entry in manifest["chunks"]):
        (blocks / name).unlink(missing_ok=True)
    return manifest
