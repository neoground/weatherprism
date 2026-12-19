"""Only run inside the disposable native test container."""
from pathlib import Path
import sys
import weecfg
from weewx.manager import open_manager_with_config

assert Path("/.dockerenv").exists() and Path("/tmp/wp-disposable").exists()
config, cfg = weecfg.read_config("/etc/weewx/weewx.conf")
if sys.argv[1] == "setup":
    assert "WeatherPrism" not in cfg["StdReport"]
    cfg["DataBindings"]["lab"] = dict(cfg["DataBindings"]["wx_binding"], database="labdb")
    cfg["Databases"]["labdb"] = dict(database_name="prism.sdb", database_type="SQLite")
    cfg["StdArchive"]["data_binding"] = "lab"
    cfg["StdReport"]["WeatherPrism"] = dict(skin="WeatherPrism", enable="true",
        HTML_ROOT="/var/www/html/weewx/museum", data_binding="lab",
        WeatherPrism=dict(public_name="Museum", scene_mode="animated", time_zone="Europe/Berlin"))
    cfg.write()
with open_manager_with_config(cfg, "lab", initialize=True) as db:
    db.addRecord(dict(dateTime=1791720000+int(sys.argv[1]=="append")*300,
                      usUnits=1, interval=5, outTemp=50., inTemp=99.))
