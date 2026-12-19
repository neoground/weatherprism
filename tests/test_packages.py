from io import BytesIO
from pathlib import Path
import re
import tarfile
import tempfile
import unittest
from unittest.mock import patch

from scripts import release


class PackageTests(unittest.TestCase):
    def test_inventory(self):
        files = release.inventory()
        self.assertRegex(release.NATIVE, r"^\d+\.\d+\.\d+(\x7e(a|b|rc)\d+)?$")
        with tempfile.TemporaryDirectory() as work, patch.object(release, "OUT", Path(work)):
            package = release.deb(files)
            binary = package.read_bytes()
            self.assertEqual(binary, release.deb(files).read_bytes())
            spec, source = release.rpm(files, False)
            self.assertIn("%config(noreplace) "+release.CONF, spec.read_text())
            self.assertIn("Source0: "+source.name, spec.read_text())
            stream = BytesIO(binary)
            self.assertEqual(stream.read(8), b"!<arch>\n")
            for name in ["debian-binary","control.tar.gz","data.tar.gz"]:
                header = stream.read(60)
                self.assertEqual(header[:16].strip().decode(), name)
                self.assertEqual(header[-2:], b"\x60\n")
                size = int(header[48:58])
                data = stream.read(size)
                stream.read(size%2)
                if name == "debian-binary":
                    self.assertEqual(data, b"2.0\n")
                    continue
                with tarfile.open(fileobj=BytesIO(data), mode="r:gz") as archive:
                    if name == "control.tar.gz":
                        self.assertEqual(archive.getmember("./preinst").mode, 0o755)
                        self.assertEqual(archive.extractfile("./conffiles").read().decode().strip(),release.CONF)
                    else:
                        self.assertEqual(data, source.read_bytes())
                        self.assertEqual({m.name[1:]:archive.extractfile(m).read() for m in archive if m.isfile()}, files)
                        self.assertEqual({m.name[1:] for m in archive if m.isdir()},
                                         {str(Path(p).parent) for p in files} | set(release.SCENE_DIRS))
            self.assertFalse(stream.read())
