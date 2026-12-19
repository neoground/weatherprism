"""Optional, observer-local almanac. Nothing from the station config is serialized."""
from datetime import datetime, timedelta, timezone
from math import degrees, radians
from functools import lru_cache
from itertools import combinations
from zoneinfo import ZoneInfo


# AMS annual shower table, https://www.amsmeteors.org/meteor-showers/2020-meteor-shower-list/
# Approximate MMDD window, nominal maximum and radiant RA (hours), Dec (degrees).
SHOWERS = (
    ("QUA", 1226, 116, 103, "15:20", 49.7),
    ("LYR", 417, 426, 422, "18:08", 33.3),
    ("ETA", 415, 527, 505, "22:28", -1.4),
    ("SDA", 719, 813, 730, "22:40", -16.4),
    ("PER", 717, 829, 813, "03:17", 58.1),
    ("ORI", 1002, 1112, 1023, "06:25", 15.8),
    ("LEO", 1028, 1207, 1118, "10:16", 21.8),
    ("GEM", 1201, 1221, 1214, "07:33", 32.4),
    ("URS", 1213, 1224, 1222, "14:38", 75.3),
)


@lru_cache(maxsize=6)
def annual_sky(year, zone, latitude, longitude):
    """Station calendar. Seven preceding dates support comparisons in early January."""
    import ephem
    local = ZoneInfo(zone)
    start = datetime(year, 1, 1, tzinfo=local)
    end = start.replace(year=year+1)
    observer = ephem.Observer()
    observer.lat, observer.lon = str(float(latitude)), str(float(longitude))
    observer.pressure, observer.horizon = 0, "-0:50"
    sun = ephem.Sun()
    lengths = []
    for i in range(-7, (end-start).days):
        midnight = start + timedelta(days=i)
        observer.date = midnight.astimezone(timezone.utc)
        try:
            rise = observer.next_rising(sun, use_center=True)
            setting = observer.next_setting(sun, use_center=True)
            # Do not infer a duration from an unmatched polar transition.
            stop = ephem.Date((midnight + timedelta(days=1)).astimezone(timezone.utc))
            if rise < setting < stop:
                length = round((setting-rise)*86400)
            elif setting < rise < stop:
                length = round((stop-observer.date-rise+setting)*86400)
            else:
                length = None
        except ephem.AlwaysUpError:
            length = 86400
        except ephem.NeverUpError:
            length = 0
        lengths.append(length)
    events = []
    for key, method in (("new", ephem.next_new_moon), ("full", ephem.next_full_moon),
                        ("first", ephem.next_first_quarter_moon), ("last", ephem.next_last_quarter_moon),
                        ("solstice", ephem.next_solstice), ("equinox", ephem.next_equinox)):
        t = method(start.astimezone(timezone.utc))
        while t < ephem.Date(end.astimezone(timezone.utc)):
            events.append(dict(kind=key, time=round(t.datetime().replace(tzinfo=timezone.utc).timestamp())))
            t = method(t+ephem.hour)
    return dict(year=year, lengths=lengths, events=sorted(events, key=lambda e: e["time"]))


def night_sky(observer, midnight):
    """Sample from midnight through the following dawn, keeping only local opportunities."""
    import ephem
    planets = {name: getattr(ephem, name)() for name in ("Venus", "Jupiter", "Saturn", "Mars")}
    sun, moon = ephem.Sun(), ephem.Moon()
    results = []
    for offset, hours in ((0, 12), (12, 24)):
        begin = midnight + timedelta(hours=offset)
        end = begin + timedelta(hours=hours)
        best = {}
        scores = {}
        radiants = {}
        for stamp in range(int(begin.timestamp()), int(end.timestamp()), 1800):
            local = datetime.fromtimestamp(stamp, midnight.tzinfo)
            observer.date = local.astimezone(timezone.utc)
            sun.compute(observer)
            if degrees(sun.alt) > -12:
                continue
            visible = {}
            moon.compute(observer)
            if degrees(moon.alt) >= 15:
                visible["Moon"] = moon
            if degrees(sun.alt) <= -18:
                light = round(moon.phase) if moon.alt > 0 else 0
                score = -light + min(0, -degrees(moon.alt))
                if score > scores.get("dark", -200):
                    scores["dark"] = score
                    best["dark"] = dict(time=stamp, illumination=light, moonUp=bool(moon.alt > 0))
            for name, body in planets.items():
                body.compute(observer)
                alt = degrees(body.alt)
                if alt < 20 or body.mag > 1.5:
                    continue
                visible[name] = body
                score = alt
                if score > scores.get(name, -1):
                    scores[name] = score
                    best[name] = dict(planet=name, time=stamp, alt=round(alt), az=round(degrees(body.az)) % 360)
            for first, second in combinations(visible, 2):
                distance = degrees(ephem.separation(visible[first], visible[second]))
                if distance <= 5 and distance < scores.get("pair", 6):
                    scores["pair"] = distance
                    best["pair"] = dict(time=stamp, pair=[first, second], separation=round(distance, 1))
            if degrees(sun.alt) > -18:
                continue
            code = local.month * 100 + local.day
            for name, start, stop, peak, ra, dec in SHOWERS:
                active = start <= code <= stop if start <= stop else code >= start or code <= stop
                if not active:
                    continue
                peak_day = local.replace(month=peak // 100, day=peak % 100)
                if abs((local.date() - peak_day.date()).days) > 1:
                    continue
                if name not in radiants:
                    radiant = ephem.FixedBody()
                    radiant._ra, radiant._dec, radiant._epoch = ephem.hours(ra), radians(dec), ephem.J2000
                    radiants[name] = radiant
                radiant = radiants[name]
                radiant.compute(observer)
                alt = degrees(radiant.alt)
                if alt < 25:
                    continue
                moon.compute(observer)
                glare = moon.alt > 0 and moon.phase >= 60
                score = alt - 25 * glare
                if score > scores.get("meteor", -1):
                    scores["meteor"] = score
                    best["meteor"] = dict(shower=name, time=stamp, glare=glare, peak=int(peak_day.timestamp()))
        # Select among qualifying bodies only, at each body's highest dark-sky sample.
        choices = [best.pop(name) for name in planets if name in best]
        if choices:
            best["planet"] = choices[midnight.toordinal() % len(choices)]
        results.extend(best.values())
    return results


@lru_cache(maxsize=12000)
def _position(stamp, latitude, longitude):
    """Reuse overlapping replay minutes without sharing mutable observers."""
    import ephem
    observer = ephem.Observer()
    observer.lat, observer.lon = str(float(latitude)), str(float(longitude))
    observer.pressure = 0
    observer.date = datetime.fromtimestamp(stamp, timezone.utc)
    sun, moon = ephem.Sun(observer), ephem.Moon(observer)
    return (round(degrees(sun.alt), 2), round(degrees(sun.az), 2),
            round(degrees(moon.alt), 2), round(moon.phase, 2), moon.elong >= 0,
            round(degrees(moon.az), 2))


def instant(stamp):
    return datetime.fromtimestamp(stamp, timezone.utc)


def seconds(date):
    return round(date.datetime().replace(tzinfo=timezone.utc).timestamp())


@lru_cache(maxsize=32)
def _sky_day(date, local, latitude, longitude):
    """Fixed local calendar geometry, independent of the selected reading."""
    import ephem
    midnight = datetime.combine(date, datetime.min.time(), local)
    start = int(midnight.timestamp())
    observer = ephem.Observer()
    observer.lat, observer.lon = str(float(latitude)), str(float(longitude))
    observer.pressure = 0  # geometric center, no local refraction model
    sun, moon = ephem.Sun(), ephem.Moon()

    stop = int((midnight + timedelta(days=1)).timestamp())
    path = [_position(t, latitude, longitude)[0] for t in range(start, stop, 1800)]
    path.append(_position(stop, latitude, longitude)[0])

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
    return dict(start=start, stop=stop, path=path, observing=night_sky(observer, midnight), noon=noon if start <= noon < stop else None,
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


def almanac(times, zone, latitude, longitude):
    import ephem
    local = ZoneInfo(zone)
    # Each type includes the next occurrence beyond the last replay interval.
    events = []
    if times:
        for name, method in (("new", ephem.next_new_moon), ("first", ephem.next_first_quarter_moon),
                             ("full", ephem.next_full_moon), ("last", ephem.next_last_quarter_moon),
                             ("equinox", ephem.next_equinox), ("solstice", ephem.next_solstice)):
            date = method(datetime.fromtimestamp(times[0], local).replace(hour=0, minute=0, second=0, fold=0).astimezone(timezone.utc) - timedelta(seconds=1))
            while True:
                timestamp = seconds(date)
                item = {"kind": name, "time": timestamp}
                if name in ("solstice", "equinox") and latitude:
                    index = instant(timestamp).month // 3 - 1
                    item["season"] = ("spring", "summer", "autumn", "winter")[(index + (2 if latitude < 0 else 0)) % 4]
                events.append(item)
                if timestamp > times[-1]:
                    break
                date = method(date + ephem.hour)
        events.sort(key=lambda item: item["time"])

    def geometry(stamp):
        return list(_position(stamp, latitude, longitude))

    result = {}
    day = None
    for stamp in times:
        if day and day["start"] <= stamp < day["stop"]:
            continue
        day = _sky_day(datetime.fromtimestamp(stamp, local).date(), local, latitude, longitude)
        start = day["start"]
        result[start] = day
    years = sorted({datetime.fromtimestamp(start, local).year for start in result})
    return {"days": list(result.values()), "events": events, "positions": [geometry(t) for t in times],
            "calendar": [annual_sky(y, zone, latitude, longitude) for y in years]}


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
