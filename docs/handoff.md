# Iteration 09 · Station configuration and media · 14 December 2026

WeatherPrism 0.9.0a1. Start with [station settings](station-settings.md), [sensor configuration](configuration.md), [offline behaviour](iteration-08.md) and the [roadmap](roadmap.md). The [Windows dependency setup](iteration-04.md) still applies. ConfigObj is supplied by WeeWX. No additional frontend dependencies.

The generator uses settings.py for the public preference projection and registry.py for sensor metadata. history.py validates before publication. frontend/app.js applies presentation settings while media.js owns image lifecycle. The synthetic preview and default skin intentionally leave media disabled.

## Reproduction and evidence

Run README build and test commands with the local Python dependencies. Run these additional checks from the repository root with Chrome and Playwright installed.

```powershell
python tests/wee_integration.py dist/weatherprism-0.9.0a1.zip
$env:INTERCEPT = "1"
node tests/browser.cjs
node tests/locale.cjs
node tests/pwa.cjs
node tests/media.cjs
```

- Passed 26 Python tests, including six ConfigObj fixture overlays, invalid configuration and public projection. JavaScript science, units and translation suites passed.
- WeeWX 5.6.0 on Windows with SQLite passed install, merged settings including nested Webcam, repeated reporting, conversion availability for 53 named channels in three unit systems and uninstall. Availability checks exercise finite conversion outputs, not physical calibration of all instruments.
- Chrome passed browser, localization, PWA and media tests using intercepted origins. Reviewed synthetic layout screenshots at 390, 768 and 1280 CSS pixels. Media tests use sample artwork, a placeholder icon and a two-frame GIF. The timer check waits for a new image response. Live provider caching, Safari and device testing remain open.
- Extension SHA-256 DDF656277C7FEAE92C36AE591D387B9152F484FA6549153496C6497CC5FEDF1D.

Iteration 10 should start with the disposable Linux installation matrix. The ZIP is the only extension format currently built. Native packages, upgrades, computed-only observations and MariaDB are unverified. Scene controls reserve the contract for iteration 15. No production renderer ships here.
