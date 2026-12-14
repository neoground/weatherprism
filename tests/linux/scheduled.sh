#!/bin/bash
# Real-time simulator. No ports, host mounts or production configuration.
set -euo pipefail
cid=$(docker run --network none -d "$1" sleep infinity)
trap 'docker rm -f "$cid" >/dev/null' EXIT
docker cp "$2" "$cid:/tmp/test.${2##*.}"
case "$2" in
  *.deb) docker exec "$cid" dpkg -i /tmp/test.deb ;;
  *.rpm) docker exec "$cid" rpm -i /tmp/test.rpm ;;
  *) exit 2 ;;
esac
docker exec -i -u weewx -e PYTHONPATH=/usr/share/weewx "$cid" python3 - <<'PY'
import weecfg
_, cfg = weecfg.read_config("/etc/weewx/weewx.conf")
assert cfg["Station"]["station_type"] == "Simulator"
cfg["StdArchive"]["archive_interval"] = 60
for key in cfg["StdReport"].sections:
    if "skin" in cfg["StdReport"][key]:
        cfg["StdReport"][key]["enable"] = "false"
cfg["StdReport"]["WeatherPrism"] = dict(skin="WeatherPrism", enable="true",
    HTML_ROOT="/var/www/html/weewx/simulator", data_binding="wx_binding")
cfg.write()
PY
docker exec -d -u weewx "$cid" sh -c 'exec weewxd /etc/weewx/weewx.conf >/tmp/simulator.log 2>&1'
docker exec -i -u nobody "$cid" python3 - <<'PY'
from pathlib import Path
import json,time
root=Path("/var/www/html/weewx/simulator")
end=time.monotonic()+210
last=None
while time.monotonic()<end:
    file=root/"data/current.json"
    if file.exists() and (root/"app.js").is_file():
        chunks=json.loads(file.read_bytes())["chunks"]
        if chunks and chunks[-1]["last"]!=last:
            stamp=chunks[-1]["last"]
            print("Simulator published",stamp,flush=True)
            if last:
                assert stamp>last
                break
            last=stamp
    time.sleep(2)
else:
    raise SystemExit("No second scheduled report")
PY
