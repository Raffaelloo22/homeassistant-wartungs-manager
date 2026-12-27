"""Type migration, persistence, and editing through the regular directory actions."""
from backend_test_support import DirectoryTestCase, deepcopy, engine, ns


class DeviceTypes(DirectoryTestCase):
    def test_variants_and_backup_roundtrip(self):
        data = engine.blank()
        photo = engine.register_photo(data, 'Sensor', 'data:image/jpeg;base64,/9j/2Q==')
        for key, battery in enumerate(('AAA', 'AAA', 'AAA-Lithium')):
            data['devices'][str(key)] = dict(id=str(key), name=f'Room {key}', serial=str(key),
                photo_id=photo, category='Smart Home', battery_type=battery, battery_quantity=2)
        engine.ensure_device_types(data)
        self.assertEqual(len(data['device_types']), 2)
        self.assertEqual({t['name'] for t in data['device_types'].values()},
                         {'Sensor · AAA', 'Sensor · AAA-Lithium'})
        before = deepcopy(data)
        engine.ensure_device_types(data)
        self.assertEqual(data, before)
        packed = engine.storage_data(data)
        self.assertEqual(packed['schema'], 2)
        for device in packed['devices'].values():
            self.assertFalse(set(engine.TYPE_FIELDS).intersection(device))
        restored = engine.validate_data(deepcopy(packed))
        self.assertEqual(data['devices'], restored['devices'])
        self.assertEqual(engine.storage_data(restored), packed)
        for field, value in [('category','Other'), ('battery_type','AA'), ('device_type_id','missing')]:
            broken = deepcopy(packed)
            broken['devices']['0'][field] = value
            with self.assertRaises(ValueError):
                engine.validate_data(broken)

    def test_legacy_shared_photo_does_not_merge_different_models(self):
        data = engine.blank()
        photo = engine.register_photo(data, 'Sensor', 'data:image/jpeg;base64,/9j/2Q==')
        for key, model in [('a', 'X'), ('b', 'Y'), ('c', 'X')]:
            data['devices'][key] = dict(id=key, name=key, manufacturer='Example', model=model,
                                        photo_id=photo, category='Smart Home', serial=key,
                                        notes='Room ' + key, purchase_date='2024-02-29')
        data['devices']['b']['related_devices'] = [{'id': 'a'}]
        data['rules']['r'] = dict(id='r', device_id='c', name='Check', kind='interval', months=2)
        data['logs']['buy'] = dict(id='buy', device_id='a', kind='purchase', event_date='2024-02-28', cost=15)
        old = deepcopy(data)
        engine.ensure_device_types(engine.sanitize_directory(engine.validate_data(data)))
        restored = engine.validate_data(engine.storage_data(data))
        devices = restored['devices']
        self.assertEqual(len(restored['device_types']), 2)
        self.assertEqual(devices['a']['device_type_id'], devices['c']['device_type_id'])
        self.assertNotEqual(devices['a']['device_type_id'], devices['b']['device_type_id'])
        for key, original in old['devices'].items():
            original.pop('purchase_date')
            if key == 'a':
                original['legacy_purchase'] = {'event_date': '2024-02-29'}
            self.assertEqual({k:v for k,v in devices[key].items() if k != 'device_type_id'}, original)
        self.assertEqual(restored['photos'], old['photos'])
        self.assertEqual(restored['rules'], old['rules'])
        self.assertEqual(restored['logs']['buy'], old['logs']['buy'])
        self.assertEqual(len(restored['logs']), 3)
        self.assertEqual({e['device_id']: e['event_date'] for e in restored['logs'].values()},
                         {'a':'2024-02-28', 'b':'2024-02-29', 'c':'2024-02-29'})

    async def test_shared_metadata_and_membership(self):
        obj = self.obj()
        async def apply(action, **kwargs):
            return await ns['execute'](obj, action, dict(revision=obj.data['revision'], **kwargs))
        result = await apply('save_device', value=dict(name='Room 1', new_type_name='Switch',
            battery_type='AAA', category='Licht', battery_quantity=2, serial='one'))
        first = result['id']
        key = obj.data['devices'][first]['device_type_id']
        await apply('save_device', value=dict(id='d', device_type_id=key, serial='two', battery_alert_enabled=False))
        copied = (await apply('duplicate_device', id='d', operation_id='dup'))['id']
        with self.assertRaises(ValueError):
            await apply('save_device', value=dict(id='d', category='Sensoren'))
        await apply('save_device_type', id=key, value=dict(name='Button',category='Sensoren',
            battery_type='CR2477', battery_quantity=1, photo_upload=dict(src='data:image/jpeg;base64,/9j/2Q==')))
        for identity in [first,'d',copied]:
            d = obj.data['devices'][identity]
            self.assertEqual(d['device_type_id'], key)
            self.assertEqual(d['category'], 'Sensoren')
            self.assertEqual(d['battery_type'], 'CR2477')
            self.assertEqual(d['battery_quantity'], 1)
            self.assertIn(d['photo_id'],obj.data['photos'])
        self.assertFalse(obj.data['devices']['d']['battery_alert_enabled'])
        self.assertEqual(obj.data['devices']['d']['serial'], 'two')
        self.assertEqual(obj.data['devices'][first]['serial'], 'one')
        exported = await apply('export')
        self.assertNotIn('category', exported['devices']['d'])
        await apply('restore',value=exported)
        self.assertEqual(obj.data['devices']['d']['category'],'Sensoren')
        await apply('save_device_type', id=key, value={'photo_id':None}, device_ids=['d',first])
        self.assertFalse(obj.data['photos'])
        self.assertIsNone(obj.data['devices'][copied]['device_type_id'])
        engine.ensure_device_types(obj.data)
        self.assertIsNone(obj.data['devices'][copied]['device_type_id'])
        await apply('save_device_type', id=key, value={}, device_ids=['d',first,copied])
        self.assertEqual(obj.data['devices'][copied]['battery_type'],'CR2477')
        before = deepcopy(obj.data)
        with self.assertRaises(ValueError):
            await apply('save_device_type', value=dict(name='button'))
        self.assertEqual(before,obj.data)

    async def test_remove_type_keeps_installed_and_trashed_device_data(self):
        obj = self.obj()
        async def apply(action, **kwargs):
            return await ns['execute'](obj, action, dict(revision=obj.data['revision'], **kwargs))
        key = (await apply('save_device_type', value=dict(name='Sensor', category='Smart Home',
            manufacturer='Acme', battery_type='AAA', battery_quantity=2,
            photo_upload=dict(src='data:image/jpeg;base64,/9j/2Q==')), device_ids=['d']))['id']
        other = (await apply('save_device_type', value=dict(name='Spare')))['id']
        copy = (await apply('duplicate_device', id='d', operation_id='copy'))['id']
        await apply('delete_device', id=copy, confirmed=True)
        before = deepcopy(obj.data)
        for target, confirmed in [(key, False), ('unknown', True)]:
            with self.assertRaises(ValueError):
                await apply('delete_device_type', id=target, confirmed=confirmed)
            self.assertEqual(before, obj.data)
        await apply('delete_device_type', id=key, confirmed=True)
        restored = engine.validate_data(await apply('export'))
        engine.ensure_device_types(restored)
        self.assertNotIn(key, restored['device_types'])
        self.assertIn(other, restored['device_types'])
        for identity in ('d', copy):
            device = restored['devices'][identity]
            self.assertIsNone(device['device_type_id'])
            self.assertEqual(device['battery_quantity'], 2)
            self.assertIsNone(device.get('photo_id'))
            for field in set(engine.TYPE_FIELDS) - {'photo_id'}:
                self.assertEqual(device.get(field), before['devices'][identity].get(field))
        self.assertTrue(restored['devices'][copy]['deleted_at'])
        self.assertNotIn(before['device_types'][key]['photo_id'], restored['photos'])
        for field in ('rules', 'logs'):
            self.assertEqual(restored[field], before[field])
        await apply('delete_device_type', id=other, confirmed=True)
        self.assertNotIn(other, obj.data['device_types'])

    def test_delete_type_preserves_shared_and_unrelated_photos(self):
        data = engine.blank()
        photo = engine.register_photo(data, 'Shared', 'data:image/jpeg;base64,/9j/2Q==')
        other = engine.register_photo(data, 'Unassigned', 'data:image/jpeg;base64,/9j/AA==')
        data['devices']['single'] = dict(name='Standalone', photo_id=photo)
        data['device_types'] = {key: dict(name=key, photo_id=photo)
                                for key in ('first', 'last')}
        engine.delete_device_type(data, 'first')
        engine.delete_device_type(data, 'last')
        self.assertIn(photo, data['photos'])
        self.assertEqual(data['devices']['single']['photo_id'], photo)
        data['devices']['single'].pop('photo_id')
        for key in ('first', 'last'):
            data['device_types'][key] = dict(name=key, photo_id=photo)
        engine.delete_device_type(data, 'first')
        self.assertIn(photo, data['photos'])
        engine.delete_device_type(data, 'last')
        self.assertEqual(set(data['photos']), {other})

    def test_import_matches_unique_model_only(self):
        data = engine.blank()
        key = engine.save_device_type(data, dict(value=dict(name='Model',manufacturer='A',
            model='B',category='Sensoren',battery_type='AA')))
        data['devices']['a'] = dict(id='a',name='Installation',manufacturer='a',model='B')
        engine.ensure_device_types(data,match_import=True)
        self.assertEqual(data['devices']['a']['device_type_id'],key)
        self.assertEqual(data['devices']['a']['battery_type'],'AA')

    def test_shared_image_is_kept_until_last_reference(self):
        data = engine.blank()
        image = engine.register_photo(data, 'Sensor', 'data:image/jpeg;base64,/9j/2Q==')
        first, second = [engine.save_device_type(data, dict(value=dict(name=name, photo_id=image)))
                         for name in ('AAA', 'AAA-Lithium')]
        engine.save_device_type(data, dict(id=first, value=dict(photo_id=None)))
        self.assertIn(image, data['photos'])
        self.assertEqual(data['device_types'][second]['photo_id'], image)
        engine.save_device_type(data, dict(id=second, value=dict(photo_id=None)))
        self.assertNotIn(image, data['photos'])

    async def test_load_upgrades_once_and_keeps_backup(self):
        from types import SimpleNamespace
        from unittest.mock import AsyncMock, patch
        obj = self.obj()
        primary, backup = deepcopy(obj.data), None

        class Store:
            def __init__(self, data):
                self.data = data

            async def async_load(self):
                return deepcopy(self.data)

            async def async_save(self, data):
                self.data = deepcopy(data)

        obj.store = Store(primary)
        obj.rollback = Store(backup)
        obj.registry = lambda **_: {'devices': []}
        obj.hass = SimpleNamespace(config=SimpleNamespace(path=lambda *_: ''), async_add_executor_job=AsyncMock())
        with patch.dict(ns, purge_device_image_files=lambda _: None):
            await ns['load'](obj)
            saved = deepcopy(obj.store.data)
            self.assertEqual(saved['schema'], 2)
            self.assertEqual(obj.rollback.data['devices'], primary['devices'])
            self.assertNotIn('category', saved['devices']['d'])
            await ns['load'](obj)
            self.assertEqual(saved, obj.store.data)
            self.assertEqual(obj.data['devices']['d']['category'], 'Licht')

    async def test_device_info_url_is_independent_of_model(self):
        obj = self.obj()
        async def save(**value):
            return await ns['execute'](obj, 'save_device', dict(revision=obj.data['revision'], value=value))
        model = 'https://example.org/model'
        link = 'http://example.org/unit'
        key = (await save(name='Room', new_type_name='Lamp', info_url=model, device_info_url=link))['id']
        tid = obj.data['devices'][key]['device_type_id']
        await save(id='d', device_type_id=tid)
        restored = engine.validate_data(engine.storage_data(obj.data))
        self.assertEqual(restored['devices'][key]['device_info_url'], link)
        self.assertNotIn('device_info_url', restored['devices']['d'])
        self.assertNotIn('device_info_url', restored['device_types'][tid])
        restored['devices'][key]['device_info_url'] = 'javascript:alert(1)'
        with self.assertRaises(ValueError):
            engine.validate_data(restored)
        await save(id=key, device_info_url='')
        self.assertNotIn('device_info_url', obj.data['devices'][key])
        self.assertEqual(obj.data['device_types'][tid]['info_url'], model)
