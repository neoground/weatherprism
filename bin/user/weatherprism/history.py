"""One bounded, atomic publication for an early station installation."""
from zoneinfo import ZoneInfo
from .registry import definition
from .publication import number

WINDOW = 7 * 86400


def history(records, *, options, fields, generated, convert, demo=False):
    zone = options["time_zone"]
    if not demo:
        ZoneInfo(zone)
    fields = list(dict.fromkeys(fields))
    selected = {k: definition(k, options.get("Sensors", {}).get(k, {})) for k in fields}
    times, durations, columns = [], [], {}
    raw_systems = {}
    for row in records:
        end, minutes = row["dateTime"], row["interval"]
        if type(end) is not int or type(minutes) is not int or minutes <= 0:
            raise ValueError("Invalid archive interval")
        if times and (end - minutes * 60 < times[-1] or end - times[0] >= WINDOW):
            raise ValueError("Overlapping, unsorted or unbounded archive")
        for key, channel in selected.items():
            if key not in columns and key not in row:
                continue
            if key not in columns:
                columns[key] = [None] * len(times)
            value = number(row.get(key))
            if value is not None:
                if channel["target"]:
                    value = number(convert(row, key, channel["target"]))
                elif raw_systems.setdefault(key, row.get("usUnits")) != row.get("usUnits"):
                    raise ValueError(f"Mixed unit systems for raw channel {key}")
            columns[key].append(value)
        times.append(end)
        durations.append(minutes * 60)
    public = {key: {k: v for k, v in selected[key].items() if k != "target"} for key in columns}
    prefs = {k: options[k] for k in ("primary", "accent", "theme", "density") if k in options}
    for key in ("language", "region", "clock", "preset", "temperature", "speed",
                "pressure", "rain", "height", "distance", "downloads"):
        if key in options:
            prefs[key] = str(options[key])
    prefs["rain_break_minutes"] = int(options.get("rain_break_minutes", 60))
    if not 1 <= prefs["rain_break_minutes"] <= 1440:
        raise ValueError("rain_break_minutes must be between 1 and 1440")
    for key, choices in {"hemisphere": ("unknown", "north", "south"),
                         "climate_profile": ("neutral", "temperate", "tropical", "arid")}.items():
        value = options.get(key, choices[0])
        if value not in choices:
            raise ValueError(f"Unknown {key} value")
        prefs[key] = value
    return dict(schemaVersion=2, demo=demo, generatedAt=generated, station=options["public_name"],
                timeZone=zone, sensors=public, order=[k for k in fields if k in public],
                preferences=prefs,
                times=times, durations=durations, series=columns)
