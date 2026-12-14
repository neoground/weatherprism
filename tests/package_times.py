"""Verify built package contents, independent of filesystem modification times."""
import io
import os
from pathlib import Path
import subprocess
import sys
import tarfile
import time
from zipfile import ZipFile


zip_path, deb, rpm, db = sys.argv[1:]
times = subprocess.check_output(
    ["rpm", "--dbpath", db, "-qp", "--qf", "%{BUILDTIME}\\n[%{FILEMTIMES}\\n]", rpm],
    text=True).splitlines()
epoch = int(times[0])
assert epoch >= 315532800 and set(times) == {str(epoch)}, times
if "SOURCE_DATE_EPOCH" in os.environ:
    assert epoch == int(os.environ["SOURCE_DATE_EPOCH"])


def check_tar(data):
    assert int.from_bytes(data[4:8], "little") == epoch
    with tarfile.open(fileobj=io.BytesIO(data), mode="r:gz") as archive:
        assert {entry.mtime for entry in archive} == {epoch}


check_tar(Path(rpm.removesuffix("-1.noarch.rpm")+".tar.gz").read_bytes())
with open(deb, "rb") as stream:
    assert stream.read(8) == b"!<arch>\n"
    for member in ("debian-binary", "control.tar.gz", "data.tar.gz"):
        header = stream.read(60)
        assert header[:16].strip().decode() == member and int(header[16:28]) == epoch
        size = int(header[48:58])
        data = stream.read(size)
        stream.read(size % 2)
        if member.endswith(".gz"):
            check_tar(data)
with ZipFile(zip_path) as archive:
    assert {item.date_time for item in archive.infolist()} == {time.gmtime(epoch - epoch % 2)[:6]}
print("Verified package timestamps", epoch)
