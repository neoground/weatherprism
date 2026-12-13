"""Assemble either the synthetic preview or the experimental extension."""
import json
import shutil
import sys
from pathlib import Path
from zipfile import ZipFile, ZipInfo, ZIP_DEFLATED

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "bin"))
from user.weatherprism.publication import FIELDS, publish, snapshot

ASSETS = ("index.html", "app.js", "scene.js", "style.css", "prism.svg")


def main():
    out = ROOT / "dist"
    preview = out / "preview"
    preview.mkdir(parents=True, exist_ok=True)
    record = json.loads((ROOT / "fixtures/autumn.json").read_text())
    document = snapshot(record, name="Wetterau", zone="Europe/Berlin",
                        generated=record["dateTime"] + 15, fields=FIELDS,
                        convert=lambda row, key, unit: row[key], demo=True)
    publish(preview, document)
    shutil.copyfile(ROOT / "reference/robins-retreat-concept.png", preview / "concept.png")
    files = {"install.py": ROOT / "install.py", "skins/WeatherPrism/skin.conf": ROOT / "skin/skin.conf"}
    for asset in ASSETS:
        source = ROOT / "frontend" / asset
        shutil.copyfile(source, preview / asset)
        files["skins/WeatherPrism/" + asset] = source
    for source in (ROOT / "bin/user/weatherprism").glob("*.py"):
        files[source.relative_to(ROOT).as_posix()] = source
    with ZipFile(out / "weatherprism-0.1.0a1.zip", "w") as archive:
        for path, source in sorted(files.items()):
            info = ZipInfo("weatherprism/" + path)
            info.create_system = 3
            info.external_attr = 0o100644 << 16
            archive.writestr(info, source.read_bytes(), compress_type=ZIP_DEFLATED)


if __name__ == "__main__":
    main()

