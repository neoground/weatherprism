#!/usr/bin/env bash
# From the repository root, with the virtualenv active. No installation.
set -euo pipefail
python scripts/release.py
python -m unittest discover -s tests
npm test
(
  cd dist
  sha256sum --check SHA256SUMS
)
zip=$(awk '/\.zip$/{print "dist/" $2}' dist/SHA256SUMS)
deb=$(awk '/\.deb$/{print "dist/" $2}' dist/SHA256SUMS)
rpm=$(awk '/\.rpm$/{print "dist/" $2}' dist/SHA256SUMS)
python tests/wee_integration.py "$zip"
bash tests/linux/zip.sh "$zip"
dpkg-deb --info "$deb"
work=$(mktemp -d)
trap 'rm -rf -- "$work"' EXIT
rpm --dbpath "$work/db" -qip "$rpm"
rpm --dbpath "$work/db" -K --nosignature "$rpm"
python tests/package_times.py "$zip" "$deb" "$rpm" "$work/db"
dpkg-deb --extract "$deb" "$work/deb"
mkdir "$work/rpm"
# cpio can close a pipe at the trailer before rpm2cpio writes its final padding.
rpm2cpio "$rpm" > "$work/payload.cpio"
(cd "$work/rpm" && cpio -id --quiet < ../payload.cpio)
diff -r "$work/deb" "$work/rpm"
echo "Verified matching package payloads"
