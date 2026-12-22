"""Exercise private media publication without any Home Assistant filesystem."""
from tempfile import TemporaryDirectory
from types import SimpleNamespace

from backend_test_support import DirectoryTestCase, engine, ns
from photo_media import PhotoMedia

IMAGE = 'UklGRiQAAABXRUJQVlA4IBgAAAAwAQCdASoCAAIAAUAmJaQAA3AA/v02aAA='
SRC = 'data:image/webp;base64,' + IMAGE


async def run_job(fn, *args):
    return fn(*args)


class TestMedia(DirectoryTestCase):
    async def test_publish(self):
        with TemporaryDirectory() as folder:
            obj = self.obj()
            obj.hass = SimpleNamespace(async_add_executor_job=run_job)
            obj.media = PhotoMedia(folder)
            key = engine.register_photo(obj.data, 'Lampe', SRC)
            obj.data['devices']['d']['photo_id'] = key
            execute = ns['execute']
            pair = dict(src=SRC, detail=IMAGE)
            ref = (await execute(obj, 'stage_photo', pair))['ref']
            revision = obj.data['revision']
            with self.assertRaises(ValueError):
                await execute(obj, 'upgrade_photos', dict(revision=revision, refs={key:'0'*64}))
            self.assertEqual(revision, obj.data['revision'])
            self.assertFalse(obj.data.get('photo_details'))
            await execute(obj, 'upgrade_photos', dict(revision=revision, refs={key:ref}))
            self.assertEqual(obj.data['devices']['d']['photo_id'], key)
            self.assertEqual(await execute(obj, 'photo_detail', dict(id=key, ref=ref)), pair)
            with self.assertRaises(ValueError):
                await execute(obj, 'photo_detail', dict(id='other', ref=ref))
            media = PhotoMedia(folder)
            media.load_previews([ref])
            self.assertEqual(media.previews[ref], SRC)
            media.cleanup({ref}, {ref})
            self.assertEqual(media.read(ref), pair)
            media.cleanup(set(), {ref})
            self.assertFalse(any(media.folder.iterdir()))

    def test_invalid_files(self):
        with TemporaryDirectory() as folder:
            media = PhotoMedia(folder)
            with self.assertRaises(ValueError):
                media.read('../invalid')
            with self.assertRaises(ValueError):
                media.stage(SRC, IMAGE[:-4])
            self.assertFalse(any(media.folder.iterdir()))
