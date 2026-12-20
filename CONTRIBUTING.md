# Contributing to WeatherPrism

[Open an issue](https://github.com/neoground/weatherprism/issues/new/choose) for a bug, installation problem or feature idea. Tell us what you expected and how to reproduce it. For scientific questions include units, interval lengths and the expected calculation. For security concerns use [private reporting](SECURITY.md).

## Run the application

Follow the [Linux setup](README.md#try-it-locally). Work with the generated Wetterau station or small synthetic records in fixtures and tests. Never commit a real station archive, unedited configuration, credentials or private photos. Inspect diagnostics, URLs and screenshots for names, coordinates and host details before sharing.

From the repository root with the virtual environment active, run the checks relevant to your change.

```sh
python scripts/build.py
python -m unittest discover -s tests
npm test
npm run lab
```

The build runs TypeScript checks and Vite and creates the ZIP used by the package tests. For browser work, provide Playwright and its Chromium channel to Node (set NODE_PATH for an external installation). Run `bash scripts/browser.sh`, or a focused check such as `node tests/lens.cjs`. Run `node tests/demos.cjs` after building both demos. To refresh the README images, use `node scripts/screenshots.cjs` with ImageMagick’s convert command and WebP support. Inspect the results before committing. For native packages see [release checks](docs/packages.md).

## Making a change

- Keep acquisition in WeeWX and the site static. Avoid new runtime dependencies. Respect publication allowlists even for optional channels.
- Document changes to units, missing data, interval boundaries and statistical assumptions. Include a numerical regression example for a corrected result. See [climate methods](docs/climate.md).
- For a sensor, start with the [observation guide](docs/observation-discovery.md). Keep the registry and generated reference synchronized with `python scripts/sensor_reference.py`.
- For a [translation](docs/localization.md), preserve placeholders and check narrow layouts, date formats and units in context. For an instrument, include screenshots in both themes and check reduced motion and keyboard behavior.
- For [scenery](docs/scene-authoring.md), include small distributable derivatives, location mappings and preparation instructions. Describe sources, AI assistance, permissions and licenses. Keep full-resolution masters out of Git. Read [artwork scope](ARTWORK.md) before contributing visuals. Identify third-party terms explicitly.

Submit a focused pull request with the problem, solution, tests run and any limits. Update the [manual](docs/guide.md) alongside behavior changes. Leave generated installers and release tags to maintainers.
