# Remaining work before 1.0

- **Production updates.** Compare archive timestamps, generator timings and local and served manifests on the affected minute station. Identify where the reported three-minute delay occurs and resolve any WeatherPrism defect. See [update diagnostics](performance.md#diagnosing-delayed-updates).
- **Final interface review.** Check chart contrast, keyboard focus, motion preferences and translated labels on the target phone, tablet and kiosk. Review calm wind, startup and return from background on iOS.
- **Release candidate.** Freeze the candidate commit and release notes. Run the existing regression workflow and verify upgrades from the previous packages on disposable installations. Rebuild with one timestamp and compare checksums across builds.
- **Maintainer approval.** Review the installation guide, compatibility limits, migration guidance, artwork attribution, third-party notices and draft workflow permissions. Approve the candidate before tagging. Review draft attachments against the approved checksums before publishing.
