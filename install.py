from weecfg.extension import ExtensionInstaller


def loader():
    return ExtensionInstaller(
        version="0.3.0a1", name="WeatherPrism",
        description="WeatherPrism experimental observation report",
        author="Neoground", author_email="",
        config={"StdReport": {"WeatherPrism": {
            "skin": "WeatherPrism", "HTML_ROOT": "public_html/weatherprism",
            "enable": "false", "data_binding": "wx_binding"}}},
        files=[
            ("bin/user/weatherprism", ["bin/user/weatherprism/" + f for f in
                                      ("__init__.py", "publication.py", "report.py", "registry.py", "history.py", "chunks.py")]),
            ("skins/WeatherPrism", ["skins/WeatherPrism/" + f for f in
                                    ("skin.conf", "index.html", "app.js", "scene.js", "weather.js", "charts.js", "style.css", "prism.svg")])
        ])

