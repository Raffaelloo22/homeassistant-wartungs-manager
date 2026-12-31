"""Regression tests for #28, including diagnostic Matter entities."""
from types import SimpleNamespace
from unittest.mock import patch
from backend_test_support import ns, DirectoryTestCase


class BatteryResolution(DirectoryTestCase):
    def setUp(self):
        self.states = {}
        self.entities = {}
        self.hass = SimpleNamespace(states=self.states)
        registry = SimpleNamespace(entities=self.entities, async_get=self.entities.get)
        self.enterContext(patch.dict(ns, er=SimpleNamespace(async_get=lambda _: registry)))
        self.device = {'ha_device_id': 'bath', 'id': 'd'}
        self.data = {'devices': {'d': self.device}}

    def add(self, key, value='85', unit='%', kind='battery', domain='sensor', **kwargs):
        name = domain + '.' + key
        self.entities[key] = SimpleNamespace(id=key, entity_id=name, domain=domain,
            device_id=kwargs.get('device', 'bath'), disabled_by=kwargs.get('disabled'),
            device_class=None, original_device_class=kind, entity_category='diagnostic',
            unit_of_measurement=unit)
        self.states[name] = SimpleNamespace(state=value, attributes={'unit_of_measurement': unit})

    def resolve(self):
        return ns['resolve_batteries'](self.data, self.hass)['bath']

    def test_matter(self):
        self.add('badezimmer_ba_th_batterie')
        self.add('alarm', domain='binary_sensor')
        self.add('voltage', unit='V')
        self.add('count', kind=None, unit=None)
        self.add('temperature', kind='temperature')
        self.add('disabled', disabled='user')
        self.add('other', device='kitchen')
        self.assertIn('battery:d', ns['available_today_task_ids'](self.data, self.hass))
        self.assertNotIn('battery_entity_id', self.device)
        self.assertEqual(len(self.resolve()), 1)
        self.assertEqual(self.device['battery_entity_id'], 'sensor.badezimmer_ba_th_batterie')

    def test_auto_and_pin(self):
        self.add('a', 'unavailable')
        self.add('b', '0')
        self.add('c', '100')
        self.add('d', '101')
        self.device['battery_entity_id'] = 'sensor.c'
        self.assertEqual([s['valid'] for s in self.resolve()], [True, True, False, False])
        self.assertEqual(self.device['battery_entity_id'], 'sensor.c')
        self.device['battery_sensor_id'] = 'a'
        self.resolve()
        self.assertEqual(self.device['battery_entity_id'], 'sensor.a')
        self.entities['a'].entity_id = 'sensor.renamed'
        self.resolve()
        self.assertEqual(self.device['battery_entity_id'], 'sensor.renamed')
        self.entities['a'].disabled_by = 'user'
        self.resolve()
        self.assertNotIn('battery_entity_id', self.device)
        self.device['battery_sensor_id'] = 'none'
        self.resolve()
        self.assertNotIn('battery_entity_id', self.device)
        self.device.pop('battery_sensor_id')
        self.resolve()
        self.assertEqual(self.device['battery_entity_id'], 'sensor.b')

    async def test_save_and_relink(self):
        obj = self.obj()
        obj.data['devices']['d']['ha_device_id'] = 'bath'
        obj.data['devices']['d']['battery_entity_id'] = 'sensor.old'
        for fields, expected in [
                ({'battery_sensor_id': 'manual'}, 'manual'),
                ({'battery_sensor_id': 'none'}, 'none'),
                ({'battery_sensor_id': None}, None),
                ({'battery_sensor_id': 'manual'}, 'manual'),
                ({'ha_device_id': 'kitchen'}, None)]:
            await ns['execute'](obj, 'save_device', {
                'revision': obj.data['revision'], 'value': {'id': 'd', **fields}})
            self.assertEqual(obj.data['devices']['d'].get('battery_sensor_id'), expected)
        self.assertNotIn('battery_entity_id', obj.data['devices']['d'])
