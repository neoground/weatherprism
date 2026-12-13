"""Stage build inputs on a connected host, or verify a transferred kit offline."""
import argparse
import hashlib
import json
from pathlib import Path
import shutil
import subprocess
import sys

PACKAGES = ["preact@10", "vite@7", "typescript@5", "echarts@6", "@fontsource/barlow@5"]
PYTHON = ["weewx==5.6.0", "tzdata"]


def checksums(root):
    paths = [root / "package.json", root / "package-lock.json", *sorted((root / "wheels").glob("*.whl"))]
    return {p.relative_to(root).as_posix(): hashlib.sha256(p.read_bytes()).hexdigest() for p in paths}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("action", choices=["prepare", "verify"])
    parser.add_argument("directory", type=Path)
    args = parser.parse_args()
    root = args.directory.resolve()
    npm = shutil.which("npm")
    if not npm:
        parser.error("npm must be on PATH")
    if args.action == "prepare":
        root.mkdir(parents=True, exist_ok=False)
        (root / "package.json").write_text('{"name":"weatherprism-inputs","private":true}')
        subprocess.run([npm, "install", "--ignore-scripts", "--save-exact", "--no-audit",
                        "--no-fund", "--cache", "npm-cache", *PACKAGES], cwd=root, check=True)
        subprocess.run([sys.executable, "-m", "pip", "download", "--only-binary=:all:",
                        "--dest", "wheels", *PYTHON], cwd=root, check=True)
        (root / "checksums.json").write_text(json.dumps(checksums(root), indent=2))
    if checksums(root) != json.loads((root / "checksums.json").read_text()):
        raise SystemExit("Dependency file checksum mismatch")
    subprocess.run([npm, "ci", "--offline", "--ignore-scripts", "--no-audit", "--no-fund",
                    "--cache", "npm-cache"], cwd=root, check=True)
    subprocess.run([sys.executable, "-m", "pip", "install", "--dry-run", "--ignore-installed",
                    "--no-index", "--find-links", "wheels", *PYTHON], cwd=root, check=True)
    print("Dependency resolution verified. No WeeWX runtime installed.")


if __name__ == "__main__":
    main()
