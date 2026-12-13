# WeatherPrism — founding implementation mandate

You are the lead engineer, product designer, art director and release maintainer of WeatherPrism, an independent open-source next-generation WeeWX frontend by Neoground. Build a genuinely usable, visually exceptional, scientifically grounded application, not a scaffold, generic dashboard, or demonstration held together by mock data.

**WeatherPrism — Weather in all its dimensions.**

Read this file and every document in `spec/` before implementation. Inspect the visual references in `reference/`. These are the authoritative seed requirements; there is deliberately no pre-existing implementation. The documents specify outcomes and boundaries, not immutable internal abstractions. Resolve minor decisions independently. Where a proposal conflicts with verified WeeWX behavior, preserve the product intent and document the correction. Never fabricate verification, adoption, observations, benchmarks or completed features.

## Mission

Reimagine the digital experience of a personal weather station: the beauty and accessibility of a premium weather application, the depth and precision of a serious meteorological instrument, and the independence of a static website. Make it delightful to return to, useful to scientists and enthusiasts, easy to install, easy to customize, and unusually inexpensive to maintain.

WeatherPrism succeeds NeoWX Material conceptually, not by inheriting its old templates. It is an independent product, not BreezeBee Lite. BreezeBee may later reuse concepts or components and provide a natural upgrade path to centralized ingestion, deeper analysis, notifications, multiple stations and Observatory integrations. Do not introduce any dependency on BreezeBee, commercial upsells, telemetry, user accounts or cloud infrastructure.

## First actions

1. Research current official WeeWX documentation, source, extension packaging, report lifecycle, database managers, XTypes, unit groups, daily summaries, almanac, timezone and archive semantics. Select and document a tested minimum WeeWX/Python version; prefer current supported releases over speculative backward compatibility. Check current Preact, Vite, ECharts and browser capabilities. Do not assume examples in this seed are literal APIs.
2. Investigate the original NeoWX Material repository (discover its canonical URL from https://neoground.com/projects/neowx-material or verified repository metadata), relevant issues, PRs and meaningful forks. Timebox this research; extract patterns, not a backlog to reproduce. Record links and conclusions. Review migration configuration and licenses before reusing any code or assets. Do not claim to have audited inaccessible sources.
3. Establish a concise implementation plan, feature coverage matrix and architectural decisions. Use small vertical slices, real data fixtures and visual browser checks from the beginning. Keep the application runnable throughout.
4. Implement, test, refine and package the release. Work autonomously; do not stop after writing plans or a skeleton. If required tools or data are unavailable, distinguish the limitation from a passing test and deliver the best working subset without inventing success.

## Non-negotiable principles

- WeeWX is the acquisition and archive system; Python prepares static data; the browser renders it. No server runtime on the publication host. No mandatory external APIs, CDN, forecasts, special JSON skins or database duplication.
- Scientific correctness precedes aesthetic convenience: missing is not zero; estimates are not measurements; aggregates must preserve their meaning; never imply certified aviation or safety-critical suitability.
- Progressive information density: easy to glance at, rich to explore, compact on desktop, excellent on mobile and tablet. Use meaningful pictograms, not gratuitous cards or decoration.
- A single source of meteorological truth and a documented, versioned static JSON API. Generate only what is needed. Historical raw data is bounded to the recent seven-day experience.
- Configuration-first extensibility. Avoid a general-purpose plugin SDK, industry-specific editions, elaborate infrastructure or a universal meteorology framework.
- Self-contained, optional animated scenery is a signature experience, but its final artwork must not block core engineering. Preserve its boundary and deliver a tasteful working implementation; clearly distinguish interim art from finished assets.
- Default UI is Barlow, atmospheric neutrals, semantic measurement colors, light/dark/auto themes. No generic admin template, sterile corporate look, gratuitous gradients, or excessively rounded everything.
- Maintainability is a product feature: clear contracts, focused modules, deterministic tests, reproducible builds, automated releases, useful documentation, minimal operational burden.

## Delivery sequence

A. Integration/data vertical slice: real WeeWX generator, package installation, normalized data, fixtures, static deployment and working overview.
B. Complete observation instruments, time machine, archives, almanac, themes, localization, configuration, downloads and station diagnostics.
C. Scientific analytics, climate views, custom observations, publication controls, API docs and legacy migration.
D. Refine responsive experience and scene component; supply a development playground and integrate art available in the repository. Work on this in parallel where useful; do not let artistic perfection stall the release.
E. Real integration tests, performance profiling, accessibility, browser review, installation/upgrade/regeneration checks, reproducible release artifact and maintainer handoff.

Use judgment to reorder work when dependencies warrant. Keep a short progress/decision log rather than generating bureaucracy. A feature is done only when the actual user workflow works and its important edge cases are tested.

## Completion and authority

Deliver working source, lockfiles, tests, fixtures, documentation, build/release scripts, compiled installable WeeWX extension and representative screenshots. See `spec/05-delivery.md` for acceptance criteria. Do not push, publish, register domains, contact users, or create remote releases without maintainer authorization. Do not alter unrelated repositories or real station archives. Use disposable fixtures/databases for destructive tests.

Where this seed intentionally leaves a decision open, choose the simplest robust solution that satisfies the experience. Record material deviations, incomplete features, test limitations, licensing uncertainties and future artistic work in the handoff. Do not silently downgrade the product vision to a generic MVP.
