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
dpkg-deb --info "$deb"
rpm -qip "$rpm"
rpm -K --nosignature "$rpm"
work=$(mktemp -d)
trap 'rm -rf -- "$work"' EXIT
dpkg-deb --extract "$deb" "$work/deb"
mkdir "$work/rpm"
rpm2cpio "$rpm" | (cd "$work/rpm" && cpio -id --quiet)
diff -r "$work/deb" "$work/rpm"
echo "Verified matching package payloads"
