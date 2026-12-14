#!/bin/bash
set -euo pipefail
tmp=$(mktemp -d)
trap 'rm -rf -- "$tmp"' EXIT
config="$tmp/station/weewx.conf"
weectl station create "$tmp/station" --no-prompt --driver=weewx.drivers.simulator --register=n
weectl extension install "$1" --config="$config" --yes
weectl extension list --config="$config" | grep WeatherPrism
python - "$config" <<'PY'
import sys, weecfg
from weewx.manager import open_manager_with_config
_, cfg = weecfg.read_config(sys.argv[1])
r = cfg["StdReport"]["WeatherPrism"]
assert r.as_bool("enable") is False
r["enable"] = "true"
r["WeatherPrism"] = dict(public_name="Orchard")
cfg.write()
with open_manager_with_config(cfg, "wx_binding", initialize=True) as db:
    db.addRecord(dict(dateTime=1791720000, usUnits=1, interval=5, outTemp=50.))
PY
weectl report run WeatherPrism --config="$config"
grep -q Orchard "$tmp/station/public_html/weatherprism/data/current.json"
(cd "$tmp/station" && sha256sum archive/*.sdb > "$tmp/archive")
if [[ $# -eq 2 ]]; then
    weectl extension install "$2" --config="$config" --yes
    python - "$config" "$2" <<'PY'
from pathlib import Path
import sys, weecfg, zipfile
_, cfg = weecfg.read_config(sys.argv[1])
r = cfg["StdReport"]["WeatherPrism"]
assert r.as_bool("enable") and r["WeatherPrism"]["public_name"] == "Orchard"
root = Path(cfg["WEEWX_ROOT"])
with zipfile.ZipFile(sys.argv[2]) as package:
    for name in package.namelist():
        relative = name.removeprefix("weatherprism/")
        if relative != "install.py":
            assert (root / relative).read_bytes() == package.read(name), name
PY
    weectl report run WeatherPrism --config="$config"
    cmp "$tmp/station/skins/WeatherPrism/app.js" "$tmp/station/public_html/weatherprism/app.js"
    grep -q Orchard "$tmp/station/public_html/weatherprism/data/current.json"
fi
weectl extension uninstall WeatherPrism --config="$config" --yes
(cd "$tmp/station" && sha256sum -c "$tmp/archive")
test ! -f "$tmp/station/bin/user/weatherprism/report.py"
grep -q Orchard "$config"
