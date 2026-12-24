# Requirements and deployment

## Practical baseline

| Layer | Requirement | Evidence and scope |
|---|---|---|
| Station | WeeWX 5.6.0 or later, Python 3.10 or later and IANA time zone data | Native dependency floors. Use Python 3.13 for the tested Linux setup. Earlier Python versions allowed by metadata remain unqualified. |
| Database | An existing WeeWX binding with ordered archive records | SQLite exercised for this release. Earlier [MariaDB measurements](performance.md) are separate. No extra database. |
| Optional astronomy | PyEphem importable as ephem by the station interpreter | Tested with 4.2.1. Without it, astronomy is omitted with a warning. |
| Static host | Ordinary HTTP file serving with correct HTML, JS, CSS, JSON and WebP types | Use HTTPS for installation and offline functionality, or loopback for development. No Python or Node required here. |
| Visitor | A modern browser with JavaScript, Fetch, SVG and Intl time zone support | Use a current browser. No legacy version guarantee. Installation, graphics and offline storage depend on device capabilities. |
| Source build | Linux, Python 3.13, Node.js 26 and npm with the committed locks | Reference build on Debian 13, Python 3.13.5, Node 26.15.0, npm 12.2.3. See [native tools](packages.md#standalone-build). These tools are unnecessary when installing an artifact. |

The DEB and RPM expect WeeWX user extensions under /etc/weewx/bin/user and skins under /etc/weewx/skins. Debian 13 is the reference distribution. Earlier Fedora 44 checks used the upstream EL9 WeeWX package. That evidence covers a specific layout, not every RPM repository. Other distributions with custom paths and Python virtual environments should use the ZIP in the station environment. See [installation checks](packages.md#testing-the-prepared-artifacts-without-a-development-toolchain).

## First publication

1. Choose one [installer](../README.md#quick-start). Check its digest against the release checksum file. For a native package, merge [report.conf](../packaging/report.conf) under the existing StdReport. The ZIP installer creates a disabled report. A custom stanza name such as WeatherPrismReport is valid. Keep skin = WeatherPrism.
2. Select the existing data_binding. Give the WeeWX service identity write access to a dedicated HTML_ROOT. Relative paths resolve under WEEWX_ROOT. Keep credentials, configuration and databases outside this directory. Use a separate output path when trying a replacement skin.
3. Set public_name and time_zone in the nested WeatherPrism section. Review publish, telemetry and archive_fields before enabling. The default zone is UTC. The [station settings](station-settings.md) example shows the bracket levels. Leave the old station report intact during migration.
4. Set enable = true and run the following in the station environment with the same permissions as the service. Substitute the actual report name.

```sh
weectl report list
weectl report run WeatherPrism
```

5. Check index.html, app.js, style.css and data/current.json. Run the [sample reader](current.md#refresh-and-local-reader) from HTML_ROOT. Compare its final Unix timestamp and one value with the station archive in matching units. An empty archive has no intervals. An initial history scan can take minutes.
6. Restart WeeWX after installation or configuration changes. Verify two scheduled publications. The final chunk's last field should advance with valid archive intervals. Confirm the served copy follows the local one before switching the public URL.

## Upgrade and recovery

Back up weewx.conf, local skin changes and the previous installer. Upgrade using the same installer family. Compare preserved configuration with the new defaults, including .dpkg-dist or .rpmnew files. Restart WeeWX to load new Python code and copy the shell. Reload installed apps after updating. Versions 0.20.0 through 1.2.0 share the same historical identity.

| Symptom | First check | Recovery |
|---|---|---|
| No output | Report enabled, binding exists, directory writable by the service | Inspect WeeWX logs and run the named report under the service identity. |
| Latest stays old | Compare station archive end, local manifest and served manifest | Check rejected intervals, scheduler, transfer and HTTP cache in that order. See [minute diagnostics](performance.md#diagnosing-delayed-updates). |
| Archive or Climate unavailable | Check referenced year filenames, HTTP responses and byte integrity | Transfer the immutable files first and manifest last. Refresh the live report. For an older damaged year increment archive_revision and regenerate. |
| Missing instrument | Check exact ID, finite samples, publication permissions and unit conversion | Verify the actual archive column. A calculated console display may lack an archive column. |
| Missing artwork or sky | Check scene_mode, visitor preferences, installed assets and PyEphem | Enable each feature explicitly. Astronomy and scene motion have separate controls. |
| Old interface or language | Compare app.js and current.json with the installed build | Refresh the shell and restore station defaults in Preferences. Check the URL prefix and service worker scope. |

Disable the report before uninstalling. Follow [upgrade and rollback](packages.md#upgrade-and-rollback) for package-specific handling. Generated output survives package removal. After major publication changes provision a clean web directory, verify the new tree and retire old public copies and caches separately. Keep the station archive intact.

## Older tablets and kiosks

For older iPads, the compatibility target is Safari on iPadOS 15.4 or newer. This is a best-effort target, not a certified device minimum. The app relies on native dialogs, modern JavaScript and WebP. A browser without light-dark, color-mix or OKLCH uses basic theme colors, translucent heatmap cells and a hue-based chart scale. Advanced colors remain active where supported.

On a low-power display choose **Static** scenery and **Reduced** motion in Preferences. Static scenery still responds to new observations. To cap the cost for every visitor set `scene_mode = static` under `[WeatherPrism]`. After an upgrade close existing tabs and reopen the station to allow the service worker to update. For a permanent display keep the operating system and browser security updates current.

Run `BROWSER=webkit node tests/kiosk.cjs` after building the station and lab to exercise the fallback palette on current WebKit. The test substitutes unsupported color functions and checks both themes, preferences, timeline, compass and climate grid. It cannot reproduce a specific historical iPadOS build or its GPU.
