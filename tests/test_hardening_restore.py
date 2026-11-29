from types import MethodType, SimpleNamespace

from backend_test_support import DirectoryTestCase, engine, ns


class RestoreMissingRegistryLinks(DirectoryTestCase):
    async def test_restore_accepts_missing_device_and_sensor_registry_entries(self):
        directory = self.obj()
        directory.hass = object()
        empty_registry = SimpleNamespace(async_get=lambda _identity: None)
        ns['dr'] = SimpleNamespace(async_get=lambda _hass: empty_registry)
        ns['er'] = SimpleNamespace(async_get=lambda _hass: empty_registry)
        directory.validate_registry_links = MethodType(ns['validate_registry_links'], directory)
        backup = engine.blank()
        backup['devices'] = {
            'old-device': {
                'id': 'old-device', 'name': 'Altes Gerät', 'ha_device_id': 'missing-ha-device'
            }
        }
        backup['rules'] = {
            'measurement': {
                'id': 'measurement', 'device_id': 'old-device', 'name': 'Batteriestand',
                'kind': 'measurement', 'threshold': 20, 'sensor_registry_id': 'missing-sensor'
            }
        }

        await ns['execute'](directory, 'restore', {
            'revision': directory.data['revision'], 'value': backup
        })

        self.assertEqual(directory.data['devices']['old-device']['ha_device_id'], 'missing-ha-device')
        self.assertEqual(directory.data['rules']['measurement']['sensor_registry_id'], 'missing-sensor')
