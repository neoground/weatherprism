"""Optional, observer-local almanac. Nothing from the station config is serialized."""
from datetime import datetime, timedelta, timezone
from math import degrees
from zoneinfo import ZoneInfo


def almanac(times, zone, latitude, longitude):
    import ephem
    local = ZoneInfo(zone)
    observer = ephem.Observer()
    observer.lat, observer.lon = str(float(latitude)), str(float(longitude))
    observer.pressure = 0  # geometric center, no local refraction model
    sun, moon = ephem.Sun(), ephem.Moon()

    def instant(stamp):
        return datetime.fromtimestamp(stamp, timezone.utc)

    def geometry(stamp):
        observer.date = instant(stamp)
        sun.compute(observer)
        moon.compute(observer)
        return [round(degrees(sun.alt), 2), round(degrees(sun.az), 2),
                round(degrees(moon.alt), 2), round(moon.phase, 2), moon.elong >= 0]

    result = {}
    for stamp in times:
        midnight = datetime.fromtimestamp(stamp, local).replace(hour=0, minute=0, second=0, fold=0)
        start = int(midnight.timestamp())
        if start in result:
            continue
        stop = int((midnight + timedelta(days=1)).timestamp())
        path = [geometry(t)[0] for t in range(start, stop, 1800)]
        path.append(geometry(stop)[0])

        def event(method, body, horizon):
            observer.date = instant(start)
            observer.horizon = horizon
            try:
                date = method(body, use_center=True)
            except (ephem.AlwaysUpError, ephem.NeverUpError):
                return None
            value = round(date.datetime().replace(tzinfo=timezone.utc).timestamp())
            return value if start <= value < stop else None

        observer.date = instant(start)
        noon = round(observer.next_transit(sun).datetime().replace(tzinfo=timezone.utc).timestamp())
        result[start] = dict(start=start, stop=stop, path=path, noon=noon if start <= noon < stop else None,
                             rise=event(observer.next_rising, sun, "-0:50"),
                             set=event(observer.next_setting, sun, "-0:50"),
                             dawn=event(observer.next_rising, sun, "-6"),
                             dusk=event(observer.next_setting, sun, "-6"))
    return {"days": list(result.values()), "positions": [geometry(t) for t in times]}
