"""Daily plan and Home Assistant boundary tests with in-memory registries."""
import importlib
import sys
import unittest
from datetime import datetime, timedelta, timezone
from types import SimpleNamespace
from unittest.mock import AsyncMock, MagicMock, patch

from backend_test_support import ROOT


def load_integration():
    modules = {name: MagicMock() for name in (
        'probatio', 'homeassistant.const', 'homeassistant.components', 'homeassistant.components.http',
        'homeassistant.config_entries', 'homeassistant.core', 'homeassistant.helpers',
        'homeassistant.exceptions', 'homeassistant.helpers.event',
        'homeassistant.helpers.storage', 'homeassistant.util')}
    ws = modules['homeassistant.components'].websocket_api
    ws.websocket_command.return_value = ws.require_admin = ws.async_response = lambda fn: fn
    with patch.dict(sys.modules, modules), patch.object(sys, 'path', [str(ROOT), *sys.path]):
        return importlib.import_module('custom_components.ha_wartung')


class DailyPlan(unittest.IsolatedAsyncioTestCase):
    def setUp(self):
        self.wm = wm = load_integration()
        self.now = datetime(2026, 12, 12, 23, 55, tzinfo=timezone.utc)
        wm.dt_util.now.return_value = self.now
        wm.dt_util.parse_datetime.side_effect = lambda value: datetime.fromisoformat(value) if value else None
        self.hass = MagicMock()
        self.hass.config.time_zone = 'UTC'
        self.obj = obj = wm.Directory(self.hass)
        obj.store.async_save = AsyncMock()
        obj.rollback.async_save = AsyncMock()
        obj.data['devices']['d'] = dict(id='d', name='Schloss')
        obj.data['rules']['r'] = dict(id='r', name='Aufladen', device_id='d', kind='measurement',
                                     sensor_registry_id='sensor', threshold=20, target_value=80)
        obj.data['today_tasks'] = dict(date='2026-12-12', rule_ids=['r'])
        self.sensor = SimpleNamespace(domain='sensor', device_id='ha', entity_id='sensor.charge')
        wm.er.async_get.return_value.async_get.return_value = self.sensor
        self.state = SimpleNamespace(state='19', last_reported=self.now, attributes={})
        self.hass.states.get.return_value = self.state

    async def test_target_then_midnight(self):
        obj = self.obj
        await obj.tick(None)
        self.assertFalse(obj.data['logs'])
        self.state.state = '80'
        await obj.tick(None)
        self.assertFalse(obj.data['logs'], 'same report must not complete the task')
        self.state.last_reported += timedelta(minutes=1)
        self.wm.dt_util.now.return_value = self.state.last_reported
        await obj.tick(None)
        await obj.tick(None)
        log, = obj.data['logs']
        plan = obj.snapshot()['today_tasks']
        self.assertEqual(plan, dict(date='2026-12-12', rule_ids=[], completed={log:'r'}))
        self.wm.dt_util.now.return_value = self.now + timedelta(minutes=5)
        await obj.tick(None)
        self.assertEqual(obj.data['today_tasks'], dict(date='2026-12-13', rule_ids=[]))
        self.assertIn(log, obj.data['logs'])

    async def test_invalid_reports_do_not_count(self):
        for sample in (None, {'source':'manual'}, {'source':'home_assistant'},
                       dict(source='home_assistant', value='nan', reported_at=self.now.isoformat()),
                       dict(source='home_assistant', value=5, reported_at=(self.now+timedelta(days=1)).isoformat())):
            with patch.object(self.obj, 'sample', return_value=sample):
                await self.obj.process_measurement_targets(self.now)
        self.obj.store.async_save.assert_not_awaited()

    async def test_notification_language(self):
        self.hass.config.language = 'fr-CH'
        self.obj.data['shopping']['s'] = dict(name='Filter', done=False)
        for language, label in (('auto', 'À acheter'), ('en', 'To buy'), ('de', 'Nachkaufen')):
            self.obj.data.setdefault('settings', {})['language'] = language
            await self.obj.digest()
            body = self.wm.persistent_notification.async_create.call_args.args[1]
            self.assertIn(label, body)
            self.assertIn('Schloss', body)

    async def test_snapshot_and_summary(self):
        self.obj.data['shopping']['s'] = dict(name='Filter', done=False)
        self.assertEqual(await self.obj.digest(), dict(tasks=1, shopping=1))
        self.assertIn('Schloss', self.wm.persistent_notification.async_create.call_args.args[1])
        snapshot = await self.obj.execute('get', {})
        self.assertEqual(snapshot['views'][0]['status'], 'due')
        self.obj.data['devices']['d']['in_storage'] = True
        self.assertEqual(self.obj.snapshot()['views'][0]['status'], 'archived')
        self.assertEqual(await self.obj.execute('registry', {}), dict(devices=[], sensors=[], areas=[], area_names={}))

    async def test_registry_ownership(self):
        from copy import deepcopy
        data = deepcopy(self.obj.data)
        data['devices']['d']['ha_device_id'] = 'other'
        with self.assertRaisesRegex(ValueError, 'gehört'):
            self.obj.validate_registry_links(data)
        self.sensor.domain = 'light'
        with self.assertRaisesRegex(ValueError, 'Sensorzuordnung'):
            self.obj.validate_registry_links(data)
        self.wm.dr.async_get.return_value.async_get.return_value = None
        self.wm.er.async_get.return_value.async_get.return_value = None
        with self.assertRaisesRegex(ValueError, 'existiert'):
            self.obj.validate_registry_links(data)
        self.obj.validate_registry_links(data, allow_missing=True)

    async def test_unloaded_and_active_websocket(self):
        self.hass.http.async_register_static_paths = AsyncMock()
        await self.wm.async_setup(self.hass, {})
        connection = MagicMock()
        request = dict(id=1, action='get', payload={'fields':['today_tasks']})
        loaded = self.hass.config_entries.async_loaded_entries
        loaded.return_value = []
        await self.wm.ws_request(self.hass, connection, request)
        self.assertEqual(connection.send_error.call_args.args[1], 'not_loaded')
        loaded.return_value = [SimpleNamespace(runtime_data=self.obj)]
        await self.wm.ws_request(self.hass, connection, request)
        connection.send_result.assert_called_once_with(1, {'today_tasks':self.obj.data['today_tasks']})
        request['payload']['fields'] = ['bad']
        await self.wm.ws_request(self.hass, connection, request)
        self.assertEqual(connection.send_error.call_args.args[1], 'invalid_request')
        self.hass.config_entries.async_unload_platforms = AsyncMock(return_value=True)
        self.assertTrue(await self.wm.async_unload_entry(self.hass, loaded.return_value[0]))
        self.wm.frontend.async_remove_panel.assert_called_once_with(self.hass, 'wartung')

    async def call(self, action, **payload):
        return await self.obj.execute(action, dict(revision=self.obj.data['revision'], **payload))

    async def reject(self, action, **payload):
        from copy import deepcopy
        before = deepcopy(self.obj.data)
        with self.subTest(action=action, payload=payload), self.assertRaises(ValueError):
            await self.call(action, **payload)
        self.assertEqual(self.obj.data, before)

    async def test_selection_guards(self):
        await self.reject('set_today_tasks', rule_ids=[None])
        await self.reject('set_today_tasks', rule_ids=['r'], date='2026-12-11')
        await self.reject('set_today_tasks', rule_ids=['missing'], date='2026-12-12')
        with self.assertRaises(ValueError):
            await self.obj.execute('set_today_tasks', dict(revision=99))
        await self.reject('unknown')
        await self.reject('preferences', value=[])
        await self.reject('preferences', value={'language':'unknown'})
        await self.reject('add_log', value=dict(device_id='d', kind='maintenance', event_date='2027-01-01'))
        await self.reject('replace_device', id='d', date='2027-01-01')
        await self.reject('archive_device', id='d', date='2027-01-01')
        await self.reject('delete_rule', id='r')
        await self.reject('delete_log', id='unknown')
        await self.reject('undo_completion', id='unknown')
        await self.reject('delete_consumable', id='unknown', confirmed=True)

    async def test_import_and_bulk_preserve_records(self):
        import json
        seed = dict(records=[dict(source_key='fixture',collection='devices',value=dict(id='x',name='Box'))])
        self.hass.async_add_executor_job = AsyncMock(return_value=json.dumps(seed))
        preview = await self.call('import_seed_preview')
        self.assertEqual(preview['counts']['new'],1)
        self.assertNotIn('x',self.obj.data['devices'])
        await self.call('import_seed')
        self.assertIn('x',self.obj.data['devices'])
        self.assertEqual((await self.call('test_digest'))['tasks'],1)
        await self.call('initial_capture_preview')
        selected = [dict(ha_device_id='ha', sensor_registry_id='sensor')]
        rule = dict(kind='measurement', name='Test', threshold=10)
        device = self.wm.dr.async_get.return_value.async_get
        device.return_value = None
        await self.reject('bulk',devices=selected,rule=rule)
        device.return_value = SimpleNamespace(id='ha', name='A', name_by_user=None, manufacturer=None, model=None)
        for _ in range(2):
            await self.call('bulk',devices=selected,rule=rule)
        self.assertEqual(len(self.obj.data['rules']),2)
        self.assertEqual(len(self.obj.data['devices']),3)

    async def test_keep_cycles_and_replace(self):
        await self.call('complete', rule_id='r', operation_id='charge')
        await self.call('save_rule', value=dict(id='r',device_id='d',kind='season',month=12,day=12))
        self.assertEqual(self.obj.data['rules']['r']['completed_cycles'],[2026])
        self.assertEqual(next(iter(self.obj.data['logs'].values()))['cycle'],2026)
        result=await self.call('replace_device', id='d', value=dict(id='new',name='Schloss 2'))
        self.assertEqual(result['id'],'new')
        self.assertTrue(self.obj.data['devices']['d']['archived'])

    async def test_invalid_categories(self):
        await self.reject('delete_category', confirmed=True, name='missing')
        await self.reject('delete_category',confirmed=True,name=self.wm.DEFAULT_DEVICE_CATEGORIES[0],device_ids=['lost'])
        await self.reject('save_categories',categories=[' A'])
        await self.reject('save_categories',categories=['A'],rename=True)
        await self.reject('save_categories',categories=['A'],rename={'from':'missing','to':'A'})
        await self.reject('save_categories',categories=['A'],rename={'from':self.wm.DEFAULT_DEVICE_CATEGORIES[0],'to':'A'})

    async def test_invalid_inventory_and_orders(self):
        for payload in (dict(no_restock={'AA':1}),dict(rechargeable=[]),dict(),
                        dict(stocks={'':2}),dict(rechargeable={'missing':True}),
                        dict(notes={'missing':'abc'}),dict(no_restock={'missing':False})):
            await self.reject('battery_inventory',**payload)
        await self.call('battery_inventory',stocks={'AA':0},rechargeable={'AA':True},no_restock={'AA':True})
        self.assertIn('AA',self.obj.data['settings']['battery_rechargeable_types'])
        await self.call('battery_inventory',rechargeable={'AA':False},no_restock={'AA':False})
        self.assertNotIn('AA',self.obj.data['settings']['battery_rechargeable_types'])
        await self.reject('battery_purchase',id='missing')
        await self.reject('battery_purchase',id='battery-stock:AA')
        await self.reject('battery_purchase',id='battery-stock:AA',operation_id='op',quantity=0)
        for material in ({},dict(id='m'),dict(id='m',name='Filter')):
            await self.reject('save_consumable',value=material)
        await self.reject('consumable_purchase',id='missing')
        await self.call('save_consumable',value=dict(id='m',name='Filter',quantity=1,unit='Stück',threshold=1))
        order=next(k for k,v in self.obj.data['shopping'].items() if v.get('consumable_id')=='m')
        await self.reject('consumable_purchase',id=order)
        for amount in (-1,100000):
            await self.reject('consumable_purchase',id=order,operation_id='op',quantity=amount)


    async def test_edits_and_manual_readings(self):
        for changes in (dict(name=''),dict(battery_quantity=0),dict(related_devices='bad')):
            await self.reject('save_device',value=dict(changes,id='d'))
        await self.reject('battery_replacement',value={'device_id':'missing'})
        await self.reject('battery_replacement',value={'device_id':'d'})
        await self.reject('measurement',rule_id='r',value='nan')
        await self.call('measurement',rule_id='r',value=28)
        self.assertEqual(self.obj.data['samples']['r']['value'],28)
        self.obj.data['rules']['r']['measurement_armed_at']=self.now.isoformat()
        await self.call('save_rule',value=dict(id='r',device_id='d',name='Akku laden'))
        self.assertEqual(self.obj.data['rules']['r']['measurement_armed_at'],self.now.isoformat())
        self.obj.data['devices']['d']['in_storage']=True
        await self.obj.process_measurement_targets(self.now)
        self.assertFalse(self.obj.data['logs'])

    async def test_sanitise_active_and_stale_selections(self):
        data=self.obj.data
        data['today_tasks']['completed']={'missing':'r'}
        self.wm.sanitize_today_task_selection(data,'2026-12-12')
        self.assertNotIn('completed',data['today_tasks'])
        self.wm.er.async_get.return_value.async_get.return_value=None
        self.obj.validate_registry_links(data)
        from copy import deepcopy
        new=deepcopy(data)
        new['rules']['r']['sensor_registry_id']='lost'
        with self.assertRaisesRegex(ValueError,'Sensorzuordnung'):
            self.obj.validate_registry_links(new)
        await self.call('delete_device',id='d',confirmed=True)
        self.assertEqual(self.obj.snapshot()['views'],[])
        await self.reject('save_rule',value=dict(id='r',device_id='d'))
