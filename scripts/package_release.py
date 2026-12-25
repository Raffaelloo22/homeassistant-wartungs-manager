"""Build a Marketplace ZIP from a committed Git tree, never from local files."""
import argparse
import hashlib
import json
from pathlib import Path
import subprocess
from zipfile import ZipFile, ZipInfo

ROOT = Path(__file__).resolve().parents[1]
PREFIX = "custom_components/ha_wartung/"
ASSET = "ha_wartung.zip"


def git(*args):
    return subprocess.check_output(["git", *args], cwd=ROOT)


def build(ref, destination, tag=None):
    tree = git("rev-parse", "--verify", "--end-of-options", ref + "^{tree}").decode().strip()
    config = json.loads(git("show", tree + ":hacs.json"))
    if config.get("zip_release") is not True or config.get("filename") != ASSET:
        raise ValueError("Marketplace asset configuration mismatch")
    entries = {}
    for row in git("ls-tree", "-rz", tree, "--", PREFIX).split(b"\0"):
        if not row:
            continue
        meta, path = row.decode().split("\t", 1)
        name = path.removeprefix(PREFIX)
        mode, kind, oid = meta.split()
        if (kind != "blob" or mode not in ("100644", "100755") or
                any(p.startswith(".") or p == "__pycache__" for p in name.split("/")) or
                "\\" in name or name.endswith((".pyc", ".bak", ".log", ".zip"))):
            raise ValueError(f"Unexpected archive entry: {path}")
        entries[name] = git("cat-file", "blob", oid)
    for name in ("manifest.json", "__init__.py", "frontend/panel.js", "translations/de.json"):
        if not entries.get(name):
            raise ValueError(f"Missing {name}")
    manifest = json.loads(entries["manifest.json"])
    if manifest["domain"] != "ha_wartung" or tag and tag != "v" + manifest["version"]:
        raise ValueError("Domain or version mismatch")
    destination.mkdir(parents=True, exist_ok=True)
    path = destination / ASSET
    with ZipFile(path, "w") as archive:
        for name, data in sorted(entries.items()):
            info = ZipInfo(name)
            info.create_system = 3
            info.external_attr = 0o100644 << 16
            archive.writestr(info, data)
    with ZipFile(path) as archive:
        if {n: archive.read(n) for n in archive.namelist()} != entries:
            raise ValueError("ZIP contents differ from Git tree")
    print(hashlib.sha256(path.read_bytes()).hexdigest(), path)


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--ref", default="HEAD")
    parser.add_argument("--tag")
    parser.add_argument("--output", type=Path, default=ROOT / "artifacts")
    args = parser.parse_args()
    build(args.ref, args.output, args.tag)
