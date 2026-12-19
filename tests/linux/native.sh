#!/bin/bash
# Smoke-test a fresh container made from a local disposable WeeWX image.
set -euo pipefail
format=$1
image=$2
old=$3
new=$4
zip=$5
cid=$(docker run --network none -d "$image" sleep infinity)
trap 'docker rm -f "$cid" >/dev/null' EXIT
root(){ docker exec "$cid" "$@"; }
station(){ docker exec -u weewx -e PYTHONPATH=/usr/share/weewx "$cid" "$@"; }
pkg=weewx-weatherprism
skin=/etc/weewx/skins/WeatherPrism
output=/var/www/html/weewx/museum
if [[ $format == deb ]]; then
    install_pkg(){ root dpkg --force-confold -i "$1"; }
    remove_pkg(){ root dpkg -r "$pkg"; }
else
    install_pkg(){ root rpm -U --oldpackage "$1"; }
    remove_pkg(){ root rpm -e "$pkg"; }
fi
docker cp "$old" "$cid:/tmp/old.$format"
docker cp "$new" "$cid:/tmp/new.$format"
docker cp "$zip" "$cid:/tmp/prism.zip"
docker cp tests/linux/station.py "$cid:/tmp/station.py"
root touch /tmp/wp-disposable
root mkdir "$skin"
if install_pkg "/tmp/new.$format"; then exit 1; fi
root rmdir "$skin"
install_pkg "/tmp/old.$format"
station python3 /tmp/station.py setup
station weectl report run WeatherPrism
station test -s "$output/data/current.json"
root sh -c "echo '# local edit' >> $skin/skin.conf; touch $skin/operator.css"
root sh -c 'sha256sum /etc/weewx/weewx.conf /etc/weewx/skins/WeatherPrism/skin.conf >/tmp/config.hash'
install_pkg "/tmp/new.$format"
root sha256sum -c /tmp/config.hash
if guard=$(root weectl extension install /tmp/prism.zip --yes 2>&1); then exit 1; fi
grep -F 'managed by the OS' <<<"$guard"
station python3 /tmp/station.py append
station weectl report run WeatherPrism
root sh -c 'sha256sum /var/lib/weewx/prism.sdb >/tmp/archive.hash'
docker exec -u nobody -w "$output" "$cid" python3 -c '
import json, pathlib, hashlib
assert b"id=\"snapshot\"" in pathlib.Path("index.html").read_bytes()
assert len(list(pathlib.Path("scenery").rglob("*.webp"))) == 46
for f in ("sw.js","app.js","LICENSE.txt","API.txt"):
    published=pathlib.Path(f).read_bytes()
    assert published and published==pathlib.Path("/etc/weewx/skins/WeatherPrism",f).read_bytes()
d=json.load(open("data/current.json"))
assert d["station"]=="Museum" and d["chunks"][-1]["last"]==1791720300
for folder,names in [("recent",[x["file"] for x in d["chunks"]]),("archive",d["archive"]["years"].values())]:
    for name in names:
        data=pathlib.Path("data",folder,name).read_bytes()
        assert hashlib.sha256(data).hexdigest() in name and b"inTemp" not in data
        if folder=="recent": assert json.loads(data)["series"]["outTemp"]==[10,10]
'
install_pkg "/tmp/old.$format"
root sha256sum -c /tmp/config.hash
install_pkg "/tmp/new.$format"
remove_pkg
if [[ $format == deb ]]; then
    root sha256sum -c /tmp/config.hash
    root dpkg -P "$pkg"
    root test ! -f "$skin/skin.conf"
else
    root test -s "$skin/skin.conf.rpmsave"
fi
root test -e "$skin/operator.css"
root test -s "$output/data/current.json"
root sha256sum -c /tmp/archive.hash
