# Performance and update diagnostics

## Minute reports

On Debian 13 with Python 3.13, WeeWX 5.6.0 and SQLite, the 1.1.0 workload took 0.900 seconds for initial publication and 0.191 seconds for unchanged regeneration. Three consecutive updates took 199, 203 and 200 ms. Peak process memory reached about 44 MiB. Updates wrote three or four JSON files. [Raw measurements](evidence/sqlite-1.1.0.jsonl)

The synthetic station has 16 days of one-minute intervals, ten channels, an extended almanac, a two-day outage and intermittent missing readings. Each append supplies only temperature. These measurements include local generation and exclude network transfer and time waiting for the WeeWX report thread.

The 1.1.0 browser bundle was 508,314 bytes of JavaScript and 168,348 bytes of CSS before HTTP compression. On Chromium the synthetic refresh test performed 60 unchanged refreshes after startup without fetching another recent block or replacing workspace children. These are local results. Station media, history and network latency vary.

The matched comparison walks the selected daily rows and earlier daily rows once, keeping a lookup of at most 366 dates. It requests no additional files. On Node.js 26 a 25-year synthetic series with one incomplete day per year took about 1.08 ms per comparison (median of 101 calls). This times the matching function alone.

## Larger workloads

Debian 13 x86-64, Python 3.13.5, WeeWX 5.6.0 and SQLite 3.46.1. The [26 raw phase measurements](evidence/sqlite-0.22.0.jsonl) cover local generation on disposable stations. These are individual runs. The first profiles overlapped package building and browser checks, so CPU and elapsed times differ. Use these as workload examples rather than a version comparison or a Raspberry Pi prediction.

| Archive interval | Years | Channels | Initial s | Unchanged s | Append s | Append CPU s | Rebuild s | Peak MiB | Append written KiB | Recent gzip KiB |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| 10 | 1 | 10 | 1.148 | 0.029 | 0.028 | 0.028 | 0.813 | 35.4 | 237.0 | 6.7 |
| 1 | 1 | 150 | 27.025 | 2.059 | 1.974 | 1.269 | 25.146 | 84.0 | 1337.0 | 59.6 |
| 5 | 10 | 50 | 21.45 | 0.118 | 0.192 | 0.118 | 21.316 | 39.5 | 317.5 | 14.0 |
| 10 | 25 | 10 | 18.646 | 0.033 | 0.039 | 0.039 | 15.742 | 37.7 | 239.8 | 7.8 |

Each unchanged run wrote the heartbeat manifest only. Each append above changed four files. The gzip column estimates a full recent data fetch including the manifest, excluding the application shell, year files and artwork. Repeated probe values compress unusually well. The sparse append and injected outage reduce work. Only six scalar sensors and wind direction contribute history, even in the 150-channel case. The rebuild changes a reading 30 days back and increments archive_revision.

Reproduce from a built checkout in the [Linux environment](packages.md#standalone-build). Browser commands use the existing Playwright setup.

```sh
bash scripts/benchmark.sh
python tests/bench.py 1 1 10 --stream --sky
python tests/bench.py 1 1 10 --stream
node tests/minute.cjs
node tests/refresh.cjs
```

The report now retains a projection of permitted historical inputs from the seven-day replay query until aggregation finishes. Earlier rows still come from the manager. Recent corrections and overlap handling remain active. Repeated conversions share up to 4096 entries per run. A process cache holds up to 12000 geometric positions keyed by timestamp and coordinates. Separate command-line invocations cannot reuse that cache. The daily format is unchanged from 0.20.0.

Earlier [Linux runs](evidence/linux.jsonl) and [database comparisons](evidence/comparison.jsonl) include MariaDB. They document earlier workloads and do not qualify a current MariaDB deployment.

## Diagnosing delayed updates

For minute archives keep publish_minutes at 0, leave report_timing unset and use refresh_seconds = 60. Restart WeeWX after updating the package so Python and copy_once assets reload. Reload an open PWA to pick up the new client. On a visible live view, a late report can trigger up to three extra checks per timestamp, 10, 15 and 20 seconds apart, while the expected retry age stays below 120 seconds. Historical selection still pauses polling.

Compare the last chunk's last timestamp in local data/current.json with the latest archive end. WeeWX debug output includes “WeatherPrism published archive stamp” and elapsed generator seconds. A missing stamp or a long wait before a fast generator runs calls for checking archive arrival, report scheduling and other report jobs. If local publication is timely, compare the served manifest with the local file and check transfer or HTTP cache lag. generatedAt is sampled near the start of generation.

### Generator timings

Reports taking at least 15 seconds log a warning with elapsed times for recent records, astronomy, assets, history and publication. Faster runs record the same breakdown at debug level. This measures the generator itself. Scheduling delays, other reports, remote transfer and browser polling are outside that timer.

Within one WeeWX process, daily sky calculations are reused by local date, time zone and coordinates. Recent aggregate rows are checked after overlap filtering. Only identical accepted inputs under the same output root and archive definition can reuse a daily summary. Raw records are still queried every run so recent edits remain visible. Restarting clears these bounded caches. Run the benchmark after building dist/preview.

For a recurring three-minute gap, compare the local manifest timestamp and the HTTP copy over several archive cycles. With WeeWX debug enabled the per-phase times show whether WeatherPrism was invoked every minute. Check the WeeWX log for “Launch of report thread aborted: existing report thread still running”. WeeWX 5.6 skips starting a new report thread while the preceding one is active, including time spent in other skins and upload generators. Check the report schedule and uploader interval if local files advance sooner than the website. The browser keeps a fixed poll interval across successful renders.
