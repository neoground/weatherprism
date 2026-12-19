# Performance and update diagnostics

## 0.22.0 measurements · 17 December 2026

AgentLab, Debian 13 x86-64, Python 3.13.5, WeeWX 5.6.0 and SQLite 3.46.1. The [26 raw phase measurements](evidence/sqlite-0.22.0.jsonl) cover local generation on disposable stations. These are individual runs. The first profiles overlapped package building and browser checks, so CPU and elapsed times differ. Use these as workload examples rather than a version comparison or a Raspberry Pi prediction.

| Archive interval | Years | Channels | Initial s | Unchanged s | Append s | Append CPU s | Rebuild s | Peak MiB | Append written KiB | Recent gzip KiB |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| 10 | 1 | 10 | 1.148 | 0.029 | 0.028 | 0.028 | 0.813 | 35.4 | 237.0 | 6.7 |
| 1 | 1 | 150 | 27.025 | 2.059 | 1.974 | 1.269 | 25.146 | 84.0 | 1337.0 | 59.6 |
| 5 | 10 | 50 | 21.45 | 0.118 | 0.192 | 0.118 | 21.316 | 39.5 | 317.5 | 14.0 |
| 10 | 25 | 10 | 18.646 | 0.033 | 0.039 | 0.039 | 15.742 | 37.7 | 239.8 | 7.8 |

Each unchanged run wrote the heartbeat manifest only. Each append above changed four files. The gzip column estimates a full recent data fetch including the manifest, excluding the application shell, year files and artwork. Repeated probe values compress unusually well. The sparse append and injected outage reduce work. Only six scalar sensors and wind direction contribute history, even in the 150-channel case. The rebuild changes a reading 30 days back and increments archive_revision.

The 16-day minute fixture with ten channels produced median append times of **0.156 s** without astronomy and **0.300 s** with extended astronomy (PyEphem 4.2.1). Each median covers three consecutive appends in a warm process. For stream rows the years argument is ignored. Prefer these figures for a small station with frequent reports. See [minute update diagnostics](#diagnosing-delayed-updates) if readings arrive late.

In Chromium, the existing minute replay check expanded the ten-minute fixture, selected seven days at 1440 × 960 and measured a median 50.4 ms for eight slider movements through synchronous layout with reduced motion. The separate loopback refresh check reached the slider in 441 ms. Sixty back-to-back unchanged refreshes transferred 2,322,840 body bytes in 2.17 seconds with no extra block requests or workspace mutations. These runs measure interaction and caching separately. They do not measure mobile frame rate, network latency or prolonged kiosk memory use.

Reproduce from a built checkout in the [Linux environment](packages.md#standalone-build). Browser commands use the existing Playwright setup.

```sh
bash scripts/benchmark.sh
python tests/bench.py 1 1 10 --stream --sky
python tests/bench.py 1 1 10 --stream
node tests/minute.cjs
node tests/refresh.cjs
```

## Historical baseline · 14 December 2026

AgentLab, Debian 13.8 x86-64, two virtual CPUs reporting Intel i5-6600K, 7.7 GiB RAM and virtual disk. CPython 3.13.5, WeeWX 5.6.0, SQLite 3.46.1 and a separate Debian container with MariaDB 11.8.9 and PyMySQL. MariaDB used libaio after io_uring was denied. The VM also ran interactive tools and sometimes other tests. These are individual runs with variable contention. Use CPU time to help interpret wall time. Neither ARM performance nor production throughput can be inferred.

Activate the [Linux environment](handoff.md), then run `bash scripts/benchmark.sh > dist/sqlite.jsonl`. For an individual case use `python tests/bench.py 5 10 50` (minutes, years, columns). Run `bash tests/linux/maria.sh prism-debian` for the database container. See [provisioning](packages.md). These are selected combinations. The full Cartesian product, especially 25 years of 150 one-minute channels, is intentionally outside this run.

The benchmark invokes the real WeatherPrism.run method with a real WeeWX Manager and a minimal report context. Timing covers both data paths, conversion, aggregation, serialization, hashing and local publication. Excludes station startup, fixture population, optional astronomy, daily summary maintenance, shell copies, network and analysis of output sizes. The synthetic period ends at Unix 1791720000, using 365 elapsed days per year in Europe/Berlin. Each 997th interval is absent, plus a two-day outage. Radiation periodically drops out. Additional raw temperature probes appear halfway through the series. They have identical synthetic readings and compress unusually well. Only six scalar observations and wind direction contribute history. The append supplies a single temperature with other values missing. Correction changes an older temperature to 42 °C, bumps archive_revision and checks the regenerated high.

### Historical results

[Raw measurements](evidence/linux.jsonl) include seconds of process CPU, wall seconds, Linux VmHWM in KiB reset before each phase using /proc/self/clear_refs, separate setup high-water mark, total published JSON bytes, changed file count and bytes, and per-file gzip level 6 estimates of current plus recent. Peak is the complete Python process, including retained allocations. Database server resources are excluded. Writes count new or mtime-changed output files, excluding deletions and temporary files. Each row below shows wall seconds and the largest phase RSS.

| Backend | Minutes | Years | Channels | Initial | Unchanged | Append | Correction | Peak KiB |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| SQLite | 10 | 1 | 10 | 1.179 | 0.042 | 0.033 | 0.941 | 35,612 |
| SQLite | 1 | 1 | 150 | 31.065 | 2.457 | 1.144 | 17.848 | 85,572 |
| SQLite | 5 | 10 | 50 | 44.076 | 0.223 | 0.222 | 27.630 | 39,420 |
| SQLite | 10 | 25 | 10 | 18.239 | 0.032 | 0.029 | 17.390 | 35,992 |
| MariaDB | 10 | 1 | 10 | 2.624 | 0.078 | 0.203 | 2.340 | 38,508 |

Each unchanged run rewrote only the heartbeat manifest. Each append wrote four files including the affected year and two rolling-window blocks. The wide station wrote 1,360,209 bytes on append and 26,241 unchanged. Its complete JSON tree measured 5,830,636 bytes after append. The 25-year station reached 7,142,081 bytes. The browser does not need the historical files for Overview. A publisher syncing whole changed files has a different transfer cost from a polling visitor. Prefer host compression and avoid mirroring unchanged files. Climate still loads all available years. Wide stations merit further investigation of recent data, especially with less compressible readings.

## Decisions from profiling

* `python -m cProfile -o dist/report.prof tests/bench.py 10 1 10` showed 664,828 conversion calls over four phases. Reuse the WeeWX source unit and group per field and usUnits within one report. Continue passing each value to WeeWX conversion. The short first-build CPU fell from 1.114 to 0.712 seconds. The integration suite compares both paths in three systems across 53 fields. The [comparison file](evidence/comparison.jsonl) contains four baseline SQLite phases, four after caching, then four MariaDB phases before query paging. Early SQLite peaks include setup and cannot isolate generation.
* Serialize chronological daily records one year at a time. Prior 25-year readings above 250,000 KiB included fixture/process startup. Those figures cannot establish a saving from streaming. The revised method isolates the phase high-water mark. Buffered PyMySQL results warranted splitting historical queries at elapsed seven-day boundaries. First-phase RSS dropped from 62,500 to 37,652 KiB on the small MariaDB case. Wall time increased from 1.698 to 2.624 seconds under changing host load. This is a memory tradeoff. SQLite retains its single streaming query. Keep exclusive lower and inclusive upper bounds and one continuous daily reducer across batches.
* With StdReportEngine(first_run=False), copy_always rewrote ten unchanged files totaling 374,912 bytes. The new copy_once default left all ten untouched. The integration suite asserts this. See [upgrade implications](packages.md).
* Run `BROWSER=chromium node tests/refresh.cjs` with Playwright available. On loopback, the synthetic preview including artwork reached a visible slider in 459 ms, with 4,374,497 response-body bytes by then. Vite reported 50.93 kB gzip JavaScript and 97.97 kB gzip CSS including fonts. The preview illustration is excluded from installation. Sixty accelerated manual refreshes changing only the heartbeat used 575,100 more body bytes, eight initial block requests and zero additional blocks. Workspace mutations fell from 60 to zero. The final run took 4.14 s and JS heap samples were 7.0 and 9.2 MB. Heap samples without forced collection do not prove leak freedom. The harness disables service workers. The separate PWA suite tests cache recovery, hidden tabs and replay races. A multi-hour soak, browser profiling of the 150-channel case and low-memory physical hardware remain open.

## Minute replay · 0.12.0

After building, run `NODE_PATH=/usr/local/lib/node_modules node tests/minute.cjs` on AgentLab. The synthetic week repeats ten-minute samples at minute resolution, adds temperature oscillation and one rain event, and excludes sky data. Chromium at 1440 × 960 with reduced motion measured eight slider events including forced layout, excluding paint. SVG descendants fell from 22,455 to 329. The initial 0.11.1 probe reported 505 ms per step (upper middle sample), compared with a 31 ms median in a 0.12.0 run. Treat this as a local indication, not a device guarantee. The script also checks all three rain hover targets.

## 0.21.0 minute updates, 17 December 2026

Run `python tests/bench.py 1 1 10 --stream` and repeat with `--sky` for the extended almanac. Stream mode replaces the requested year count with 16 days and the correction phase with two further appends. This short SQLite check uses the same gaps and sparse append as above. Results are medians of three successive one-minute appends in a single process after initial generation and unchanged regeneration.

| AgentLab wall time | 0.20.0 | 0.21.0 |
|---|---:|---:|
| Without astronomy | 205 ms | 152 ms |
| Extended almanac | 661 ms | 277 ms |

Combined SHA-256 digests of the published JSON matched at every phase for each configuration with the generation clock fixed. The previous generator was also below one second here. This does not establish a cause for two-minute production updates.

The report now retains a projection of permitted historical inputs from the seven-day replay query until aggregation finishes. Earlier rows still come from the manager. Recent corrections and overlap handling remain active. Repeated conversions share up to 4096 entries per run. A process cache holds up to 12000 geometric positions keyed by timestamp and coordinates. Separate command-line invocations cannot reuse that cache. The daily format is unchanged from 0.20.0.

### Diagnosing delayed updates

For minute archives keep publish_minutes at 0, leave report_timing unset and use refresh_seconds = 60. Restart WeeWX after updating the package so Python and copy_once assets reload. Reload an open PWA to pick up the new client. On a visible live view, a late report can trigger up to three extra checks per timestamp, 10, 15 and 20 seconds apart, while the expected retry age stays below 120 seconds. Historical selection still pauses polling.

Compare the last chunk's last timestamp in local data/current.json with the latest archive end. WeeWX debug output includes “WeatherPrism published archive stamp” and elapsed generator seconds. A missing stamp or a long wait before a fast generator runs calls for checking archive arrival, report scheduling and other report jobs. If local publication is timely, compare the served manifest with the local file and check transfer or HTTP cache lag. generatedAt is sampled near the start of generation.

### 0.29.1 maintenance

Reports taking at least 15 seconds log a warning with elapsed times for recent records, astronomy, assets, history and publication. Faster runs record the same breakdown at debug level. This measures the generator itself. Scheduling delays, other reports, remote transfer and browser polling are outside that timer.

Within one WeeWX process, daily sky calculations are reused by local date, time zone and coordinates. Recent aggregate rows are checked after overlap filtering. Only identical accepted inputs under the same output root and archive definition can reuse a daily summary. Raw records are still queried every run so recent edits remain visible. Restarting clears these bounded caches. Run the benchmark after building dist/preview.

For a recurring three-minute gap, compare the local manifest timestamp and the HTTP copy over several archive cycles. With WeeWX debug enabled the per-phase times show whether WeatherPrism was invoked every minute. Check the WeeWX log for “Launch of report thread aborted: existing report thread still running”. WeeWX 5.6 skips starting a new report thread while the preceding one is active, including time spent in other skins and upload generators. Check the report schedule and uploader interval if local files advance sooner than the website. In 0.30.0 the browser keeps a fixed poll interval across successful renders.
