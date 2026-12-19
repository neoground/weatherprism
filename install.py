from pathlib import Path
import sys

from weecfg.extension import ExtensionInstaller


def loader():
    # WeeWX calls configure only after copying files. Check before returning inventory.
    if (Path("/usr/share/doc/weewx-weatherprism/report.conf").is_file()
            and any(Path(p).resolve() == Path("/etc/weewx/bin") for p in sys.path)):
        raise RuntimeError("WeatherPrism is managed by the OS package manager. Remove it first.")
    return ExtensionInstaller(
        version="0.30.0", name="WeatherPrism",
        description="WeatherPrism experimental observation report",
        author="Neoground", author_email="",
        config={"StdReport": {"WeatherPrism": {
            "skin": "WeatherPrism", "HTML_ROOT": "weatherprism",
            "enable": "false", "data_binding": "wx_binding"}}},
        files=[
            ("bin/user/weatherprism", ["bin/user/weatherprism/" + f for f in
                                      ("__init__.py", "publication.py", "report.py", "public.py", "registry.py", "inventory.py", "settings.py", "history.py", "chunks.py", "sky.py", "archive.py")]),
            ("skins/WeatherPrism", ["skins/WeatherPrism/" + f for f in
                                    ("skin.conf", "index.html", "app.js", "NOTICES.txt", "LICENSE.txt", "API.txt", "style.css", "prism.svg", "manifest.webmanifest", "sw.js", "icon-192.png", "icon-512.png", "maskable-512.png")]),
            ("skins/WeatherPrism/scenery/robins-retreat",
             [f"skins/WeatherPrism/scenery/robins-retreat/rr-{place}-{season}-{light}.webp"
              for place in ("cottage", "meadow", "lakeside")
              for season in ("winter", "snowy-winter", "spring", "summer", "autumn")
              for light in ("day", "twilight", "night")]),
            ("skins/WeatherPrism/scenery/mascots", ["skins/WeatherPrism/scenery/mascots/robin.webp"]),
        ])
