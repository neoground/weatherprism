"""Assemble either the synthetic preview or the experimental extension."""

import base64
import json
import shutil
import sys
from pathlib import Path
from zipfile import ZipFile, ZipInfo, ZIP_DEFLATED

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "bin"))
from user.weatherprism.publication import publish
from user.weatherprism.chunks import publish_recent
from user.weatherprism.history import history
sys.path.insert(0, str(ROOT))
from fixtures.station import END, OPTIONS, samples

ASSETS = ("index.html", "app.js", "scene.js", "weather.js", "charts.js", "style.css", "prism.svg")


def standalone(preview):
    """Local review file. Import maps keep browser modules isolated."""
    def uri(mime, payload):
        return "data:" + mime + ";base64," + base64.b64encode(payload).decode("ascii")

    html = (preview / "index.html").read_text(encoding="utf-8")
    art = uri("image/png", (preview / "concept.png").read_bytes())
    report = uri("application/json", (preview.parent / "fixture/data/current.json").read_bytes())
    html = html.replace("./prism.svg", uri("image/svg+xml", (preview / "prism.svg").read_bytes()))
    html = html.replace("./style.css", uri("text/css", (preview / "style.css").read_bytes()))
    html = html.replace('href="./data/current.json"', f'id="sample" download="current.json" href="{report}"')
    imports = {}
    for name in ("weather.js", "charts.js", "scene.js", "app.js"):
        source = (preview / name).read_text(encoding="utf-8").replace("./concept.png", art)
        for module in ("weather.js", "charts.js", "scene.js"):
            source = source.replace("./" + module, "wp/" + module)
        source = source.replace('href="./data/current.json"', 'href="#download"')
        imports["wp/" + name] = uri("text/javascript", source.encode())
    loader = '<script type="importmap">' + json.dumps({"imports": imports}) + '</script>'
    loader += """<script type="module">import 'wp/app.js'
    document.addEventListener('click',e=>{
      if(e.target.closest('a[href="#download"]')){
        e.preventDefault()
        document.querySelector('#sample').click()
      }
    })</script>"""
    html = html.replace('<script type="module" src="./app.js"></script>', loader)
    (preview.parent / "WeatherPrism.html").write_text(html, encoding="utf-8")


def main():
    out = ROOT / "dist"
    preview = out / "preview"
    preview.mkdir(parents=True, exist_ok=True)
    rows = list(samples())
    fields = [k for k in rows[0] if k not in ("dateTime", "interval", "inTemp", "privateReading")]
    document = history(rows, options=OPTIONS, generated=END+15, fields=fields,
                       convert=lambda row, key, unit: row[key], demo=True)
    publish(out / "fixture", document)
    shutil.copyfile(ROOT / "reference/robins-retreat-concept.png", preview / "concept.png")
    files = {"install.py": ROOT / "install.py", "skins/WeatherPrism/skin.conf": ROOT / "skin/skin.conf"}
    for asset in ASSETS:
        source = ROOT / "frontend" / asset
        shutil.copyfile(source, preview / asset)
        files["skins/WeatherPrism/" + asset] = source
    standalone(preview)
    publish_recent(preview, document)
    for source in (ROOT / "bin/user/weatherprism").glob("*.py"):
        files[source.relative_to(ROOT).as_posix()] = source
    with ZipFile(out / "weatherprism-0.3.0a1.zip", "w") as archive:
        for path, source in sorted(files.items()):
            info = ZipInfo("weatherprism/" + path)
            info.create_system = 3
            info.external_attr = 0o100644 << 16
            archive.writestr(info, source.read_bytes().replace(b"\r\n", b"\n"), compress_type=ZIP_DEFLATED)


if __name__ == "__main__":
    main()


