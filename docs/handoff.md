# Iteration 03 · 13 December 2026

WeatherPrism 0.3.0a1 builds on [iteration 02](iteration-02.md). The [current API](current.md) replaces the single-file station transport. The local demo opens directly as dist/WeatherPrism.html. For operator controls see [configuration](configuration.md).

## Results

- Repeated npm and PyPI requests failed DNS resolution. Chrome denied loopback. The local package caches did not supply a complete build or station environment. No WeeWX installation, upstream conversion, MySQL or real HTTP result is claimed.
- README build and 14 Python tests passed on Python 3.12.16. Coverage includes changing one block, leaving an unrelated file alone, identical rebuild, empty archive and interruption before manifest replacement. Node analytics passed. Two local builds produced extension SHA-256 21eafe36bcce3031387be7d956badb8059f4bbfea3863c8aa649690ef094d5b1.
- With Playwright 1.62.1 and Chrome 159 run the browser suite in PowerShell with $env:INTERCEPT="1" and node tests/browser.cjs. It passed via intercepted local assets and an independent file URL check. Reviewed mobile and desktop screenshots. Export tests verified browser download events, suggested filenames, 1,005 rows and canonical units via the generated blobs. Browser file saving was canceled in this sandbox. Verify actual saved files in a normal browser.
- Fixture polling payload dropped from 317,801 to 3,655 bytes. Initial load also reads eight blocks totaling 297,204 bytes. These are uncompressed sizes, not a network benchmark. The app reuses validated blocks in memory. Report generation still queries seven days each run. Measure on real hardware before optimizing database reads.

## Optional connected preparation

The helper scripts/dependencies.py stages dependencies without modifying the project package definitions. Use a connected disposable machine matching the intended OS, architecture, Node and Python versions. Run from this repository with Python 3.12, npm and Node 22.12+ available.

```sh
python scripts/dependencies.py prepare ../weatherprism-inputs
python scripts/dependencies.py verify ../weatherprism-inputs
```

Use a new dedicated directory. npm ci recreates node_modules there. The preparation step requests Preact 10, Vite 7, TypeScript 5, ECharts 6, Barlow, WeeWX 5.6.0 and timezone data as candidate inputs. Versions are resolved on the connected machine. It disables npm install scripts, creates a staging lock and local cache, requests binary wheels only, saves checksums and runs the offline checks. Transfer package.json, package-lock.json, npm-cache, wheels and checksums.json together from a trusted source. Exclude node_modules and npm debug logs. Run verify on the receiving machine. Use separate kits for different targets. A missing compatible wheel should stop preparation. Only the CLI help was locally verified. No package artifacts or dependency lock were fabricated.

Next prove the actual installer in disposable Linux with SQLite, validate manager bounds, ensure unit conversion and verify the HTTP publication and download workflows. Follow the [original integration plan](iteration-01.md) using the current ZIP name. Frontend stack migration, real long-term history, astronomy, localization, dynamic art, offline PWA and release licensing remain open.
