"""Import rejection and recovery of previously accepted records."""
from backend_test_support import DirectoryTestCase, deepcopy, engine, ns
from diagnostics import inspect_directory


class IntegrityUpgrade(DirectoryTestCase):
    def test_restore_is_strict_but_upgrade_is_repeatable(self):
        data = engine.blank()
        data['devices']['a'] = dict(id='a', name='Sensor', archived=True, in_storage=True,
                                    related_devices=[{}, {'id':'a'}, {'id':'lost'}, {'id':'b'}])
        data['devices']['b'] = dict(id='b', name='Spare', deleted_at='2026-01-05',
                                    related_devices=[{'id':'a'}])
        data['device_types'] = {'c':dict(name='Remote', battery_quantity=2)}
        for key, value in enumerate(('12.30', True, {})):
            data['logs'][str(key)] = dict(id=str(key), device_id='a', kind='purchase', cost=value)
        with self.assertRaises(ValueError):
            engine.validate_data(deepcopy(data))
        live = engine.validate_data(engine.prepare_stored(deepcopy(data)))
        engine.ensure_device_types(engine.sanitize_directory(live))
        self.assertEqual(live['devices']['a']['related_devices'], [{'id':'b'}])
        self.assertFalse(live['devices']['a'].get('in_storage'))
        self.assertEqual(live['logs']['0']['cost'], 12.3)
        for key in ('1','2'):
            self.assertNotIn('cost', live['logs'][key])
            self.assertEqual(live['logs'][key]['legacy_cost'], data['logs'][key]['cost'])
        self.assertEqual(live['device_types']['c']['legacy_battery_quantity'], 2)
        packed = engine.storage_data(live)
        second = engine.validate_data(engine.prepare_stored(deepcopy(packed)))
        self.assertEqual(engine.storage_data(engine.sanitize_directory(second)), packed)
        codes = {i['code'] for i in inspect_directory(second, {})['issues']}
        self.assertTrue({'legacy_links','legacy_cost','legacy_status','legacy_model_quantity'} <= codes)

    def test_new_input(self):
        for invalid in (True, -1, {}, '12.30', float('inf'), float('nan'), 10**400):
            with self.assertRaises(ValueError):
                engine.validate_cost(invalid)
        for fields in (dict(in_storage=True, archived_at='2025-01-01'),
                       dict(battery_quantity=2), dict(related_devices=[{}]),
                       dict(related_devices=[{'id':'d'}]), dict(related_devices=[{'id':'gone'}])):
            data = self.obj().data
            data['devices']['d'].update(fields)
            with self.assertRaises(ValueError):
                engine.validate_data(data)
        data = engine.blank()
        data['device_types'] = {'c':dict(name='Remote', battery_quantity=2)}
        with self.assertRaises(ValueError):
            engine.validate_data(data)

    def test_multiple_purchases_and_partial_dates(self):
        for count in (1, 2):
            data = self.obj().data
            data['devices']['d']['purchase_period'] = '2022-04'
            for i in range(count):
                data['logs'][str(i)] = dict(id=str(i), device_id='d', kind='purchase', cost=40)
            engine.sanitize_directory(data)
            if count == 1:
                self.assertEqual(data['logs']['0']['event_period'], '2022-04')
            else:
                self.assertEqual(data['devices']['d']['legacy_purchase']['event_period'], '2022-04')
                self.assertNotIn('event_period', data['logs']['0'])
            self.assertEqual(engine.sanitize_directory(deepcopy(data)), data)

    def test_missing_model_fields_stay_absent_in_snapshot(self):
        data = engine.blank()
        data['device_types'] = {'m': {'name': 'Meter'}}
        self.assertEqual(engine.model_values(data, {'device_type_id': 'm'}), {})

    def test_model_resolution_keeps_original(self):
        data = engine.blank()
        data['device_types'] = {'m':dict(name='Meter', manufacturer='New', model='T')}
        item = dict(id='d', name='Unit', device_type_id='m', manufacturer='Old', model='X')
        data['devices']['d'] = item
        self.assertEqual(engine.model_values(data, item), dict(manufacturer='New', model='T'))
        self.assertEqual(engine.storage_data(data)['devices']['d']['manufacturer'], 'Old')
        codes = [i['code'] for i in inspect_directory(data, {})['issues']]
        self.assertEqual(codes.count('model_conflict'), 2)

    async def test_edit_retains_hidden_link(self):
        obj = self.obj()
        obj.data['devices']['b'] = dict(id='b', name='B', deleted_at='2026-01-05')
        obj.data['devices']['d']['related_devices'] = [{'id':'b'}]
        await ns['execute'](obj,'save_device',dict(revision=obj.data['revision'],
                                                   value=dict(id='d', related_devices=[])))
        self.assertEqual(obj.data['devices']['d']['related_devices'], [{'id':'b'}])

    async def test_inventory_flag_is_per_device(self):
        obj = self.obj()
        for flag in (True, False):
            await ns['execute'](obj, 'save_device', dict(revision=obj.data['revision'],
                                 value=dict(id='d', hide_from_inventory=flag)))
            restored = engine.validate_data(engine.storage_data(obj.data))
            self.assertIs(restored['devices']['d']['hide_from_inventory'], flag)
        with self.assertRaises(ValueError):
            restored['devices']['d']['hide_from_inventory'] = 'false'
            engine.validate_data(restored)
