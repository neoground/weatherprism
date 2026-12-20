"""Exercise the actual WeeWX engines. Run as a separate process against a disposable station."""
import json
import logging
from pathlib import Path
import shutil
import sys
import tempfile
from unittest.mock import patch

import weecfg
from weecfg.extension import ExtensionEngine
import weewx
from weewx.manager import open_manager_with_config
from weewx.reportengine import StdReportEngine
from weewx.station import StationInfo
import weewx_data

ROOT = Path(__file__).resolve().parents[1]


def run(root, archive):
    config = root / "weewx.conf"
    shutil.copyfile(Path(weewx_data.__file__).parent / "weewx.conf", config)
    (root / "bin/user").mkdir(parents=True)
    (root / "bin/user/__init__.py").touch()
    sys.path.insert(0, str(root / "bin"))
    path, cfg = weecfg.read_config(str(config))
    assert Path(cfg["WEEWX_ROOT"]).resolve() == root
    ExtensionEngine(path, cfg).install_extension(str(archive), no_confirm=True)
    path, cfg = weecfg.read_config(str(config))
    report = cfg["StdReport"]["WeatherPrism"]
    assert Path(report["HTML_ROOT"]) == Path("public_html/weatherprism")
    print("Installed", report)
    report["enable"] = "true"
    report["CopyGenerator"] = {"copy_always": ["index.html"], "copy_once": ["index.html", "app.js",
        "style.css", "prism.svg", "manifest.webmanifest", "sw.js", "icon-192.png", "icon-512.png", "maskable-512.png"]}
    report["WeatherPrism"] = {"almanac":"true", "extended_almanac":"true", "scene_mode":"animated", "telemetry":"true", "show_versions":"true",
                              "copyright":"Garden", "footer_label_1":"Privacy", "footer_url_1":"privacy.html",
                              "time_zone":"Europe/Berlin",
                              "rain_break_minutes":"45", "hemisphere":"north","climate_profile":"temperate",
                              "language":"de", "preset":"marine","pressure":"inHg","clock":"12"}
    report["WeatherPrism"].update({"instruments": ["rain", "windSpeed"],
        "chart_hours": "72", "refresh_seconds": "120",
        "Webcam": {"enabled": "true", "source": "cam.jpg", "alt_de": "Hof"}})
    output = root / report["HTML_ROOT"]
    assert output.resolve().is_relative_to(root)
    info = StationInfo(**cfg["Station"])
    end = 1791720000
    with open_manager_with_config(cfg, "wx_binding", initialize=True) as db:
        db.addRecord(dict(dateTime=end-365*86400, usUnits=weewx.US, interval=10,
                          outTemp=14., rain=0.5, inTemp=77.))
        # Historical one-minute station with a bad duration outside recent replay.
        db.addRecord(dict(dateTime=end-365*86400+60, usUnits=weewx.US, interval=5,
                          outTemp=212., rain=10.))
        db.addRecord(dict(dateTime=end-365*86400+120, usUnits=weewx.US, interval=1,
                          outTemp=32., rain=0.))
        db.addRecord(dict(dateTime=end, usUnits=weewx.US, interval=10, outTemp=50., txBatteryStatus=0,
                          rain=1., windSpeed=10., outHumidity=70., inTemp=65.))
    StdReportEngine(cfg, info, gen_ts=end).run(["WeatherPrism"])
    manifest = json.loads((output / "data/current.json").read_bytes())
    for place in ("cottage", "meadow", "lakeside"):
        for season in ("winter", "snowy-winter", "spring", "summer", "autumn"):
            for light in ("day", "twilight", "night"):
                assert (output/"scenery/robins-retreat"/f"rr-{place}-{season}-{light}.webp").read_bytes().startswith(b"RIFF")
    assert manifest["generatorVersion"] == Path(archive).stem.removeprefix("weatherprism-")
    assert manifest["archiveIntervalSeconds"] == 600
    assert manifest["sensors"]["txBatteryStatus"]["section"] == "Station"
    assert "batteryStatus5" not in manifest["order"]
    assert manifest["preferences"]["weewx_version"] == weewx.__version__
    assert manifest["preferences"]["footer_url_1"] == "privacy.html"
    assert manifest["ephemeris"]["time"] == end and len(manifest["ephemeris"]["bodies"]) == 10
    assert manifest["preferences"]["rain_break_minutes"] == 45
    assert manifest["preferences"]["climate_profile"] == "temperate"
    assert manifest["preferences"]["instruments"] == ["rain", "windSpeed"]
    assert manifest["preferences"]["refresh_seconds"] == 120
    assert manifest["preferences"]["media"]["Webcam"]["alt_de"] == "Hof"
    assert manifest["preferences"]["language"] == "de"
    assert manifest["preferences"]["preset"] == "marine"
    assert manifest["preferences"]["pressure"] == "inHg"
    assert manifest["sensors"]["barometer"]["unit"] == "hPa"
    assert set(manifest["archive"]["years"]) == {"2025","2026"}
    older = output / "data/archive" / manifest["archive"]["years"]["2025"]
    historical = json.loads(older.read_bytes())[0]
    assert historical["values"]["outTemp"]["low"] == -10
    assert historical["values"]["outTemp"]["count"] == 2
    assert historical["values"]["outTemp"]["high"] == 0
    assert historical["values"]["rain"]["sum"] == 12.7
    assert "inTemp" not in historical["values"]
    block = json.loads((output / "data/recent" / manifest["chunks"][0]["file"]).read_bytes())
    print("Station output", block["times"], block["series"]["outTemp"])
    assert abs(block["series"]["outTemp"][0]-10)<.001
    assert abs(block["series"]["rain"][0]-25.4)<.001
    assert "inTemp" not in block["series"]
    assert "moonTransit" in manifest["solarDays"][0] and len(manifest["skyEvents"]) == 6
    assert len(block["positions"]) == 1 and len(manifest["solarDays"]) == 1
    for name in ("app.js","style.css","NOTICES.txt","prism.svg", "manifest.webmanifest", "sw.js", "icon-192.png", "icon-512.png", "maskable-512.png"):
        assert (output/name).is_file()
    html = (output / "index.html").read_text()
    assert 'id="snapshot"' in html and 'Report generated' in html and 'Observed' in html
    assert 'inTemp' not in html and 'txBatteryStatus' not in html
    assert not list(output.glob("*.webp"))
    assert (output/"scenery/mascots/robin.webp").is_file()
    assert (output/"LICENSE.txt").read_bytes() == (ROOT/"LICENSE").read_bytes()
    assets = {p:p.stat().st_mtime_ns for p in output.rglob("*") if p.is_file()
              and p.name != "index.html" and "data" not in p.relative_to(output).parts}
    with open_manager_with_config(cfg, "wx_binding") as db:
        db.addRecord(dict(dateTime=end+600, usUnits=weewx.US, interval=10,
                          outTemp=32., rain=0., windDir=359., barometer=29.92))
    report["WeatherPrism"]["almanac"] = "false"
    StdReportEngine(cfg, info, gen_ts=end+600, first_run=False).run(["WeatherPrism"])
    repeated = [p for p,stamp in assets.items() if p.stat().st_mtime_ns != stamp]
    print("Repeated asset writes", len(repeated), sum(p.stat().st_size for p in repeated))
    assert not repeated
    assert html != (output/"index.html").read_text() and 'id="snapshot"' in (output/"index.html").read_text()
    updated = json.loads((output / "data/current.json").read_bytes())
    assert updated["archive"]["years"]["2025"] == older.name
    today=json.loads((output/"data/archive"/updated["archive"]["years"]["2026"]).read_bytes())[0]
    assert today["values"]["outTemp"]["weighted"]/today["values"]["outTemp"]["valid"] == 5
    second = json.loads((output / "data/recent" / updated["chunks"][0]["file"]).read_bytes())
    assert second["series"]["outTemp"] == [10., 0.]
    assert abs(second["series"]["barometer"][-1]-1013.2)<.2
    assert "ephemeris" not in updated and "skyEvents" not in updated and "solarDays" not in updated and "positions" not in second
    assert not (output / "data/recent" / manifest["chunks"][0]["file"]).exists()
    report["WeatherPrism"].update({"almanac":"true", "public_name":"Without astronomy"})
    with patch.dict(sys.modules, {"ephem":None}):
        StdReportEngine(cfg, info, gen_ts=end+600, first_run=False).run(["WeatherPrism"])
    fallback = json.loads((output / "data/current.json").read_bytes())
    assert fallback["station"] == "Without astronomy" and "solarDays" not in fallback
    assert fallback["chunks"] == updated["chunks"]
    from user.weatherprism.report import convert, report_converter
    cached = report_converter()
    from user.weatherprism.registry import CHANNELS
    from math import isfinite
    for field, (_, target, *_) in CHANNELS.items():
        if not target:
            continue
        for system in (weewx.US, weewx.METRIC, weewx.METRICWX):
            row = {"usUnits": system, field: 1}
            assert cached(row, field, target) == convert(row, field, target)
            assert isfinite(convert({"usUnits": system, field: 1}, field, target)), (field, system)
    print("Verified conversion availability for", sum(bool(v[1]) for v in CHANNELS.values()), "named sensors")
    for system, speed, rain in [(weewx.METRIC,36,1),(weewx.METRICWX,10,10)]:
        row = dict(usUnits=system, windSpeed=speed, rain=rain)
        assert abs(convert(row,"windSpeed","meter_per_second")-10)<.001
        assert abs(convert(row,"rain","mm")-10)<.001
    # A separate recent window with a missing minute and a partial trailing period.
    start = end + 8*86400
    with open_manager_with_config(cfg, "wx_binding") as db:
        for i in range(1, 17):
            if i != 7:
                db.addRecord(dict(dateTime=start+60*i, interval=1, usUnits=weewx.US,
                                  outTemp=32+i*1.8, rain=0.1/25.4, windGust=8 if i==3 else 3,
                                  windSpeed=2, windDir=359 if i%2 else 1))
    report["WeatherPrism"].update({"publish_minutes":"5", "almanac":"false"})
    StdReportEngine(cfg, info, gen_ts=start+960, first_run=False).run(["WeatherPrism"])
    summary = json.loads((output/"data/current.json").read_bytes())
    block = json.loads((output/"data/recent"/summary["chunks"][0]["file"]).read_bytes())
    assert block["times"] == [start+300, start+900] and block["durations"] == [300,300]
    assert [round(t, 3) for t in block["series"]["outTemp"]] == [3,13]
    assert [round(v/0.44704) for v in block["series"]["windGust"]] == [8,3]
    assert [round(r,3) for r in block["series"]["rain"]] == [0.5,0.5] and block["series"]["windDir"][0] > 359
    print("Verified five-minute publication from one-minute records")
    ExtensionEngine(path, cfg).uninstall_extension("WeatherPrism", no_confirm=True)
    assert not (root/"skins/WeatherPrism/index.html").exists()
    # WeeWX removes keys owned by install.py, preserving operator additions.
    remaining = weecfg.read_config(path)[1]["StdReport"]["WeatherPrism"]
    assert set(remaining) == {"WeatherPrism", "CopyGenerator"}, remaining
    assert remaining["WeatherPrism"]["time_zone"] == "Europe/Berlin"
    with open_manager_with_config(cfg, "wx_binding") as db:
        assert db.getRecord(end)["inTemp"] == 65
    print("Verified", weewx.__version__, "SQLite report and archive preservation")


def pristine(root, archive):
    config = root / "weewx.conf"
    shutil.copyfile(Path(weewx_data.__file__).parent / "weewx.conf", config)
    path, cfg = weecfg.read_config(str(config))
    assert Path(cfg["WEEWX_ROOT"]).resolve() == root
    ExtensionEngine(path, cfg).install_extension(str(archive), no_confirm=True)
    path, cfg = weecfg.read_config(path)
    ExtensionEngine(path, cfg).uninstall_extension("WeatherPrism", no_confirm=True)
    assert "WeatherPrism" not in weecfg.read_config(path)[1]["StdReport"]
    print("Verified pristine uninstall")


if __name__ == "__main__":
    logging.basicConfig(level=logging.WARNING)
    if sys.platform == "win32":
        # Upstream backup reopens a locked file and calls Unix-only os.chown.
        # Use the real non-backup writer only for this disposable config.
        weecfg.save_with_backup = lambda cfg, path: weecfg.save(cfg, path, backup=False)
    with tempfile.TemporaryDirectory(dir=ROOT / "dist") as tmp:
        run(Path(tmp), Path(sys.argv[1]).resolve())
    with tempfile.TemporaryDirectory(dir=ROOT / "dist") as tmp:
        pristine(Path(tmp), Path(sys.argv[1]).resolve())
