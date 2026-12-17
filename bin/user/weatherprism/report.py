"""WeeWX boundary. Requires validation on the target station runtime."""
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
        if document["preferences"].get("show_versions"):
            document["preferences"]["weewx_version"] = weewx.__version__
        if stamp is not None and (not document["times"] or document["times"][-1] != stamp):
            raise LookupError("Archive interval unavailable, preserving previous report")
        if document["preferences"].get("publish_minutes") == 5:
            five_minute_view(document)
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
        root = Path(self.config_dict["WEEWX_ROOT"]) / self.skin_dict["HTML_ROOT"]
        # Older operator-maintained skin.conf files lack new copy_once entries.
        # WeeWX runs report generators in the installed skin directory.
        if options.get("scene_mode") in ("animated", "static"):
            for name in tuple(f"rr-{place}-{season}-{light}.webp" for place in ("cottage","meadow","lakeside") for season in ("winter","snowy-winter","spring","summer","autumn") for light in ("day","twilight","night")) + ("robin.webp",):
                target = root / name
                if self.first_run or not target.is_file():
                    root.mkdir(parents=True, exist_ok=True)
                    atomic_write(target, Path(name).read_bytes())
        archive = aggregate(root, manager, stamp, options, allowed, requested, convert,
                            recent=(start, recent))
        if archive:
            document["archive"] = archive
            document["briefHistory"] = brief_history(root, archive, document["times"])
        publish_recent(root, document)
        logging.getLogger(__name__).debug(
            "WeatherPrism published archive stamp %s in %.3f seconds", stamp, time.monotonic()-started)

