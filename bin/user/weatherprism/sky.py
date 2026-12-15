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

    def seconds(date):
        return round(date.datetime().replace(tzinfo=timezone.utc).timestamp())

    # Each type includes the next occurrence beyond the last replay interval.
    events = []
    if times:
        for name, method in (("new", ephem.next_new_moon), ("first", ephem.next_first_quarter_moon),
                             ("full", ephem.next_full_moon), ("last", ephem.next_last_quarter_moon),
                             ("equinox", ephem.next_equinox), ("solstice", ephem.next_solstice)):
            date = method(instant(times[0]))
            while True:
                timestamp = seconds(date)
                events.append({"kind": name, "time": timestamp})
                if timestamp > times[-1]:
                    break
                date = method(date + ephem.hour)
        events.sort(key=lambda item: item["time"])

    def geometry(stamp):
        observer.date = instant(stamp)
        sun.compute(observer)
        moon.compute(observer)
        return [round(degrees(sun.alt), 2), round(degrees(sun.az), 2),
                round(degrees(moon.alt), 2), round(moon.phase, 2), moon.elong >= 0,
                round(degrees(moon.az), 2)]

    result = {}
    for stamp in times:
        midnight = datetime.fromtimestamp(stamp, local).replace(hour=0, minute=0, second=0, fold=0)
        start = int(midnight.timestamp())
        if start in result:
            continue
        stop = int((midnight + timedelta(days=1)).timestamp())
        path = [geometry(t)[0] for t in range(start, stop, 1800)]
        path.append(geometry(stop)[0])

        def event(method, body, horizon, center=True):
            observer.date = instant(start)
            observer.horizon = horizon
            try:
                date = method(body, use_center=center)
            except (ephem.AlwaysUpError, ephem.NeverUpError):
                return None
            value = seconds(date)
            return value if start <= value < stop else None

        observer.date = instant(start)
        noon = seconds(observer.next_transit(sun))
        observer.date = instant(start)
        transit = seconds(observer.next_transit(moon))
        result[start] = dict(start=start, stop=stop, path=path, noon=noon if start <= noon < stop else None,
                             moonTransit=transit if start <= transit < stop else None,
                             moonrise=event(observer.next_rising, moon, "-0:34", False),
                             moonset=event(observer.next_setting, moon, "-0:34", False),
                             nauticalDawn=event(observer.next_rising, sun, "-12"),
                             nauticalDusk=event(observer.next_setting, sun, "-12"),
                             astronomicalDawn=event(observer.next_rising, sun, "-18"),
                             astronomicalDusk=event(observer.next_setting, sun, "-18"),
                             rise=event(observer.next_rising, sun, "-0:50"),
                             set=event(observer.next_setting, sun, "-0:50"),
                             dawn=event(observer.next_rising, sun, "-6"),
                             dusk=event(observer.next_setting, sun, "-6"))
    return {"days": list(result.values()), "events": events, "positions": [geometry(t) for t in times]}


def ephemeris(stamp, latitude, longitude):
    """Bound the WeeWX binder to a single, explicitly timed solar-system snapshot."""
    import ephem
    from weewx.almanac import Almanac

    def timestamp(value):
        return None if value.raw is None else round(value.raw)

    sky = Almanac(stamp, latitude, longitude, pressure=0, horizon=-34/60)
    if not sky.hasExtras:
        return None
    dates = {}
    for kind in ("new_moon", "first_quarter_moon", "full_moon", "last_quarter_moon",
                 "vernal_equinox", "summer_solstice", "autumnal_equinox", "winter_solstice"):
        dates[kind] = [timestamp(getattr(sky, prefix + kind)) for prefix in ("previous_", "next_")]
    observer = ephem.Observer()
    observer.lat, observer.lon = str(float(latitude)), str(float(longitude))
    observer.pressure = 0
    bodies = {}
    for name in ("sun", "moon", "mercury", "venus", "mars", "jupiter", "saturn",
                 "uranus", "neptune", "pluto"):
        body = getattr(sky, name)
        row = {field: round(float(getattr(body, field)), 6) for field in (
            "alt", "az", "a_ra", "a_dec", "g_ra", "g_dec", "ra", "dec",
            "elong", "radius", "hlong", "hlat", "mag", "earth_distance", "phase")}
        for event in ("rising", "transit", "setting", "antitransit"):
            row[event] = [timestamp(getattr(body, prefix + event)) for prefix in ("previous_", "next_")]
        # Sample the sky, including actual event instants, rather than assuming
        # a symmetric sinusoid or an altitude of zero at a limb crossing.
        obj = getattr(ephem, name.title())()
        instants = set(range(stamp-86400, stamp+86401, 1800))
        for event in ("rising", "transit", "setting", "antitransit"):
            instants.update(t for t in row[event] if t and abs(t-stamp) <= 86400)
        row["arc"] = []
        for t in sorted(instants):
            observer.date = datetime.fromtimestamp(t, timezone.utc)
            obj.compute(observer)
            row["arc"].append([t-stamp, round(degrees(obj.alt), 2)])
        bodies[name] = row
    return dict(time=stamp, moonIndex=sky.moon_index, sidereal=round(sky.sidereal_time, 6),
                dates=dates, bodies=bodies)
