"""One bounded, atomic publication for an early station installation."""
from .settings import preferences, invalid, LOG
from .registry import definition
from .publication import number

WINDOW = 7 * 86400


def history(records, *, options, fields, generated, convert, demo=False):
    fields = list(dict.fromkeys(fields))
    prefs = preferences(options, fields)
    selected = {}
    for key in fields:
        try:
            selected[key] = definition(key, options.get("Sensors", {}).get(key, {}))
        except (ValueError, TypeError, AttributeError) as error:
            invalid("Sensors."+key, str(error))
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
    if times and len(public) != len(fields):
        LOG.warning("WeatherPrism.publish absent from archive: %s",
                    ", ".join(key for key in fields if key not in public))
    return dict(schemaVersion=2, demo=demo, generatedAt=generated, station=options["public_name"],
                timeZone=options["time_zone"].strip(), sensors=public, order=[k for k in fields if k in public],
                preferences=prefs,
                times=times, durations=durations, series=columns)
