# Package builds and disposable Linux checks

For a new station start with [requirements and deployment](deployment.md). The distribution tests below record the versions actually exercised.

## Versioning

Starting with 0.11.0, advance the middle number for each iteration and reset the last number to zero. Use plain numeric versions without alpha suffixes. For example, 0.18.0 advances directly to 0.19.0 regardless of scope. The release builder rejects a nonzero patch component or suffix. The native packaging revision is separate. This does not authorize publication. Check [0.11.0 digests](evidence/SHA256SUMS-0.11.0) before upgrade comparisons. Older examples below retain their original artifact names.

## Package timestamps from 0.11.1

Each build uses its start time in UTC unless SOURCE_DATE_EPOCH is set to Unix seconds. This single timestamp covers the tar entries and gzip headers, Debian ar members and both inner archives, RPM build time and installed payload, and ZIP entries. ZIP rounds down to even seconds. The common timestamp must fit ZIP and gzip (315532800 through 4294967295). Filesystem copy dates are independent.

To reproduce the [0.11.1 packages](evidence/SHA256SUMS-0.11.1) with the same toolchain, run `SOURCE_DATE_EPOCH=1797284225 bash scripts/packages.sh`. The package check inspects internal timestamps. CI shares one epoch across both builds. A normal later build will have different hashes.

## Standalone build

One source of version identity in install.py. scripts/build.py creates the compiled extension ZIP. scripts/release.py calls that build and uses the ZIP inventory for both Linux package formats. The ZIP remains the installer for virtual environments and custom layouts. Native packages target the [standard WeeWX 5.6 package layout](https://weewx.com/docs/5.6/usersguide/where/) only. All three are local engineering builds. WeatherPrism code uses MIT. The skin includes NOTICES.txt with the project, Preact and Barlow license texts. No signing, package repository or automatic publication.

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

The last two require rpmbuild. The default builds ZIP, DEB and binary RPM. SHA256SUMS covers the outputs of the latest successful invocation. Do not distribute older files from dist by wildcard. Linux package versions sort the prerelease before the stable version. The DEB contains a control archive and a shared gzipped payload. The RPM spec consumes that same payload.

## Testing the prepared artifacts without a development toolchain

Use disposable clones of Debian and Fedora with an upstream package installation of WeeWX 5.6.0 and its simulator. Two virtual CPUs, 4 GB RAM and 15 GB free disk per VM are sufficient starting allocations for smoke testing. Use snapshots and isolated SQLite data. Enable no real station communications or external uploads. A full desktop or Docker installation is unnecessary.

Extract the local kit to an empty directory on both VMs and enter it. Run `sha256sum -c SHA256SUMS` first. Debian:

```sh
dpkg-deb --info ./*.deb
dpkg-deb --contents ./*.deb
sudo apt install ./*.deb
dpkg-query -L weewx-weatherprism
```

Fedora can turn the supplied source payload and spec into the binary RPM without npm, pip or frontend compilation. Run rpmbuild unprivileged.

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

Keep **one installer per station**. Native packages refuse an existing extension directory without their marker. Do not run the ZIP installer over native files. Use a separate virtualenv and a disposable station for the ZIP CLI test with `weectl extension install ./weatherprism-0.28.0.zip`. Verify list, report generation and uninstall before testing another route.

For interactive follow-up open a project session with shell access to a disposable clone, or provide VM console outputs and redacted service logs. No password, private key or public port is needed. Record OS version, package versions, service identity, command status, timestamps and any errors. Keep production configuration and real archive files private.

## Linux checks on AgentLab, 14 December 2026

The [Debian instructions](https://weewx.com/docs/5.6/quickstarts/debian/), [RPM instructions](https://weewx.com/docs/5.6/quickstarts/redhat/) and [paths](https://weewx.com/docs/5.6/usersguide/where/) were checked against installed packages. Debian 13 used weewx 5.6.0-3. Fedora 44 used weewx-5.6.0-2.el9.noarch from the upstream EL9 directory. The generic repo expanded to el44 and returned 404. This is specific Fedora interoperability evidence, without a claim of upstream Fedora 44 support. Both installations used signed upstream repositories, /usr/bin/weectl, /usr/share/weewx, /etc/weewx/weewx.conf, /etc/weewx/bin/user, /etc/weewx/skins and /var/www/html/weewx. The user and skin parent directories were owned by weewx:weewx with setgid. Resolve the name, never assume a numeric UID. The package-owned leaf directories use 0755 and files 0644. The service needs read access there and write access at HTML_ROOT and the archive.

WeeWX 5.6.0 is the tested floor. Python 3.13 is the tested Linux build reference. Package metadata allows Python 3.10+, with earlier runtimes than 3.13 unqualified. The DEB needs tzdata, Python and WeeWX, and recommends python3-ephem. The RPM has matching runtime requirements and recommends python3dist(ephem). Verify repository availability for optional astronomy before enabling it. Both version comparators placed 0.10.0~a2 before 0.10.0. No automatic install scripts restart the daemon or merge station settings.

### Disposable lab

Run from the repository root with Docker available. The Dockerfiles capture the provisioning commands used interactively. They require the specified upstream builds still to be available. The smoke tests operate only inside a new container without networking. Run the scripts with Bash.

```sh
docker build -t prism-debian -f tests/linux/Debian tests/linux
docker build -t prism-fedora -f tests/linux/Fedora tests/linux
deb=dist/weewx-weatherprism_0.10.0~a2-1_all.deb
rpm=dist/weewx-weatherprism-0.10.0~a2-1.noarch.rpm
zip=dist/weatherprism-0.10.0a2.zip
bash tests/linux/scheduled.sh prism-debian "$deb"
bash tests/linux/scheduled.sh prism-fedora "$rpm"
bash tests/linux/maria.sh prism-debian
bash tests/linux/zip.sh "$zip"
```

For upgrades supply the previous package as argument three to native.sh. The original a1 DEB lacks leaf directories and fails on a clean dpkg install. Rebuild a test predecessor from the original a1 ZIP using the corrected writer. Keep this local test fixture out of releases. The original a1 RPM also worked. The following variant regenerates both predecessor packages from the old ZIP.

```sh
python - <<'PY'
from scripts import release as r
r.ZIP = r.OUT / 'weatherprism-0.10.0a1.zip'
r.NATIVE = '0.10.0~a1'
files = r.inventory()
r.OUT /= 'upgrade'
r.OUT.mkdir(exist_ok=True)
r.deb(files)
r.rpm(files, True)
PY
bash tests/linux/native.sh deb prism-debian dist/upgrade/*a1*.deb "$deb" "$zip"
bash tests/linux/native.sh rpm prism-fedora dist/upgrade/*a1*.rpm "$rpm" "$zip"
```

Native checks exercised a conflicting directory, install, edited skin.conf, upgrade with the local version retained, actual ZIP rejection, weectl reports as weewx with a separate lab binding and museum output path, digest verification as nobody, downgrade and re-upgrade, removal and archive checksums. Debian removal kept the conffile, purge removed it. RPM saved the changed file as .rpmsave and staged new defaults as .rpmnew on upgrade. Both preserved operator.css and published data. The simulator tests separately install the current package directly and check two distinct publication times. Minimal containers lacked a syslog socket. Logging errors were visible, so success checks read generated files instead of trusting CLI exit alone. The verification used dpkg and rpm for the local artifacts. APT and DNF installed WeeWX itself.

### Upgrade and rollback

1. Save weewx.conf, local skin changes and the previous assets and package. Check for an existing installer registration and any residual directories. Never install over an unmanaged tree. Back up, inspect and move residual files out of the installation paths before reinstalling. The ZIP guard checks standard package paths on the active Python path. Custom layouts and older ZIPs cannot be assumed to have a guard. A ZIP reinstall copies skin.conf, so keep operator overrides in weewx.conf and review them after upgrade.
2. Keep the existing binding and the explicit publication allowlist. Run an upgrade with the same package manager. Review .dpkg-dist or .rpmnew files. The new skin uses copy_once. CopyGenerator runs it on first invocation. Run weectl report run WeatherPrism as the service user after installing, restoring a deleted shell or changing assets. Plan an operator-controlled daemon restart to load changed Python modules. A retained copy_always setting is compatible and still copies ten assets every report.
3. Check current.json and all referenced files before switching traffic. Keep one writer. To roll back, restore the previous package, matching configuration and site together. When archive semantics or sources changed, increment archive_revision and regenerate. Retire a report by disabling it before removal. Generated data, browser snapshots and remote copies require separate review.
4. For NeoWX Material migration leave the original report active in a different directory. Map station identity, time zone, units and sensors explicitly. Compare dates, rain units, gaps and wind direction against known archive values. Reconfigure approved media independently. Old templates, analytics and MQTT settings do not migrate. Switch the public link only after checking the new report. Restore the old link for immediate rollback.

## 0.10.0a3 packaging note

Use dist/SHA256SUMS for the current three artifact names. The a2 commands above record the earlier native lifecycle test. For a3 use a2 as the predecessor. Changes to static assets and optional sky data require rebuilding the site with the matching generator and shell. Re-run the report after deploying the new skin. RPM extraction verification now finishes writing the temporary cpio archive before unpacking it, avoiding a possible SIGPIPE from early reader closure with pipefail enabled.

## Local upgrade checks through 0.10.0a4

Build the Debian and Fedora test images as above, using tags wp-a3-debian and wp-a3-fedora. With the project virtual environment active and both builds in dist, run from the repository root.

```bash
(cd dist && sha256sum -c ../docs/evidence/SHA256SUMS-a3 && sha256sum -c ../docs/evidence/SHA256SUMS-a4)
bash tests/linux/zip.sh dist/weatherprism-0.10.0a{3,4}.zip
bash tests/linux/native.sh deb wp-a3-debian dist/*~a3*.deb dist/*~a4*.deb dist/*a4.zip
bash tests/linux/native.sh rpm wp-a3-fedora dist/*~a3*.rpm dist/*~a4*.rpm dist/*a4.zip
bash tests/linux/scheduled.sh wp-a3-debian dist/*~a4*.deb
bash tests/linux/scheduled.sh wp-a3-fedora dist/*~a4*.rpm
```

The wp-a3 image tags here denote the clean base images built during a3 qualification. The scripts supply the packages. ZIP arguments are oldest first. Passing only one ZIP tests a clean install. For native packages the harness also downgrades and upgrades again. Compare the deployed shell after the report runs, since an old shell can still be present immediately after installation.

Both a2 → a3 and a3 → a4 passed the ZIP and both native lifecycle checks. An intermediate build had overwritten the local a2 ZIP. Its application, stylesheet and service worker differed. Rebuilding commit 99335f0 reproduced the [recorded checksum](evidence/SHA256SUMS). Use dist/verified/weatherprism-0.10.0a2.zip on AgentLab for that comparison. Always verify older artifacts against the corresponding committed checksums before testing upgrades.

## Application icons from 0.13.0

The header and favicon share [prism.svg](../frontend/prism.svg). The standalone preview embeds the SVG. [icons.mjs](../scripts/icons.mjs) renders both regular PNG sizes and the opaque maskable tile using the pinned build-only resvg dependency. Install dev and platform-specific optional dependencies with npm ci. Keep the tile radius and optics group in sync with the maskable transformation. The 192 px PNG doubles as the Apple touch icon. The installed station requires no Node runtime.

After upgrading, regenerate the report and close all old tabs and installed app windows so the waiting service worker can activate. An OS launcher may cache an older icon independently. A custom station logo is separate from application branding.

## Draft workflow and installer layout · 0.27.0

Use a reviewed commit with the iteration number in install.py. Run `bash scripts/packages.sh`, run `actionlint` and review dist/SHA256SUMS. The hosted workflow fixes SOURCE_DATE_EPOCH to the commit timestamp so repeat builds of that ref use identical archive headers. A second build must match the first. The read-only job saves the four verified files as the weatherprism-packages Actions artifact. Pull requests and manual dispatches stop there.

Only an authorized push of the exact version tag (for example v0.28.0) can start the serialized write job. It checks out the reconciliation script, downloads the artifact and checks its exact versioned filenames and hashes before calling the [GitHub release API](https://docs.github.com/en/rest/releases/releases). It uses the job token to create an unpublished draft on the existing tag or complete one partial draft. Only the extension ZIP, DEB, binary RPM and SHA256SUMS are uploaded. Neither RPM build sources nor automatic source archives are installer assets. Existing draft text is preserved. Duplicate releases, a published release, renamed files, missing digests, unfinished uploads and checksum conflicts require maintainer review. Never replace a reviewed attachment automatically. For a transient failure rerun the failed job with the same artifact.

Before publishing manually, compare all four draft attachments with the verified build, check the tag and release notes, record upgrade guidance, and review artwork rights, LICENSE.txt and NOTICES.txt. The Actions artifact is temporary and the draft is private until a maintainer publishes it. Local mock checks exercise the release logic without contacting GitHub.

All installers ship the unchanged project MIT LICENSE.txt separately from NOTICES.txt. The shared inventory installs scenery/robins-retreat/ and scenery/mascots/ beneath the skin. Use the same installer family for upgrades and retain report overrides in weewx.conf. Back up hand-edited skin.conf before extension upgrades. Restart WeeWX and regenerate, then check the new nested WebPs below the public URL. Old flat web assets may still be needed by open tabs. After clients migrate, remove only confirmed retired package files or reprovision the public directory from a clean report. Preserve operator media, station configuration and archives.
