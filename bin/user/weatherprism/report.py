"""WeeWX boundary. Requires validation on the target station runtime."""
import time
from pathlib import Path

import weewx.reportengine
import weewx.units
from weeutil.weeutil import option_as_list

from .publication import publish, snapshot


def convert(record, field, target):
    reading = weewx.units.as_value_tuple(record, field)
    return weewx.units.convert(reading, target)[0]


class WeatherPrism(weewx.reportengine.ReportGenerator):
    def run(self):
        options = self.skin_dict["WeatherPrism"]
        manager = self.db_binder.get_manager(self.skin_dict["data_binding"])
        stamp = self.gen_ts if self.gen_ts is not None else manager.lastGoodStamp()
        record = manager.getRecord(stamp) if stamp is not None else None
        if stamp is not None and record is None:
            raise LookupError("Archive interval unavailable, preserving previous report")
        document = snapshot(record, name=options["public_name"], zone=options["time_zone"],
                            generated=int(time.time()), fields=option_as_list(options["publish"]),
                            convert=convert)
        root = Path(self.config_dict["WEEWX_ROOT"]) / self.skin_dict["HTML_ROOT"]
        publish(root, document)

