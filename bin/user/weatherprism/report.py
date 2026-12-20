"""Publish a static report from the configured WeeWX binding."""
from . import VERSION
from functools import cache, lru_cache
import logging
import time
from pathlib import Path

import weewx.reportengine
import weewx.units
from weeutil.weeutil import option_as_list

from .chunks import publish_recent
from .history import five_minute_view, history, WINDOW
from .sky import almanac, ephemeris
from .archive import aggregate, brief_history
from .publication import atomic_write
from .public import snapshot


def convert(record, field, target):
    reading = weewx.units.as_value_tuple(record, field)
    return weewx.units.convert(reading, target)[0]


def report_converter():
    """Cache metadata and repeated numeric conversions within a run. Archives may mix unit systems."""
    @cache
    def units(system, field):
        return weewx.units.StdUnitConverters[system].getTargetUnit(field)

    @lru_cache(maxsize=4096, typed=True)
    def converted(system, field, target, value):
        source, group = units(system, field)
        reading = weewx.units.ValueTuple(value, source, group)
        return weewx.units.convert(reading, target)[0]

    def convert_value(record, field, target):
        return converted(record["usUnits"], field, target, record[field])

    return convert_value


class WeatherPrism(weewx.reportengine.ReportGenerator):
    def run(self):
        # WeeWX passes this same report dictionary to subsequent generators.
        # Exclude exact names and wildcard matches, including retained upgrades.
        copies = self.skin_dict.get("CopyGenerator", {})
        for key in ("copy_once", "copy_always"):
            copies[key] = [pattern for pattern in option_as_list(copies.get(key, []))
                           if pattern and not Path("index.html").match(pattern)]
        started = time.monotonic()
        convert = report_converter()
        options = self.skin_dict["WeatherPrism"]
        manager = self.db_binder.get_manager(self.skin_dict["data_binding"])
        stamp = self.gen_ts if self.gen_ts is not None else manager.lastGoodStamp()
        allowed = option_as_list(options["publish"])
        requested = option_as_list(options.get("archive_fields", []))
        keys = set(allowed).intersection(requested)
        recent = []
        start = stamp - WINDOW if stamp is not None else None

        def records():
            # Preserve even invalid intervals. The aggregate overlap check starts
            # before the replay window and may accept a different first row.
            for row in manager.genBatchRecords(start, stamp):
                if keys:
                    recent.append({k: row[k] for k in columns if k in row})
                yield row

        columns = ("dateTime", "interval", "usUnits", *keys)
        rows = records() if stamp is not None else ()
        document = history(rows, options=options, generated=int(time.time()),
                           fields=allowed, convert=convert)
        if VERSION:
            document["generatorVersion"] = VERSION
        if document["durations"]:
            document["archiveIntervalSeconds"] = document["durations"][-1]
        if document["preferences"].get("show_versions"):
            document["preferences"]["weewx_version"] = weewx.__version__
        if stamp is not None and (not document["times"] or document["times"][-1] != stamp):
            raise LookupError("Archive interval unavailable, preserving previous report")
        if document["preferences"].get("publish_minutes") == 5:
            five_minute_view(document)
        read_done = time.monotonic()
        if document["preferences"].get("almanac"):
            try:
                document["sky"] = almanac(document["times"], document["timeZone"],
                                          self.stn_info.latitude_f, self.stn_info.longitude_f)
                if document["times"] and document["preferences"].get("extended_almanac"):
                    document["ephemeris"] = ephemeris(document["times"][-1], self.stn_info.latitude_f,
                                                       self.stn_info.longitude_f)
            except ModuleNotFoundError as error:
                if error.name != "ephem":
                    raise
                logging.getLogger(__name__).warning("PyEphem unavailable, publishing without almanac")
        sky_done = time.monotonic()
        root = Path(self.config_dict["WEEWX_ROOT"]) / self.skin_dict["HTML_ROOT"]
        # Older operator-maintained skin.conf files lack new copy_once entries.
        # WeeWX runs report generators in the installed skin directory.
        assets = [Path(name) for name in ("LICENSE.txt", "NOTICES.txt", "API.txt")]
        if document["preferences"].get("scene_mode") in ("animated", "static"):
            assets.extend(Path("scenery/robins-retreat") / f"rr-{place}-{season}-{light}.webp"
                          for place in ("cottage", "meadow", "lakeside")
                          for season in ("winter", "snowy-winter", "spring", "summer", "autumn")
                          for light in ("day", "twilight", "night"))
            assets.append(Path("scenery/mascots/robin.webp"))
        for source in assets:
            target = root / source
            if self.first_run or not target.is_file():
                target.parent.mkdir(parents=True, exist_ok=True)
                atomic_write(target, source.read_bytes())
        assets_done = time.monotonic()
        archive = aggregate(root, manager, stamp, options, allowed, requested, convert,
                            recent=(start, recent))
        if archive:
            document["archive"] = archive
            document["briefHistory"] = brief_history(root, archive, document["times"])
        history_done = time.monotonic()
        html = snapshot(Path("index.html").read_text(encoding="utf-8"), document)
        publish_recent(root, document)
        atomic_write(root / "index.html", html.encode("utf-8"))
        finished = time.monotonic()
        logging.getLogger(__name__).log(
            logging.WARNING if finished-started >= 15 else logging.DEBUG,
            "WeatherPrism published archive stamp %s in %.3fs "
            "(recent %.3f, sky %.3f, assets %.3f, history %.3f, publication %.3f)",
            stamp, finished-started, read_done-started, sky_done-read_done,
            assets_done-sky_done, history_done-assets_done, finished-history_done)
