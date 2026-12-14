from weecfg.extension import ExtensionInstaller


def loader():
    return ExtensionInstaller(
        version="0.10.0a1", name="WeatherPrism",
        description="WeatherPrism experimental observation report",
        author="Neoground", author_email="",
        config={"StdReport": {"WeatherPrism": {
            "skin": "WeatherPrism", "HTML_ROOT": "weatherprism",
            "enable": "false", "data_binding": "wx_binding"}}},
        files=[
            ("bin/user/weatherprism", ["bin/user/weatherprism/" + f for f in
                                      ("__init__.py", "publication.py", "report.py", "registry.py", "settings.py", "history.py", "chunks.py", "sky.py", "archive.py")]),
            ("skins/WeatherPrism", ["skins/WeatherPrism/" + f for f in
                                    ("skin.conf", "index.html", "app.js", "NOTICES.txt", "style.css", "prism.svg", "manifest.webmanifest", "sw.js", "icon-192.png", "icon-512.png", "maskable-512.png")])
        ])
