# Iteration 08 · Basic PWA · 14 December 2026

Continue with the [internal roadmap](roadmap.md). It distinguishes plans from the verified alpha and records the separate documentation and artwork cycles.

WeatherPrism 0.8.0a1. See [iteration 07](iteration-07.md) for units and [iteration 04](iteration-04.md) for build setup. Icon generation uses Pillow from the WeeWX dependencies.

## Try it locally

Serve the contents of the preview ZIP or run `python -m http.server 8080 --bind 127.0.0.1 --directory dist/preview` after building. Open [the station](http://127.0.0.1:8080/). Use the browser installation menu or the footer button when offered. For phones and deployments use HTTPS, a dedicated station directory with a trailing slash and normal MIME types for JavaScript and webmanifest. Serve sw.js and data/current.json with revalidation. The standalone HTML remains a separate embedded demo.

Open the station online first. Once the service worker has activated and the observations have loaded, disconnect, reopen the station and try replay. Check the saved timestamp. Reconnect and press Latest to leave replay. A synthetic report stays fixed even when refreshed.

## Behaviour and limits

- Latest checks the publication every minute while visible and on return or reconnection. Refresh in the footer checks immediately. A request has a 15-second deadline. Hidden tabs, playback, preferences and pinned history suppress automatic replacement. No push, persistent background task or polling after closure.
- The service worker only handles exact shell URLs. Its cache changes with the compiled assets. Close old tabs after deployment to activate a waiting upgrade. Keep asset paths stable. The optional preview artwork, archive years, Climate data and raw downloads require connectivity.
- Cache Storage holds one assembled recent report per station directory, including up to seven days of observations. Network responses pass the usual assembly and validation before replacement. Reopening with no network uses that snapshot and labels its last observation in station time. Storage may be disabled or evicted. A failed first visit without a snapshot needs a connection.
- Intended for public station data. Previously published readings may survive server removal or access changes. Clear site data before reusing a device or station URL for different data. Site-wide clearing also removes preferences and other stations on the origin.

## Verification

Run README build and unit checks, then `python tests/wee_integration.py dist/weatherprism-0.8.0a1.zip`, `node tests/pwa.cjs`, `node tests/browser.cjs` and `node tests/locale.cjs` with Playwright and Chrome available. Set INTERCEPT=1 for the browser suite in restricted environments.

The PWA test serves fixtures on an intercepted HTTPS origin, activates the actual worker, removes routing and uses Chrome offline mode for a fresh tab. It uses synthetic data with demo mode disabled to exercise station behaviour. The worker lifecycle test separately simulates cache cleanup. Localhost traffic was restricted. Device installation prompts, Safari, deployed HTTP headers, Linux upgrades and live stations remain unverified.
