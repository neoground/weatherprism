<img src="frontend/prism.svg" align="right" width="82" height="82" alt="">

# WeatherPrism

**Weather in all its dimensions.**

Watch a shower cross your station, rewind to the first drop, then see how the season compares with a decade of rain. WeatherPrism turns a [WeeWX](https://weewx.com/) archive into an interactive weather and climate application that you can host as static files.

[**Explore the live station**](https://meteo.neoground.com/) · [Get WeatherPrism](https://github.com/neoground/weatherprism/releases/latest) · [Project website](https://neoground.com/projects/weatherprism) · [Documentation](https://neoground.com/docs/weatherprism) · [Station manual](docs/guide.md)

![An autumn afternoon at the synthetic Wetterau station. Temperature, wind direction, rain, a seven-day timeline and the previous 24 hours of readings in dark mode.](docs/assets/screenshots/overview.webp)

An independent open-source project by [Neoground](https://neoground.com/) and the successor to [NeoWX Material](https://github.com/neoground/neowx-material).

The [live installation](https://meteo.neoground.com/) runs on a personal weather station with more than a decade of history and roughly 5.6 million archive records, according to its operator. The screenshots here use a **synthetic station** that you can [run locally](#try-it-locally).

## From a glance to an individual reading

<img src="docs/assets/screenshots/mobile.webp" align="right" width="216" alt="Light theme on a phone, with the station scene and compact instruments">

**Overview** brings the instruments together. Read the wind direction against recent bearings, compare the gust with the sustained wind, or track the day’s rain. Open **Weather in context** to see the observations behind a weather signal. Optional weather postcards add a lighter note when conditions change.

**Replay** follows the last seven days. Pick a day, step through adjacent observations, or play the weather forward. Open a chart to inspect individual values or share a link to a retained observation.

**Make it yours.** Choose English, German, French, Spanish, Italian, Portuguese or Polish. Set regional formats independently and switch units by measurement family. Choose a light or dark theme, follow your device or reduce motion.

On supported browsers, install the site as a PWA over HTTPS. The saved report keeps recent readings available through a connection loss. New readings, uncached history and external media still need a connection.

<br clear="right">

![Wind speed over a day, with a directional frequency rose and synchronized observation instruments.](docs/assets/screenshots/observations.webp)

## What makes this year different?

Compare the season so far with the same calendar dates in earlier years. Climate Explorer shows the days that match and the years behind the reference. An outage in March can leave a gap in March without costing you the rest of that year.

![Climate Explorer showing temperature comparisons, thermal demand, rain and monthly wind roses.](docs/assets/screenshots/climate.webp)

Follow a warm month back to its daily archive. Switch the grid between means and extremes, inspect wet spells, or compare heating and growing degree days. Coverage indicators distinguish a partial record from a complete total. [How the calculations work](docs/climate.md)

![Monthly temperature grid with marked partial months and empty future months.](docs/assets/screenshots/climate-detail.webp)

## The sky above the station

With PyEphem, the almanac follows daylight through the year and brings together solar and lunar events, planetary paths and local viewing opportunities. Sky positions are calculated. Clouds and local obstructions can still hide an object.

| Daylight and the Moon | Planetary paths |
| --- | --- |
| ![Solar journey, lunar phase and annual daylight curve](docs/assets/screenshots/almanac.webp) | ![Planetary elevations and the daily path of Jupiter](docs/assets/screenshots/almanac-detail.webp) |

## Step into Robin’s Retreat

Open the illustration to explore the same moment at a larger scale. Move the timeline from one afternoon into twilight. Wind, precipitation, fog and light shape the view across three landscapes and five seasonal appearances. The scenes interpret station data artistically. They are illustrations, not camera images.

![Lakeside at twilight with the replay timeline and key measurements below the water.](docs/assets/screenshots/scene.webp)

Choose animated, static or no scenery. Visitors can reduce motion within the station’s limit. Artists and developers can [build another scene](docs/scene-authoring.md) and reuse the original [CC0 artwork](ARTWORK.md).

## Quick start

Use an existing [WeeWX 5.6.0](https://weewx.com/docs/5.6/) or newer installation. The tested baseline is 5.6.0. Start on a simulator, disposable station, or parallel report.

**1. Download one installer** from the [latest published GitHub release](https://github.com/neoground/weatherprism/releases/latest). Use the packaged assets, not GitHub’s automatically generated **Source code** downloads. If the release provides `SHA256SUMS`, check that your installer’s SHA-256 matches its entry.

**2. Install using the route that matches your WeeWX installation.** For 1.1.0 run one command from this table.

| WeeWX installation | Command |
| --- | --- |
| Debian or Ubuntu, standard package layout | `sudo apt install ./weewx-weatherprism_1.1.0-1_all.deb` |
| RPM-based Linux, standard package layout | `sudo dnf install ./weewx-weatherprism-1.1.0-1.noarch.rpm` |
| Python virtual environment or custom layout | `weectl extension install ./weatherprism-1.1.0.zip` |

For the ZIP, run [`weectl extension`](https://weewx.com/docs/5.6/utilities/weectl-extension/) in your station’s WeeWX environment. The `weewx-weatherprism-*.tar.gz` produced by the RPM source build is an **RPM payload** with no WeeWX installer; do not pass it to `weectl`. See [supported layouts and upgrade notes](docs/packages.md).

**3. Configure and enable the report.** With native packages, merge the example from `/usr/share/doc/weewx-weatherprism/report.conf` into `weewx.conf`. The ZIP installer adds a disabled report for you. In either case, check the [data binding, time zone, output directory, and published fields](docs/configuration.md), then set `enable = true` in the WeatherPrism report.

**4. Generate and check the site.** Run `weectl report run WeatherPrism` in the station’s WeeWX environment, using the report name from your configuration if you changed it. Check `index.html`, `data/current.json`, and the files referenced by the manifest. Serve the generated directory over HTTPS. The web host does not need WeeWX, Python, or Node.

**Migrating from NeoWX Material?** Keep the old report and its output directory intact. Compare the new report against known observations before switching your public link. [Migration and rollback](docs/packages.md#upgrade-and-rollback) covers what does not transfer.

**Publishing privately?** Hiding a chart does not remove its data from JSON. Review the [sensor and history allowlists](docs/configuration.md#historical-publication), protect private sites at the web server, and check old files and caches after changing publication settings. Optional astronomy uses PyEphem and can disclose approximate station location.

## How publication works

```text
Station → WeeWX archive → WeatherPrism report → static files → browser
```

The Python extension runs inside WeeWX on the station. The skin publishes an application shell, a [JSON manifest](docs/current.md), recent observations and daily history. The browser requests historical files and scene assets as needed. Copy the output to a static web server or serve it locally. The web host needs no application runtime, database, external API or cloud account.

- **Choose what to publish.** Set the report’s sensor list and separate historical allowlist. [Find available measurements](docs/observation-discovery.md), including custom fields and optional station telemetry.
- **Adapt the site.** Configure station names, translated links, units, optional media and publication cadence in [station settings](docs/station-settings.md). Use [report overrides](examples/) to keep local choices across upgrades.
- **Use the data elsewhere.** Export chart data as CSV or JSON, or consume the versioned static API. The Station view shows publication health, retained coverage and a compact diagnostic summary.

## Try it locally

With Python 3.13, Node.js 26 and npm on Linux, build a working synthetic station and scenery lab from the [repository](https://github.com/neoground/weatherprism).

```sh
git clone https://github.com/neoground/weatherprism.git
cd weatherprism
python3 -m venv .venv
. .venv/bin/activate
python -m pip install -r requirements-linux313.lock
npm ci --ignore-scripts
python scripts/build.py
npm run lab
```

Open **dist/WeatherPrism.html** for the station or **dist/preview/scenery-lab.html** to try different weather and lighting. Each file embeds its assets. You can copy either HTML file alone to a website subdirectory. A host must allow embedded scripts and data URLs. Browser restrictions on local files can affect storage and downloads.

For service workers and offline testing, serve the modular site with `python -m http.server 8080 --bind 127.0.0.1 --directory dist/preview` and open [localhost](http://localhost:8080/). Keep demonstration files separate from real station output.

## Contribute

A useful contribution can be a hard-to-explain weather event, a clearer translation or a new landscape. Start with the [contribution guide](CONTRIBUTING.md), [manual](docs/guide.md) and [project direction](docs/roadmap.md). See the [security policy](SECURITY.md) for private reports and the [changelog](CHANGELOG.md) for release notes.

## License and acknowledgments

WeatherPrism code and documentation use the [MIT license](LICENSE). Neoground dedicates its applicable rights in the original scenery and mascot artwork under CC0 1.0. See [artwork and branding](ARTWORK.md) for scope and exclusions.

Thanks to the WeeWX community, the creators of PyEphem and Preact, and the Barlow type designers. Installed packages include third-party notices in NOTICES.txt.
