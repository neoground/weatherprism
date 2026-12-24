# WeatherPrism releases

## 1.2.0 · In Development

### Added

- Polish language support (`pl-PL`), including translated interface
  messages and regional formatting. Thanks to [@jkmikke](https://github.com/jkmikke)!
- Extended Latin character support for the bundled Barlow fonts,
  improving typography across additional European languages.

## 1.2.0 · Tablet compatibility and seasonal scenery

- Add Polish localization contributed by jkmikke in [#1](https://github.com/neoground/weatherprism/pull/1).
- Preserve readable themes, instruments and climate colors on older WebKit displays. Use static scenery and reduced motion for low-power kiosks.
- Shade Robin independently of browser canvas filters. Add station-local Christmas lights, New Year’s Eve fireworks and lab controls for both.

## 1.1.0 · First stable release

WeatherPrism brings a week of interactive weather, years of climate history and the changing sky together in a static WeeWX site. The previous beta was 0.33.0. The v1.0.0 tag was a workflow test.

- **Weather and replay.** Follow current instruments, wind bearings, precipitation and contextual observations. Step through individual readings, Shift-click for approximately five minutes or play the timeline. Calm wind now keeps the last direction concise.
- **Climate.** Compare matching calendar days even when every year contains gaps. See the contributing years and coverage alongside heatmaps, degree days and station records. Partial totals are never projected to a full year.
- **Sky and scenery.** Explore station-local astronomy with PyEphem and 45 Robin’s Retreat landscapes. Summer Cottage now protects leaf edges from cloud motion. The original scenery and mascot artwork carry a scoped CC0 dedication.
- **Deployment.** Use a WeeWX ZIP, DEB or RPM to publish a static site with a documented JSON API. Six languages, configurable units, reduced motion and optional offline access are included. Station diagnostics can be copied without station identity or readings.

Upgrading from 0.33.0? Keep the same installer family, back up configuration and custom assets, restart WeeWX and regenerate the site. Allow older browser tabs to close so the updated service worker can activate. No climate archive rebuild is required for the comparison change. See [upgrade and rollback](docs/packages.md#upgrade-and-rollback).
