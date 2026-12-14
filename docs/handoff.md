# Linux handoff · 14 December 2026 · 0.10.0a2

Stopped at maintainer request for quota conservation. Local engineering alpha, no release authorization. The Git repository is **/home/sarah/Documents/ChatGPT/WeatherPrism/WeatherPrism**. The parent is a separate uncommitted seed directory. Continue on main from the local commits after verified Windows baseline 6cbc77a. Historical notes below and iteration reports reflect earlier states. The [roadmap](roadmap.md) is a plan. This status supersedes its earlier packaging assumptions.

## Resume on AgentLab

Debian 13.8 as sarah, Python 3.13.5, Node 26.15.0, npm 12.2.3, Docker 29.10.2, Compose 5.8.1, dpkg-deb 1.22.22 and RPM 4.20.1. Existing .venv and node_modules are ready. For a fresh checkout use the first three setup commands plus npm ci. The transferred Windows and npm locks remain intact. Playwright 1.66.0 is installed separately on this VM. The suites used its chromium channel, independent of the installed Debian Chromium 156.

```sh
python3 -m venv .venv
. .venv/bin/activate
python -m pip install -r requirements-linux313.lock
npm ci --ignore-scripts
bash scripts/packages.sh
NODE_PATH=/usr/local/lib/node_modules bash scripts/browser.sh
python -m http.server 8080 --bind 127.0.0.1 --directory dist/preview
```

## Verified locally

* The build, 29 Python tests, JavaScript scientific and translation checks, TypeScript, Vite, 53 WeeWX conversion comparisons and ZIP install/report/uninstall passed. A clean git archive with fresh dependencies produced the same ZIP, DEB and binary RPM as repeated local builds. Use only the three files named by dist/SHA256SUMS. Old Windows artifacts are still in dist. [Recorded checksums](evidence/SHA256SUMS).
* Both native containers passed installation, upgrade, rollback, conflict checks, preservation of operator overrides and archive hashes, service-user reports with a custom binding and output, removal and Debian purge. The old a1 DEB needed a corrected test build. Two distinct scheduled simulator intervals passed on each final package. A separate local HTTP smoke check served simulator output. See [exact packages, limitations and commands](packages.md). Disposable containers and temporary lab images were removed. Rebuild before resuming.
* Browser, climate lens, locale, media, PWA and refresh suites passed. Main workflow used loopback HTTP. Other suites include intercepted origins and standalone HTML. Reviewed [desktop](evidence/telemetry-1280.png) and [phone](evidence/telemetry-390.png) Station captures. Availability now respects replay, interior gaps and missing values. Constant readings are descriptive only. See [station settings](station-settings.md).
* [Performance results and raw data](performance.md) cover four SQLite profiles and a small MariaDB profile. Cached source units, bounded PyMySQL reads, streamed yearly output, eliminated repeat shell copies and avoided heartbeat-only redraws. [Schema 3](current.md) is unchanged. The example reader was executed against the preview. Keep activation explicit, preserve the allowlists and use a single writer.

## Next work and known limits

1. Rebuild the recorded Dockerfiles from scratch. Provisioning was run interactively and the lifecycle harness used snapshots of those containers. Confirm systemd restart, SELinux, repository tooling and deployed HTTP policy on independent native VMs. Fedora 44 used the EL9 upstream RPM after el44 returned 404. Minimal images lacked syslog. Check reinstall after residual configuration, ZIP-to-ZIP upgrades and old installer conflicts. Never test on live data. The new copy_once default requires a first-run report to refresh restored or upgraded assets.
2. Run a longer refresh soak, low-memory hardware tests and larger MariaDB cases. Current timings include VM contention. Hardware fault classification and precise per-channel upstream provenance cannot be inferred from archive numbers alone. Computed-only XTypes remain unsupported.
3. Reconcile remaining internal reference material before visual accessibility and scene work. Firefox, Safari, physical devices, screen readers, remote GitHub Actions and publication remain unverified. Licensing and final art still require review. No push, upload or production station changes.

---

# Iterations 10 and 13 · Climate and packages · 14 December 2026

WeatherPrism 0.10.0a1. See [methods and archive contract](climate.md), [package and VM steps](packages.md), [station configuration](station-settings.md) and [previous checks](iteration-09.md). The [roadmap](roadmap.md) remains the backlog. This combined pass prioritizes climate exploration and basic packaging. Full integration qualification remains open.

## Local evidence

Windows, Node 26 and Python 3.14 with the isolated WeeWX runtime. Rebuild with `python scripts/release.py --formats zip deb rpm-source` after dependency setup. Then run `python -m unittest discover -s tests`, `npm test` and `python tests/wee_integration.py dist/weatherprism-0.10.0a1.zip`. For browser tests use the previous Playwright setup, INTERCEPT=1 and run browser.cjs, lens.cjs, locale.cjs, media.cjs and pwa.cjs under tests with Node.

- Passed 28 Python tests plus the JavaScript science, localization and climate checks. Includes calendar gap handling, 23/25-hour day weighting, leap dates, threshold boundaries, wind sector assignment and 30-year reference eligibility.
- Chrome passed the above suites with local fixtures. The lens test exercises the April 2024 outage, February leap day, degree base controls and archive drill-down. Captures in dist/lens-* cover 390, 768 and 1440 widths in both themes. These observations are synthetic.
- Installed the ZIP on a disposable WeeWX 5.6.0 SQLite station, regenerated, verified conversions and uninstalled. No live station touched.
- Verified DEB archive structure, control metadata and payload agreement with the RPM source tar. No installed Linux package tools here. WSL access was denied. Binary RPM, native package lifecycle, Linux CLI, systemd, GitHub Actions, MariaDB and upgrades remain untested. Do not equate archive checks with a successful OS installation. Licensing still pending.

Next use clean native VM snapshots. Confirm the full history rebuild cost, upgrade/rollback semantics and external publishing order. Derived-only XTypes, actual night-window indices, solar proxy estimates, provider-specific data and the final dynamic renderer remain outside this build. No change to public release authorization.
