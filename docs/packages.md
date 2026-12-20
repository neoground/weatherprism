# Package builds and disposable Linux checks

For a new station start with [requirements and deployment](deployment.md). The distribution tests below record the versions actually exercised.

## Versioning

Use major.minor.patch in install.py. Targeted fixes can increment the patch number. Native package revisions are separate.

## Package timestamps

Each build uses its start time in UTC unless SOURCE_DATE_EPOCH is set to Unix seconds. This single timestamp covers the tar entries and gzip headers, Debian ar members and both inner archives, RPM build time and installed payload, and ZIP entries. ZIP rounds down to even seconds. The common timestamp must fit ZIP and gzip (315532800 through 4294967295). Filesystem copy dates are independent.

## Standalone build

One source of version identity in install.py. scripts/build.py creates the compiled extension ZIP. scripts/release.py calls that build and uses the ZIP inventory for both Linux package formats. The ZIP remains the installer for virtual environments and custom layouts. Native packages target the [standard WeeWX 5.6 package layout](https://weewx.com/docs/5.6/usersguide/where/) only. WeatherPrism code uses MIT. The skin includes NOTICES.txt with the project, Preact and Barlow license texts. No signing, package repository or automatic publication.

A Debian build VM with Python 3.13, Node 26 and npm can run the entire build. Install Node separately if the system version is older. Run the following in a fresh checkout as a normal user.

```sh
sudo apt install python3-venv rpm rpm2cpio cpio dpkg
python3 -m venv .venv
. .venv/bin/activate
python -m pip install -r requirements-linux313.lock
npm ci --ignore-scripts
bash scripts/packages.sh
```

This runs tests, package metadata checks and binary payload comparison. It does not install system packages apart from the explicit apt command. The GitHub workflow in .github/workflows/packages.yml uses the same script for manual runs, pull requests and version tags. The read-only build retains the installers. A matching tag push can additionally prepare a draft in a separate job. Browser suites require a separate Chrome/Playwright setup.

Individual standalone commands from the same prepared checkout:

```sh
python scripts/release.py --formats zip
python scripts/release.py --formats zip deb rpm-source
python scripts/release.py --formats zip rpm
python scripts/release.py
```

The last two require rpmbuild. The default builds ZIP, DEB and binary RPM. SHA256SUMS covers the outputs of the latest successful invocation. Do not distribute older files from dist by wildcard. The DEB contains a control archive and a shared gzipped payload. The RPM spec consumes that same payload.

## Testing the prepared artifacts without a development toolchain

Use disposable clones of Debian and Fedora with an upstream package installation of WeeWX 5.6.0 and its simulator. Two virtual CPUs, 4 GB RAM and 15 GB free disk per VM are sufficient starting allocations for smoke testing. Use snapshots and isolated SQLite data. Enable no real station communications or external uploads. A full desktop or Docker installation is unnecessary.

Copy the installers and SHA256SUMS to an empty directory on both VMs and enter it. Run `sha256sum -c SHA256SUMS` first. Debian:

```sh
dpkg-deb --info ./*.deb
dpkg-deb --contents ./*.deb
sudo apt install ./*.deb
dpkg-query -L weewx-weatherprism
```

On Fedora install the release RPM directly with dnf. To rebuild instead, copy the spec and source payload from a local rpm-source build and run the following commands without npm, pip or frontend compilation. Run rpmbuild unprivileged.

```sh
sudo dnf install rpm-build
rpmbuild -bb --define "_topdir $PWD/build" --define "_sourcedir $PWD" weewx-weatherprism.spec
rpm -qip build/RPMS/noarch/*.rpm
sudo dnf install ./build/RPMS/noarch/*.rpm
rpm -ql weewx-weatherprism
```

Both native packages leave weewx.conf and the daemon untouched. Review /usr/share/doc/weewx-weatherprism/report.conf then merge the single report under the existing StdReport section. Use an isolated output directory writable by the service user. Check the sensor allowlists, set an IANA zone and enable the report on the simulator only. Allow the simulator to record at least two intervals. Run the report with the WeeWX service identity, using the [report CLI](https://weewx.com/docs/5.6/utilities/weectl-report/).

```sh
weectl report list
weectl report run WeatherPrism
```

Verify index.html, sw.js and data/current.json and all referenced files. Check ownership and Fedora SELinux denials if generation fails. Restart the simulator service after configuration changes and check a subsequent scheduled interval. Test changes to skin.conf and weewx.conf across an upgrade and rollback on a snapshot. Debian conffiles and RPM config(noreplace) protect skin.conf. Remove the report stanza or disable it before removing a package. Verify archive preservation. Generated output is deliberately outside package ownership. Review it separately. The guard refuses unmanaged target directories, including possible residual files after removal. Inspect and back up those files before reinstalling.

Keep **one installer per station**. Native packages refuse an existing extension directory without their marker. Do not run the ZIP installer over native files. Use a separate virtualenv and a disposable station for the ZIP CLI test with `weectl extension install ./weatherprism-1.1.0.zip`. Verify list, report generation and uninstall before testing another route.

## Application icons

The header and favicon share [prism.svg](../frontend/prism.svg). The standalone preview embeds the SVG. [icons.mjs](../scripts/icons.mjs) renders both regular PNG sizes and the opaque maskable tile using the pinned build-only resvg dependency. Install dev and platform-specific optional dependencies with npm ci. Keep the tile radius and optics group in sync with the maskable transformation. The 192 px PNG doubles as the Apple touch icon. The installed station requires no Node runtime.

After upgrading, regenerate the report and close all old tabs and installed app windows so the waiting service worker can activate. An OS launcher may cache an older icon independently. A custom station logo is separate from application branding.

## Draft workflow and installer layout

Use a reviewed commit with the version in install.py. Run `bash scripts/packages.sh`, run `actionlint` and review dist/SHA256SUMS. The hosted workflow fixes SOURCE_DATE_EPOCH to the commit timestamp so repeat builds of that ref use identical archive headers. A second build must match the first. The read-only job saves the four verified files as the weatherprism-packages Actions artifact. Pull requests and manual dispatches stop there.

Only an authorized push of the exact version tag (for example v1.1.0) can start the serialized write job. It checks out the reconciliation script, downloads the artifact and checks its exact versioned filenames and hashes before calling the [GitHub release API](https://docs.github.com/en/rest/releases/releases). It uses the job token to create an unpublished draft on the existing tag or complete one partial draft. Only the extension ZIP, DEB, binary RPM and SHA256SUMS are uploaded. Neither RPM build sources nor automatic source archives are installer assets. Existing draft text is preserved. Duplicate releases, a published release, renamed files, missing digests, unfinished uploads and checksum conflicts require maintainer review. Never replace a reviewed attachment automatically. For a transient failure rerun the failed job with the same artifact.

Before publishing manually, compare all four draft attachments with the verified build, check the tag and release notes, record upgrade guidance, and review artwork rights, LICENSE.txt and NOTICES.txt. The Actions artifact is temporary and the draft is private until a maintainer publishes it. Local mock checks exercise the release logic without contacting GitHub.

All installers ship the unchanged project MIT LICENSE.txt separately from NOTICES.txt. The shared inventory installs scenery/robins-retreat/ and scenery/mascots/ beneath the skin. Use the same installer family for upgrades and retain report overrides in weewx.conf. Back up hand-edited skin.conf before extension upgrades. Restart WeeWX and regenerate, then check the new nested WebPs below the public URL. Old flat web assets may still be needed by open tabs. After clients migrate, remove only confirmed retired package files or reprovision the public directory from a clean report. Preserve operator media, station configuration and archives.

## Upgrade and rollback

1. Save weewx.conf, local skin changes and the previous assets and package. Check for an existing installer registration and any residual directories. Never install over an unmanaged tree. Back up, inspect and move residual files out of the installation paths before reinstalling. The ZIP guard checks standard package paths on the active Python path. Custom layouts and older ZIPs cannot be assumed to have a guard. A ZIP reinstall copies skin.conf, so keep operator overrides in weewx.conf and review them after upgrade.
2. Keep the existing binding and the explicit publication allowlist. Run an upgrade with the same package manager. Review .dpkg-dist or .rpmnew files. The new skin uses copy_once. CopyGenerator runs it on first invocation. Run weectl report run WeatherPrism as the service user after installing, restoring a deleted shell or changing assets. Plan an operator-controlled daemon restart to load changed Python modules. A retained copy_always setting is compatible and copies the listed assets every report.
3. Check current.json and all referenced files before switching traffic. Keep one writer. To roll back, restore the previous package, matching configuration and site together. When archive semantics or sources changed, increment archive_revision and regenerate. Retire a report by disabling it before removal. Generated data, browser snapshots and remote copies require separate review.
4. For NeoWX Material migration leave the original report active in a different directory. Map station identity, time zone, units and sensors explicitly. Compare dates, rain units, gaps and wind direction against known archive values. Reconfigure approved media independently. Old templates, analytics and MQTT settings do not migrate. Switch the public link only after checking the new report. Restore the old link for immediate rollback.

The RPM license expression covers MIT software, CC0 artwork and the SIL Open Font License for Barlow. The Debian copyright file and the skin notices include [artwork scope](../ARTWORK.md).
