"""Assemble either the synthetic preview or the WeeWX extension."""

import base64
import hashlib

from release import EPOCH, ZIP, VERSION
import time
import subprocess
import shutil
import sys
import json
from itertools import chain
from zoneinfo import ZoneInfo
from pathlib import Path
from zipfile import ZipFile, ZipInfo, ZIP_DEFLATED

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "bin"))
from user.weatherprism.publication import publish
from user.weatherprism.chunks import publish_recent
from user.weatherprism.history import history
from user.weatherprism.public import snapshot
from user.weatherprism.sky import almanac, ephemeris
sys.path.insert(0, str(ROOT))
from fixtures.station import END, OPTIONS, samples
from fixtures.climate import older
from user.weatherprism.archive import daily, write_years, brief_history
from user.weatherprism.registry import definition

ART = sorted((ROOT/"frontend/scenery").rglob("*.webp"))
def art_path(image):
    package = image.relative_to(ROOT / "frontend/scenery").parts[0]
    return f"scenery/{package}/{image.name}"


ASSETS = tuple(map(art_path, ART)) + ("LICENSE.txt", "API.txt", "index.html", "app.js", "style.css", "prism.svg", "NOTICES.txt",
          "manifest.webmanifest", "icon-192.png", "icon-512.png", "maskable-512.png")


def standalone(preview):
    """Local review file with the same compiled station bundle."""
    def uri(mime, payload):
        return "data:" + mime + ";base64," + base64.b64encode(payload).decode("ascii")

    html = (preview / "index.html").read_text(encoding="utf-8")
    html = "\n".join(line for line in html.splitlines() if 'rel="manifest"' not in line and 'apple-touch-icon' not in line)
    art = "".join(f'<meta id="{f.name}" content="{uri("image/webp", f.read_bytes())}">' for f in ART)
    report = uri("application/json", (preview.parent / "fixture/data/current.json").read_bytes())
    html = html.replace("./prism.svg", uri("image/svg+xml", (preview / "prism.svg").read_bytes()))
    html = html.replace("./style.css", uri("text/css", (preview / "style.css").read_bytes()))
    for name in ("LICENSE.txt", "API.txt"):
        html = html.replace('href="./'+name+'"', 'href="'+uri("text/plain", (preview/name).read_bytes())+'"')
    notices = uri("text/plain", (preview / "NOTICES.txt").read_bytes())
    html = html.replace('href="./NOTICES.txt"', f'href="{notices}"')
    # Carry one full embedded report. The live application transfers this
    # download to the footer when it replaces the static snapshot.
    html = html.replace('<link rel="alternate" type="application/json" href="./data/current.json">', '')
    html = html.replace('href="./data/current.json"', f'id="sample" download="current.json" href="{report}"', 1)
    loader = '<script type="module" src="' + uri("text/javascript", (preview / "app.js").read_bytes()) + '"></script>'
    html = html.replace('<title>', f'{art}<title>')
    html = html.replace('<script type="module" src="./app.js"></script>', loader)
    (preview.parent / "WeatherPrism.html").write_text(html, encoding="utf-8")


def main():
    for tool in ("typescript/bin/tsc", "vite/bin/vite.js"):
        subprocess.run(["node", str(ROOT / "node_modules" / tool), "build" if tool.startswith("vite") else "--noEmit"], cwd=ROOT, check=True)
    out = ROOT / "dist"
    preview = out / "preview"
    preview.mkdir(parents=True, exist_ok=True)
    rows = list(samples())
    fields = [k for k in rows[0] if k not in ("dateTime", "interval", "inTemp", "privateReading")]
    document = history(rows, options=dict(OPTIONS, hemisphere="north", climate_profile="temperate",
                                          scene_mode=OPTIONS.get("scene_mode", "animated")),
                       generated=END+15, fields=fields,
                       convert=lambda row, key, unit: row[key], demo=True)
    document.update(generatorVersion=VERSION, archiveIntervalSeconds=document["durations"][-1])
    document["sky"] = almanac(document["times"], document["timeZone"], 50.3, 8.9)
    document["ephemeris"] = ephemeris(document["times"][-1], 50.3, 8.9)
    zone = ZoneInfo(document["timeZone"])
    channels = {k: definition(k, {}) for k in ("outTemp","rain","windSpeed","windGust","barometer","outHumidity","windDir","rainRate","sunshineDur")}
    days = daily(chain(older(rows[0]["dateTime"]), rows), zone, channels, lambda row,k,target: row[k])
    document["archive"] = write_years(preview, days, str(zone), channels, "fixture")
    document["briefHistory"] = brief_history(preview, document["archive"], document["times"])
    embedded = {year: json.loads((preview/"data/archive"/name).read_bytes())
                for year, name in document["archive"]["years"].items()}
    publish(out / "fixture", dict(document, embeddedYears=embedded))
    shutil.copyfile(ROOT / "reference/robins-retreat-concept.png", preview / "concept.png")
    files = {"install.py": ROOT / "install.py", "skins/WeatherPrism/skin.conf": ROOT / "skin/skin.conf"}
    compiled = out / "compiled"
    notices = [name + "\n" + (ROOT / "node_modules" / name / "LICENSE").read_text(encoding="utf8")
               for name in ("preact", "@fontsource/barlow")]
    notices.insert(0, "WeatherPrism\n" + (ROOT / "LICENSE").read_text(encoding="utf8"))
    notices.append((ROOT / "ARTWORK.md").read_text(encoding="utf8"))
    (compiled / "NOTICES.txt").write_text("\n\n".join(notices), encoding="utf8")
    shutil.copyfile(ROOT/"LICENSE", compiled/"LICENSE.txt")
    shutil.copyfile(ROOT/"skin/API.txt", compiled/"API.txt")
    for image in ART:
        dest = compiled/art_path(image)
        dest.parent.mkdir(parents=True, exist_ok=True)
        shutil.copyfile(image, dest)
        # Retire only identical flat derivatives in the local build preview.
        old = preview/image.name
        if old.is_file() and old.read_bytes() == image.read_bytes():
            old.unlink()
    subprocess.run(["node", "scripts/icons.mjs", str(compiled)], cwd=ROOT, check=True)
    for asset in ASSETS:
        source = ROOT / "frontend" / asset if asset in ("index.html", "prism.svg", "manifest.webmanifest") else compiled / asset
        (preview / asset).parent.mkdir(parents=True, exist_ok=True)
        shutil.copyfile(source, preview / asset)
        files["skins/WeatherPrism/" + asset] = source
    worker = (ROOT / "frontend/sw.js").read_bytes()
    version = hashlib.sha256(worker)
    for asset in ASSETS:
        version.update(asset.encode())
        version.update((preview / asset).read_bytes())
    (preview / "sw.js").write_bytes(worker.replace(b"__VERSION__", version.hexdigest().encode()))
    files["skins/WeatherPrism/sw.js"] = preview / "sw.js"
    publish_recent(preview, document)
    index = preview / "index.html"
    index.write_text(snapshot(index.read_text(encoding="utf-8"), document), encoding="utf-8")
    standalone(preview)
    for source in (ROOT / "bin/user/weatherprism").glob("*.py"):
        files[source.relative_to(ROOT).as_posix()] = source
    with ZipFile(ZIP, "w") as archive:
        for path, source in sorted(files.items()):
            info = ZipInfo("weatherprism/" + path, time.gmtime(EPOCH)[:6])
            info.create_system = 3
            info.external_attr = 0o100644 << 16
            payload = source.read_bytes()
            if source.name == "__init__.py":
                payload = payload.replace(b"VERSION = None", f"VERSION = {VERSION!r}".encode())
            if source.suffix not in (".png", ".webp") and source.name != "LICENSE.txt":
                payload = payload.replace(b"\r\n", b"\n")
            archive.writestr(info, payload, compress_type=ZIP_DEFLATED)


if __name__ == "__main__":
    main()
