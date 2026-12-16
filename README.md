# WeatherPrism

**Weather in all its dimensions.** Neoground · local engineering preview 0.16.0

Explore six calendar years at a synthetic station in the Wetterau. Open Climate and select April 2024 to examine a three-day outage. Select a recent archive day to replay its last recorded interval. Start on the overview, select pressure or rainfall, then drag the time control through Sunday's passing shower. In Observations, compare wind and gusts. The rose describes the entire plotted window. The compass describes one selected interval.

Open Weather in context and inspect the three rain events. Select a peak to jump to the rate chart. Climate now includes daily rainfall stripes and continuous wet and dry spells. See [the methods guide](docs/conditions.md) for calculation rules and uncertainty.

Click the Overview artwork or open `#scene-view` for the larger scene with key readings and a replay timeline. Use Replay link to share the selected observation.

At Latest, open Almanac and expand a body under Solar system. The example uses WeeWX with PyEphem. For a real station review the [location disclosure and astronomy settings](docs/configuration.md). The [station settings guide](docs/station-settings.md) covers footer links and five-minute publication from a one-minute archive.

In Preferences, choose English or German independently of regional formats, clock and physical units. See [language and unit defaults](docs/localization.md) for station settings and translation contributions.

## Install and use offline

Serve the preview on localhost or deploy the station over HTTPS. After a successful online visit, the app can reopen the most recent week offline. Latest checks for updates every minute while visible and on reconnection. Use the browser install menu or the Install app button when offered. [PWA setup and limitations](docs/handoff.md).

## Start here

Open **dist/WeatherPrism.html** in a modern browser after building, or serve dist/preview from any static server. The single file embeds the same synthetic archive, modules and art. Nothing needs to be uploaded. It does not read a live station.

Use Node 26 and Python 3.13 on Linux. For environment setup and test results, see [the build guide](docs/handoff.md).

```sh
npm ci --ignore-scripts
python scripts/build.py
python -m unittest discover -s tests -v
npm test
python -m http.server 8080 --bind 127.0.0.1 --directory dist/preview
```

Open [the modular preview](http://127.0.0.1:8080/). The separate extension ZIP is an experimental package, disabled by default. Use disposable stations pending systemd, SELinux and release review.

## Project guide

- [Climate explorer and historical inputs](docs/climate.md)
- [Standalone packages, Actions workflow and VM verification](docs/packages.md)

- [Station settings, navigation and media](docs/station-settings.md)
- [Interactive scenery lab](docs/scene-authoring.md#interactive-scenery-lab) · run `npm run lab` and open `dist/preview/scenery-lab.html`.
- [Scene authoring, component inputs and artwork installation](docs/scene-authoring.md)
- [Six example station profiles](examples/)

- [Internal roadmap and acceptance criteria](docs/roadmap.md)

- [Configuration and sensor examples](docs/configuration.md)
- [Data contract and calculations](docs/current.md)
- [Verification and next steps](docs/handoff.md)
- [Research and decisions](docs/decisions.md)
- [Experience design](spec/experience-design.md) and [original references](reference/README.md)

Read AGENTS.md and all of spec/ before changing the implementation. Keep the fixture out of the station bundle. WeatherPrism code is [MIT licensed](LICENSE). Bundled dependencies retain their own licenses in NOTICES.txt. Reference images and concept art are outside the code license. Robin’s Retreat includes only the nine snowless winter variants for review. Informational use only.
