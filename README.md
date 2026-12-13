# WeatherPrism

**Weather in all its dimensions.** A self-hosted station frontend by Neoground.

Iteration 01 · Foundation · 0.1.0a1 · Local engineering preview

Follow one archive interval from a synthetic Wetterau station to a responsive overview. Inspect the JSON, toggle Robin’s Retreat and compare the same station time across browser time zones. The image is static concept art. No live station connection is required for this exercise.

## Run locally

From the repository root with Python 3.12, using the local interpreter name for your machine:

```sh
python scripts/build.py
python -m unittest discover -s tests -v
python -m http.server 8080 --bind 127.0.0.1 --directory dist/preview
```

Open [the preview](http://127.0.0.1:8080/). Use HTTP because the browser fetches modules and data. Edit [the fixture](fixtures/autumn.json) in canonical units, rebuild and reload. The station ZIP in dist is experimental and disabled by default. Keep it off live systems until integration passes.

## Continue development

Read [AGENTS.md](AGENTS.md), the five [specifications](spec/), and [art notes](reference/README.md). Then start with [the handoff](docs/handoff.md), [research and decisions](docs/decisions.md) and [the data contract](docs/current.md). The original introduction is preserved in [the founding README](docs/founding-readme.md). The kickoff prompt describes the eventual product.

Keep contributions local. Add a fixture and a failure case when changing measurement semantics. Review generated files for private fields. Licensing remains pending. Observations are informational and unsuitable for safety-critical decisions.

