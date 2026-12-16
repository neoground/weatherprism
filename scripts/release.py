"""Build the extension once, then derive distribution packages from its inventory."""
import argparse
import gzip
import hashlib
import io
import os
from pathlib import Path
import re
import subprocess
import sys
import tarfile
import tempfile
import time
from zipfile import ZipFile

# One UTC instant for all archive headers, payloads and child builds.
EPOCH = int(os.environ.get("SOURCE_DATE_EPOCH", time.time()))
if not 315532800 <= EPOCH <= 0xffffffff:
    raise ValueError("SOURCE_DATE_EPOCH must fit ZIP and gzip timestamps (1980 through early 2106)")
BUILD_ENV = {**os.environ, "SOURCE_DATE_EPOCH": str(EPOCH)}
ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "dist"
NAME = "weewx-weatherprism"
VERSION = re.search(r'version="([^"]+)"', (ROOT/"install.py").read_text()).group(1)
if not re.fullmatch(r"[0-9]+\.[0-9]+\.0", VERSION):
    raise ValueError("Each iteration advances the middle version number, e.g. 0.18.0 to 0.19.0")
NATIVE = VERSION
ZIP = OUT / f"weatherprism-{VERSION}.zip"
SKIN = "/etc/weewx/skins/WeatherPrism"
USER = "/etc/weewx/bin/user/weatherprism"
CONF = SKIN + "/skin.conf"
MARKER = "/usr/share/doc/weewx-weatherprism/report.conf"
GUARD = """#!/bin/sh
set -eu
if [ -d /etc/weewx/bin/user/installer/WeatherPrism ]; then
    echo "Remove the WeatherPrism extension with weectl before installing a native package." >&2
    exit 1
fi
if [ ! -f /usr/share/doc/weewx-weatherprism/report.conf ] &&
   { [ -d /etc/weewx/bin/user/weatherprism ] || [ -d /etc/weewx/skins/WeatherPrism ]; }; then
    echo "Existing WeatherPrism installation. Back up overrides and remove the previous installer ownership first." >&2
    exit 1
fi
"""


def inventory():
    files = {}
    with ZipFile(ZIP) as z:
        for item in z.namelist():
            if item == "weatherprism/install.py":
                continue
            path = "/etc/weewx/" + item.removeprefix("weatherprism/")
            if str(Path(path).parent.as_posix()) not in (SKIN, USER) or path in files:
                raise ValueError(item)
            files[path] = z.read(item)
    if CONF not in files or USER+"/report.py" not in files:
        raise ValueError("Incomplete package")
    files[MARKER] = (ROOT/"packaging/report.conf").read_bytes().replace(b"\r\n", b"\n")
    files["/usr/share/doc/weewx-weatherprism/copyright"] = files[SKIN + "/NOTICES.txt"]
    return files


def compressed(files):
    stream = io.BytesIO()
    with tarfile.open(fileobj=stream, mode="w", format=tarfile.USTAR_FORMAT) as tar:
        # dpkg does not synthesize missing parents. Own only our leaf directories.
        for directory in sorted({str(Path(p).parent) for p in files if p.startswith("/")}):
            item = tarfile.TarInfo("." + directory)
            item.type = tarfile.DIRTYPE
            item.mode = 0o755
            item.mtime = EPOCH
            item.uname = item.gname = "root"
            tar.addfile(item)
        for path, data in sorted(files.items()):
            item = tarfile.TarInfo("./"+path.lstrip("/"))
            item.size = len(data)
            item.mode = 0o755 if path == "preinst" else 0o644
            item.mtime = EPOCH
            item.uname = item.gname = "root"
            tar.addfile(item, io.BytesIO(data))
    return gzip.compress(stream.getvalue(), mtime=EPOCH)


def deb(files):
    # The Debian binary format is a three-member ar archive. Keep builds portable.
    control = f"""Package: {NAME}
Version: {NATIVE}-1
Architecture: all
Maintainer: Neoground <maintainer@localhost>
Section: web
Priority: optional
Depends: weewx (>= 5.6.0), python3 (>= 3.10), tzdata
Recommends: python3-ephem
Description: WeatherPrism static observation report for WeeWX
 See {MARKER} for manual activation.
"""
    metadata = {"control": control.encode(), "preinst": GUARD.encode(),
                "conffiles": (CONF+"\n").encode()}
    target = OUT / f"{NAME}_{NATIVE}-1_all.deb"
    with target.open("wb") as stream:
        stream.write(b"!<arch>\n")
        for name, data in (("debian-binary", b"2.0\n"), ("control.tar.gz", compressed(metadata)),
                           ("data.tar.gz", compressed(files))):
            stream.write(f"{name:<16}{EPOCH:<12}{0:<6}{0:<6}{'100644':<8}{len(data):<10}`\n".encode())
            stream.write(data)
            if len(data)%2:
                stream.write(b"\n")
    return target


def rpm(files, build):
    source = OUT / f"{NAME}-{NATIVE}.tar.gz"
    source.write_bytes(compressed(files))
    spec = OUT / f"{NAME}.spec"
    spec.write_text(f"""Name: {NAME}
Version: {NATIVE}
Release: 1
Summary: WeatherPrism static observation report for WeeWX
License: MIT
BuildArch: noarch
Source0: {source.name}
Requires: weewx >= 5.6.0, python3 >= 3.10, tzdata
Recommends: python3dist(ephem)
%global _python_bytecompile_errors_terminate_build 1
%global __brp_python_bytecompile %{{nil}}
%description
Static observations and climate reports. See {MARKER} for manual activation.

%install
mkdir -p "%{{buildroot}}"
tar -xzf "%{{SOURCE0}}" -C "%{{buildroot}}"

%pre
{GUARD.split(chr(10), 1)[1]}
%files
%dir {USER}
%dir {SKIN}
%dir /usr/share/doc/{NAME}
""" + "".join(("%config(noreplace) " if path == CONF else "")+path+"\n"
              for path in sorted(files)), encoding="utf-8", newline="\n")
    if not build:
        return [spec, source]
    with tempfile.TemporaryDirectory() as work:
        subprocess.run(["rpmbuild", "-bb", "--define", "_dbpath "+work+"/db",
                        "--define", "_buildhost localhost",
                        "--define", "use_source_date_epoch_as_buildtime 1",
                        "--define", "build_mtime_policy clamp_to_source_date_epoch", "--define", "_topdir "+work,
                        "--define", "_sourcedir "+str(OUT), str(spec)], check=True,
                       env=BUILD_ENV)
        built, = Path(work).glob("RPMS/noarch/*.rpm")
        target = OUT / built.name
        target.write_bytes(built.read_bytes())
        return [target]


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--formats", nargs="+", choices=["zip","deb","rpm","rpm-source"],
                        default=["zip","deb","rpm"])
    args = parser.parse_args()
    subprocess.run([sys.executable, "scripts/build.py"], cwd=ROOT, check=True, env=BUILD_ENV)
    files = inventory()
    targets = [ZIP]
    if "deb" in args.formats:
        targets.append(deb(files))
    if "rpm" in args.formats or "rpm-source" in args.formats:
        targets.extend(rpm(files, "rpm" in args.formats))
    sums = "".join(hashlib.sha256(p.read_bytes()).hexdigest()+"  "+p.name+"\n" for p in targets)
    (OUT/"SHA256SUMS").write_bytes(sums.encode())
    print(sums)


if __name__ == "__main__":
    main()
