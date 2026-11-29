from datetime import datetime, timedelta, timezone
from types import SimpleNamespace

from backend_test_support import DirectoryTestCase, ns


class SensorSampleFallback(DirectoryTestCase):
    def test_unavailable_sensor_does_not_replace_manual_measurement(self):
        directory = self.obj()
        directory.data.setdefault('samples', {})['r'] = {
            'value': 42, 'reported_at': (datetime.now(timezone.utc) - timedelta(days=1)).isoformat(),
            'source': 'manual'
        }
        reported = datetime.now(timezone.utc)
        state = SimpleNamespace(state='unavailable', attributes={'restored': False},
                                last_reported=reported, last_updated=reported)
        directory.hass = SimpleNamespace(states=SimpleNamespace(get=lambda _entity_id: state))
        entity = SimpleNamespace(entity_id='sensor.battery')
        registry = SimpleNamespace(async_get=lambda _identity: entity)
        ns['er'] = SimpleNamespace(async_get=lambda _hass: registry)
        ns['dt_util'].parse_datetime = datetime.fromisoformat

        self.assertEqual(ns['sample'](directory, {'id': 'r', 'sensor_registry_id': 'registry-id'}),
                         directory.data['samples']['r'])
