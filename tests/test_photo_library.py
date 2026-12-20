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

    async def test_delete_shared_photo_requires_confirmation_and_keeps_devices(self):
        obj = self.obj()
        data = obj.data
        key = engine.register_photo(data, 'Lampe', 'data:image/jpeg;base64,/9j/2Q==')
        other = engine.register_photo(data, 'Andere', 'data:image/jpeg;base64,/9j/ANk=')
        data['devices']['d']['photo_id'] = key
        data['devices']['trash'] = dict(data['devices']['d'], id='trash', deleted_at='2026-12-20T12:00:00Z')
        data['devices']['other'] = dict(data['devices']['d'], id='other', photo_id=other)
        engine.ensure_device_types(data)
        engine.save_device_type(data,dict(value=dict(name='Lampe 2',photo_id=key)))
        before = deepcopy(data)
        for photo, confirmed in [(key, False), (key, 'true'), ('missing', True)]:
            with self.assertRaises(ValueError):
                await ns['execute'](obj, 'delete_photo', dict(id=photo, confirmed=confirmed, revision=data['revision']))
            self.assertEqual(obj.data, before)
        await ns['execute'](obj, 'delete_photo', dict(id=key, confirmed=True, revision=data['revision']))
        self.assertNotIn(key, obj.data['photos'])
        self.assertEqual(len(obj.data['device_types']),len(before['device_types']))
        self.assertFalse(any(t.get('photo_id')==key for t in obj.data['device_types'].values()))
        self.assertEqual(obj.data['photos'][other], before['photos'][other])
        for identity in ('d', 'trash'):
            self.assertNotIn('photo_id', obj.data['devices'][identity])
            self.assertEqual(obj.data['devices'][identity]['name'], before['devices'][identity]['name'])
        self.assertEqual(obj.data['devices']['other'], before['devices']['other'])
        self.assertEqual(obj.data['logs'], before['logs'])
        self.assertEqual(obj.data['rules'], before['rules'])
