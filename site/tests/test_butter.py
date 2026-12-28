import hashlib
import importlib.util
import io
import json
from pathlib import Path
import stat
import tempfile
import unittest
from unittest.mock import patch
import urllib.error
import zipfile

spec = importlib.util.spec_from_file_location("butter", Path(__file__).parents[1] / "scripts/butter.py")
butter = importlib.util.module_from_spec(spec)
spec.loader.exec_module(butter)
pub = importlib.util.spec_from_file_location("publisher", Path(__file__).parents[1] / "scripts/publish-butter.py")
publisher = importlib.util.module_from_spec(pub)
pub.loader.exec_module(publisher)
IDENTITY = dict(run=123, attempt=1, base="a"*40, head="b"*40, side="base")
VIEWER = "site/public/opencities.js"


def build(extra=None, mode=stat.S_IFREG, bad_hash=False):
    archive = io.BytesIO()
    files = []
    with zipfile.ZipFile(archive, "w") as z:
        for name in [VIEWER, "site/public/places/surfaces.webp", *(f"site/public/places/{p}/place.json" for p in butter.PLACES)]:
            info = zipfile.ZipInfo(name)
            info.external_attr = mode << 16
            z.writestr(info, b"{}")
            files.append(dict(path=name, size=2, sha256="bad" if bad_hash else hashlib.sha256(b"{}").hexdigest()))
        if extra:
            z.writestr(extra, b"")
        z.writestr("manifest.json", json.dumps(dict(IDENTITY, files=files)))
    archive.seek(0)
    return archive


class TestHandover(unittest.TestCase):
    def test_static_files(self):
        with tempfile.TemporaryDirectory() as root:
            butter.unpack(build(), Path(root), IDENTITY)
            self.assertEqual((Path(root) / VIEWER).read_bytes(), b"{}")

    def test_reject_invalid_builds(self):
        with tempfile.TemporaryDirectory() as root:
            for archive, identity in [(build(), dict(IDENTITY, head="c"*40)), (build(), dict(IDENTITY, side="head")),
                                      (build("../outside"), IDENTITY), (build("site/public/viewer/run.sh"), IDENTITY),
                                      (build(mode=stat.S_IFLNK), IDENTITY), (build(bad_hash=True), IDENTITY)]:
                with self.assertRaises(ValueError):
                    butter.unpack(archive, Path(root), identity)

    def test_download_does_not_forward_credentials(self):
        req = butter.urllib.request.Request(butter.API, headers={"Authorization": "test"})
        handler = butter.Download()
        target = handler.redirect_request(req, None, 302, "", {}, "https://test.blob.core.windows.net/artifact")
        self.assertFalse(target.has_header("Authorization"))
        with self.assertRaises(ValueError):
            handler.redirect_request(req, None, 302, "", {}, "https://example.org/artifact")

    def test_queue_advances_after_two_interrupted_attempts(self):
        def available(done):
            for key in ("123-1", "124-1"):
                if done.count(key) < 2:
                    yield key, 42, {}, {}

        with tempfile.TemporaryDirectory() as tmp, patch.object(butter, "pending", available), \
                patch.object(butter, "measure", side_effect=[butter.Busy(), zipfile.BadZipFile(), None]) as measure:
            state = Path(tmp)
            (state / "outbox").mkdir()
            with self.assertRaises(butter.Busy):
                butter.poll(state)
            with self.assertRaises(zipfile.BadZipFile):
                butter.poll(state)
            butter.poll(state)
            butter.poll(state)
            self.assertEqual([call.args[1] for call in measure.call_args_list], ["123-1", "123-1", "124-1"])

    def test_uncertain_publish_only_removes_an_identical_report(self):
        with tempfile.TemporaryDirectory() as tmp:
            path = Path(tmp) / "123-1.json"
            path.write_text('{"run":123,"attempt":1}')
            duplicate = urllib.error.HTTPError("url", 422, "exists", {}, None)
            with patch.object(urllib.request, "urlopen", side_effect=[
                    duplicate, io.BytesIO(b"different"), duplicate, io.BytesIO(path.read_bytes())]):
                with self.assertRaisesRegex(ValueError, "Different"):
                    publisher.publish(path, "owner/timings", "test")
                self.assertTrue(path.exists())
                publisher.publish(path, "owner/timings", "test")
                self.assertFalse(path.exists())
