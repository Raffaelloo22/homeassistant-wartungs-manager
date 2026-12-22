"""Private, immutable image pairs. Only references travel with the directory."""
from base64 import b64decode, b64encode
from hashlib import sha256
from pathlib import Path
import re
from tempfile import NamedTemporaryFile
from time import time

ERROR = 'Ungültige Bildbibliothek.'


def webp(value, limit, length):
    if not isinstance(value, str) or len(value) > length:
        raise ValueError(ERROR)
    try:
        raw = b64decode(value, validate=True)
    except ValueError as exc:
        raise ValueError(ERROR) from exc
    if (len(raw) < 30 or raw[:4] != b'RIFF' or raw[8:12] != b'WEBP'
            or int.from_bytes(raw[4:8], 'little') != len(raw) - 8):
        raise ValueError(ERROR)
    kind = raw[12:16]
    if kind == b'VP8X' and not raw[20] & 2:
        size = [1 + int.from_bytes(raw[i:i+3], 'little') for i in (24, 27)]
    elif kind == b'VP8 ' and raw[23:26] == b'\x9d\x01\x2a':
        size = [int.from_bytes(raw[i:i+2], 'little') & 16383 for i in (26, 28)]
    elif kind == b'VP8L' and raw[20] == 47:
        bits = int.from_bytes(raw[21:25], 'little')
        size = [1 + ((bits >> shift) & 16383) for shift in (0, 14)]
    else:
        raise ValueError(ERROR)
    if min(size) < 1 or max(size) > limit:
        raise ValueError(ERROR)
    return raw


def fingerprint(small, large):
    return sha256(small + large).hexdigest()


class PhotoMedia:
    """Run file access in the HA executor. Never publish a static URL."""

    def __init__(self, path):
        self.folder = Path(path)
        self.previews = {}

    def paths(self, ref):
        if not isinstance(ref, str) or not re.fullmatch('[0-9a-f]{64}', ref):
            raise ValueError(ERROR)
        return self.folder / (ref + '.thumb'), self.folder / (ref + '.webp')

    def stage(self, src, detail):
        if not isinstance(src, str) or not src.startswith('data:image/webp;base64,'):
            raise ValueError(ERROR)
        small = webp(src.split(',', 1)[1], 240, 39976)
        large = webp(detail, 1200, 900000)
        ref = fingerprint(small, large)
        self.folder.mkdir(mode=0o700, parents=True, exist_ok=True)
        for path, raw in zip(self.paths(ref), (small, large)):
            with NamedTemporaryFile(dir=self.folder, delete=False) as tmp:
                tmp.write(raw)
            Path(tmp.name).replace(path)
        return ref

    def read(self, ref):
        thumb, full = self.paths(ref)
        small, large = thumb.read_bytes(), full.read_bytes()
        if fingerprint(small, large) != ref:
            raise ValueError(ERROR)
        return dict(src='data:image/webp;base64,' + b64encode(small).decode(),
                    detail=b64encode(large).decode())

    def prepare(self, refs):
        # Validate the entire batch before publishing any reference.
        return {ref: self.read(ref)['src'] for ref in set(refs)}

    def load_previews(self, refs):
        for ref in set(refs):
            thumb, full = self.paths(ref)
            try:
                if full.is_file():
                    self.previews[ref] = 'data:image/webp;base64,' + b64encode(thumb.read_bytes()).decode()
            except OSError:
                continue  # The original thumbnail remains in older backups.

    def cleanup(self, keep, removed):
        if not self.folder.is_dir():
            return
        for path in self.folder.iterdir():
            if (path.suffix not in ('.thumb', '.webp') or not re.fullmatch('[0-9a-f]{64}', path.stem)
                    or path.stem in keep):
                continue
            if path.stem in removed or path.stat().st_mtime < time() - 86400:
                path.unlink(missing_ok=True)
                self.previews.pop(path.stem, None)
