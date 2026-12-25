"""Check packaging against an isolated Git tree without changing the checkout."""
import json
from pathlib import Path
import subprocess
import tempfile
import unittest
from unittest.mock import patch
from zipfile import ZipFile

from scripts import package_release as package


class PackageTest(unittest.TestCase):
    def test_release(self):
        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory)
            subprocess.run(["git", "init", "-q", directory], check=True)
            (root / "hacs.json").write_bytes((package.ROOT / "hacs.json").read_bytes())
            for name in ("manifest.json", "__init__.py", "frontend/panel.js", "translations/de.json"):
                path = root / package.PREFIX / name
                path.parent.mkdir(parents=True, exist_ok=True)
                path.write_bytes((package.ROOT / package.PREFIX / name).read_bytes())
            with patch.object(package, "ROOT", root):
                package.git("add", "hacs.json", "custom_components")
                tree = package.git("write-tree").decode().strip()
                path.write_text("local change")
                tag = "v" + json.loads((root / package.PREFIX / "manifest.json").read_bytes())["version"]
                with self.assertRaises(ValueError):
                    package.build(tree, root, "v0.0.0-invalid")
                package.build(tree, root, tag)
                with ZipFile(root / package.ASSET) as archive:
                    self.assertEqual(len(archive.namelist()), 4)
                    self.assertIn("manifest.json", archive.namelist())
                    self.assertNotEqual(archive.read("translations/de.json"), b"local change")
