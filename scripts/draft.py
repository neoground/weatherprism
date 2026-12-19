"""Reconcile a verified installer inventory with an unpublished GitHub draft."""
import hashlib
import json
import os
from pathlib import Path
import re
from urllib.request import Request, urlopen


def inventory(folder, tag):
    if not re.fullmatch(r"v[0-9]+\.[0-9]+\.[0-9]+", tag):
        raise ValueError("Invalid version tag")
    v = tag[1:]
    names = {f"weatherprism-{v}.zip", f"weewx-weatherprism_{v}-1_all.deb",
             f"weewx-weatherprism-{v}-1.noarch.rpm"}
    if {p.name for p in folder.iterdir()} != names | {"SHA256SUMS"}:
        raise ValueError("Unexpected or missing installer files")
    hashes = {}
    manifest = (folder/"SHA256SUMS").read_bytes()
    for line in manifest.decode("ascii").splitlines():
        digest, _, name = line.partition("  ")
        if name not in names or name in hashes or not re.fullmatch("[a-f0-9]{64}", digest):
            raise ValueError("Invalid checksum entry")
        payload = folder/name
        if not payload.stat().st_size or hashlib.sha256(payload.read_bytes()).hexdigest() != digest:
            raise ValueError(f"Checksum mismatch for {name}")
        hashes[name] = digest
    if hashes.keys() != names:
        raise ValueError("Incomplete manifest")
    hashes["SHA256SUMS"] = hashlib.sha256(manifest).hexdigest()
    return hashes


def request(endpoint, body=None, upload=False):
    host = "uploads" if upload else "api"
    url = f'https://{host}.github.com/repos/{os.environ["GITHUB_REPOSITORY"]}/{endpoint}'
    headers = {"Authorization": "Bearer "+os.environ["GH_TOKEN"],
               "Accept": "application/vnd.github+json",
               "Content-Type": "application/octet-stream" if upload else "application/json"}
    if body is not None and not upload:
        body = json.dumps(body).encode()
    with urlopen(Request(url, data=body, headers=headers), timeout=120) as response:
        return json.load(response)


def reconcile(folder, event, ref, expected, api=request):
    if event != "push" or ref != "refs/tags/"+expected:
        raise ValueError("Requires a matching tag push")
    hashes = inventory(folder, expected)
    tag = api("git/ref/tags/"+expected)
    if tag["ref"] != ref:
        raise ValueError("Tag does not exist")
    matches = []
    page = 1
    while True:
        batch = api(f"releases?per_page=100&page={page}")
        matches.extend(r for r in batch if r["tag_name"] == expected)
        if len(batch) < 100:
            break
        page += 1
    if len(matches) > 1:
        raise ValueError("Multiple matching releases. Review manually.")
    release = matches[0] if matches else api("releases", {
        "tag_name": expected, "draft": True, "name": "WeatherPrism "+expected,
        "body": "Review changes and upgrade instructions before publishing. "
                "Choose one installer for WeeWX (ZIP, Debian or RPM). Verify it against SHA256SUMS."})
    path = f'releases/{int(release["id"])}'

    def check(current):
        if not current["draft"] or current["tag_name"] != expected:
            raise ValueError("Refusing to modify a published or retargeted release")
        present = set()
        for asset in current["assets"]:
            name = asset["name"]
            if (name in present or name not in hashes or asset["state"] != "uploaded"
                    or asset.get("digest") != "sha256:"+hashes[name]):
                raise ValueError(f"Unexpected or conflicting asset {name}. Review manually.")
            present.add(name)
        return present

    present = check(release)
    for name in hashes:
        if name not in present:
            present = check(api(path))
            if name not in present:
                api(path+"/assets?name="+name, (folder/name).read_bytes(), True)
    if check(api(path)) != hashes.keys():
        raise ValueError("Draft is still incomplete")


if __name__ == "__main__":
    reconcile(Path("installers"), os.environ["GITHUB_EVENT_NAME"],
              os.environ["GITHUB_REF"], os.environ["VERIFIED_TAG"])
