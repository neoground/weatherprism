"""One bounded, atomic publication for an early station installation."""
from .settings import preferences, invalid, LOG
from .registry import TELEMETRY, definition
from .publication import number

WINDOW = 7 * 86400


def usable_intervals(records, scope):
    """Keep the first valid interval in each conflict. Never prorate missing totals."""
    previous = None
    skipped = 0
    examples = []
    for row in records:
        end, minutes = row.get("dateTime"), row.get("interval")
        if type(end) is not int or type(minutes) is not int or minutes <= 0:
            reason = "invalid timestamp or duration"
        elif previous is not None and end - minutes * 60 < previous:
            reason = f"overlaps accepted end {previous}"
        else:
            previous = end
            yield row
            continue
        skipped += 1
        if len(examples) < 3:
            examples.append(f"dateTime={end!r} interval={minutes!r} ({reason})")
    if skipped:
        LOG.warning("WeatherPrism %s: skipped %d archive row(s). Examples: %s",
                    scope, skipped, "; ".join(examples))


def history(records, *, options, fields, generated, convert, demo=False):
    fields = list(dict.fromkeys(fields))
    prefs = preferences(options, fields)
    explicit = set(fields)
    if prefs.get("telemetry"):
        fields.extend(k for k in TELEMETRY if k not in explicit)
    selected = {}
    for key in fields:
        try:
            selected[key] = definition(key, options.get("Sensors", {}).get(key, {}))
        except (ValueError, TypeError, AttributeError) as error:
            invalid("Sensors."+key, str(error))
    times, durations, columns = [], [], {}
    raw_systems = {}
    for row in usable_intervals(records, "recent"):
        end, minutes = row["dateTime"], row["interval"]
        if times and end - times[0] >= WINDOW:
            raise ValueError("Unbounded archive")
        for key, channel in selected.items():
            if key not in columns and (key not in row or
                                       (key not in explicit and number(row[key]) is None)):
                continue
            if key not in columns:
                columns[key] = [None] * len(times)
            value = number(row.get(key))
            if value is not None:
                if channel["target"]:
                    value = number(convert(row, key, channel["target"]))
                elif key not in TELEMETRY and raw_systems.setdefault(key, row.get("usUnits")) != row.get("usUnits"):
                    raise ValueError(f"Mixed unit systems for raw channel {key}")
            columns[key].append(value)
        times.append(end)
        durations.append(minutes * 60)
    public = {key: {k: v for k, v in selected[key].items() if k != "target"} for key in columns}
    if times and explicit.difference(public):
        LOG.warning("WeatherPrism.publish absent from archive: %s",
                    ", ".join(key for key in fields if key in explicit and key not in public))
    return dict(schemaVersion=2, demo=demo, generatedAt=generated, station=options["public_name"],
                timeZone=options["time_zone"].strip(), sensors=public, order=[k for k in fields if k in public],
                preferences=prefs,
                times=times, durations=durations, series=columns)


def five_minute_view(document):
    """Roll up normalized one-minute samples. Never invent coverage across gaps."""
    from math import atan2, cos, degrees, hypot, radians, sin

    times = document["times"]
    source = document["series"]
    if any(t % 60 or length != 60 for t, length in zip(times, document["durations"])):
        invalid("publish_minutes", "five-minute export requires minute-aligned one-minute records")
    # history() already rejects overlapping, out-of-order intervals.
    ends = [i for i, t in enumerate(times) if t % 300 == 0 and i >= 4 and t-times[i-4] == 240]
    if times and not ends:
        raise LookupError("No complete five-minute interval, preserving previous report")

    def combine(key, end):
        values = source[key][end-4:end+1]
        kind = document["sensors"][key]["kind"]
        if key == "windGustDir":
            gusts = source.get("windGust", [])[end-4:end+1]
            if not gusts or None in gusts or max(gusts) <= 0:
                return None
            return values[gusts.index(max(gusts))]
        if kind == "direction":
            speeds = source.get("windSpeed", [])[end-4:end+1] if key == "windDir" else [1]*5
            if not speeds or any(s is None or s < 0 or (s and a is None) for s, a in zip(speeds, values)):
                return None
            east = sum(s*sin(radians(a)) for s, a in zip(speeds, values) if s)
            north = sum(s*cos(radians(a)) for s, a in zip(speeds, values) if s)
            return degrees(atan2(east, north)) % 360 if hypot(east, north) > 1e-9 else None
        if None in values:
            return None
        if kind == "amount" or key in ("lightning_strike_count", "windrun", "rainDur", "sunshineDur"):
            return sum(values)
        if key == "windGust":
            return max(values)
        if kind in ("state", "technical"):
            return values[-1]
        return sum(values)/5

    document["series"] = {key: [combine(key, i) for i in ends] for key in source}
    document["times"] = [times[i] for i in ends]
    document["durations"] = [300]*len(ends)
