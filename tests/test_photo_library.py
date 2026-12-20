"""Cover shared photo references across changes and restores."""
from backend_test_support import DirectoryTestCase, deepcopy, engine, ns


class PhotoLibrary(DirectoryTestCase):
    async def test_shared_photos(self):
        obj = self.obj()
        photo = {'name': 'Lampe', 'src': 'data:image/jpeg;base64,/9j/2Q=='}
        package = {'format': 'ha_wartung.photos.1', 'photos': [dict(photo, devices=['d'])]}

        async def apply(action, **fields):
            return await ns['execute'](obj, action, dict(revision=obj.data['revision'], **fields))

        for _ in range(2):
            await apply('import_photos', value=package)
        key, = obj.data['photos']
        result = await apply('duplicate_device', id='d', operation_id='duplicate')
        copy = result['id']
        self.assertEqual(obj.data['devices'][copy]['photo_id'], key)
        await apply('save_device', value={'id': 'd', 'photo_id': None})
        self.assertEqual(obj.data['devices'][copy]['photo_id'], key)
        await apply('save_device', value={'id': 'd', 'photo_upload': dict(photo, name='Neu')})
        self.assertEqual(len(obj.data['photos']), 1)
        self.assertEqual(obj.data['devices']['d']['photo_id'], key)
        before = deepcopy(obj.data)
        package['photos'][0]['devices'].append('missing')
        with self.assertRaises(ValueError):
            await apply('import_photos', value=package)
        self.assertEqual(obj.data, before)
        before['photos'][key]['src'] = 'data:image/svg+xml;base64,abc'
        with self.assertRaises(ValueError):
            engine.validate_data(before)

    async def test_replace_shared_photo_only_after_last_reference(self):
        data = self.obj().data
        data['devices']['second'] = deepcopy(data['devices']['d'])
        item = dict(name='Lampe', src='data:image/jpeg;base64,/9j/2Q==', devices=['d','second'])
        pack = {'format': 'ha_wartung.photos.1', 'photos': [item]}
        engine.import_photos(data, pack)
        old = data['devices']['d']['photo_id']
        item.update(replaces=old, src='data:image/jpeg;base64,/9j/ANk=', devices=['d'])
        engine.import_photos(data, pack)
        self.assertIn(old, data['photos'])
        item['devices'] = ['second']
        engine.import_photos(data, pack)
        engine.import_photos(data, pack)
        self.assertNotIn(old, data['photos'])
        self.assertEqual(len(data['photos']), 1)
