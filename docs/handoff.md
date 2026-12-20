# Maintainer guide

The version in [install.py](../install.py) drives the generator, browser and package builds. Keep the recent window bounded to seven days. Publish immutable data before switching the manifest. Preserve observation permissions, local-day semantics and compatibility with existing station overrides.

1. Follow [development setup](../CONTRIBUTING.md). Run `bash scripts/packages.sh`, `bash scripts/browser.sh` with Playwright available, and `actionlint`. Inspect the [demos](../README.md#try-it-locally) after rebuilding.
2. Follow [packaging and rollback](packages.md). Use one SOURCE_DATE_EPOCH for both builds, compare SHA256SUMS and test upgrades from the previous release in disposable stations. Review notices and the [changelog](../CHANGELOG.md).
3. Only a maintainer authorizes a tag or publication. The matching version tag triggers draft preparation. Verify all four attachments and their hashes before publishing. The experimental v1.0.0 tag is reserved. The first stable version is 1.1.0.

See the [manual](guide.md) for deployment limits, incomplete climate coverage, optional astronomy, recovery and profiling. Changes to previously published files cannot revoke copies held by visitors.
