from copy import deepcopy
from datetime import datetime, timezone
import unittest

from backend_test_support import engine


class DeleteCompletionState(unittest.TestCase):
    def test_delete_measurement_completion_restores_prior_sample_and_wait_marker(self):
        now = datetime(2026, 11, 29, 10, tzinfo=timezone.utc)
        previous_sample = {'value': 55, 'reported_at': '2026-11-28T10:00:00+00:00', 'source': 'manual'}
        next_sample = {'value': 18, 'reported_at': now.isoformat(), 'source': 'manual'}
        data = engine.blank()
        data['devices']['d'] = {'id': 'd', 'name': 'Türsensor'}
        data['rules']['r'] = {
            'id': 'r', 'device_id': 'd', 'name': 'Aufladen', 'kind': 'measurement',
            'threshold': 20, 'sensor_registry_id': 'sensor-registry',
            'awaiting_since': '2026-11-27T08:00:00+00:00'
        }
        data.setdefault('samples', {})['r'] = deepcopy(previous_sample)
        data, identity = engine.complete(
            data, 'r', event_date=now.date().isoformat(), now=now,
            operation_id='measurement-completion', expected_revision=data['revision'],
            note='Aufgeladen'
        )
        data['logs'][identity]['completion_sample'] = {
            'before': deepcopy(previous_sample), 'after': deepcopy(next_sample)
        }
        data['samples']['r'] = deepcopy(next_sample)

        deleted = engine.delete_log(data, identity, now)

        self.assertEqual(deleted['samples']['r'], previous_sample)
        self.assertEqual(deleted['rules']['r']['awaiting_since'], '2026-11-27T08:00:00+00:00')

    def test_delete_old_completion_keeps_a_newer_sample_and_wait_marker(self):
        now = datetime(2026, 11, 29, 10, tzinfo=timezone.utc)
        data = engine.blank()
        data['devices']['d'] = {'id': 'd', 'name': 'Türsensor'}
        data['rules']['r'] = {
            'id': 'r', 'device_id': 'd', 'name': 'Aufladen', 'kind': 'measurement',
            'threshold': 20, 'sensor_registry_id': 'sensor-registry'
        }
        data, identity = engine.complete(
            data, 'r', event_date='2026-11-28', now=now,
            operation_id='old-completion', expected_revision=data['revision'], note='Aufgeladen'
        )
        older_state = data['rules']['r']['awaiting_since']
        data['rules']['r']['awaiting_since'] = '2026-11-29T09:00:00+00:00'
        newer_sample = {'value': 62, 'reported_at': '2026-11-29T09:00:00+00:00', 'source': 'manual'}
        data.setdefault('samples', {})['r'] = newer_sample
        data['logs'][identity]['completion_sample'] = {
            'before': None,
            'after': {'value': 18, 'reported_at': older_state, 'source': 'manual'}
        }

        deleted = engine.delete_log(data, identity, now)

        self.assertEqual(deleted['samples']['r'], newer_sample)
        self.assertEqual(deleted['rules']['r']['awaiting_since'], '2026-11-29T09:00:00+00:00')
