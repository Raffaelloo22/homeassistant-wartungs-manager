"""Exercise boundaries of calendar rules, completion, import and history."""
from copy import deepcopy
from datetime import datetime, timezone
from unittest import TestCase

from backend_test_support import engine

NOW = datetime(2026, 12, 12, tzinfo=timezone.utc)


class RuleBoundaries(TestCase):
    def setUp(self):
        self.data = engine.blank()
        self.data['devices']['d'] = dict(id='d', name='Test')
        self.rule = dict(id='r', device_id='d', name='Test', kind='interval', months=1)
        self.data['rules']['r'] = self.rule

    def complete(self, **changes):
        options = dict(operation_id='one', event_date='2026-12-10', now=NOW,
                       expected_revision=self.data['revision'])
        return engine.complete(self.data, 'r', **dict(options, **changes))

    def test_reject_invalid_rules(self):
        season = dict(kind='season', month=2, day=28)
        rotation = dict(kind='rotation', steps=['A','B'])
        measurement = dict(kind='measurement', sensor_registry_id='s', threshold=20)
        for changes in (
            dict(device_id=''), dict(consumables_by_step={'missing':None}), dict(kind='bad'),
            dict(days=True), dict(season, day=None), dict(season, first_cycle=0),
            dict(season, weekday=7), dict(season, day=30), dict(rotation, steps=['']),
            dict(rotation, months=121), dict(rotation, rotation_step=-1),
            dict(measurement, threshold=None), dict(measurement, target_value=19),
            dict(first_due_period='12.26'), dict(first_due_period='2026-13'),
        ):
            with self.subTest(changes=changes), self.assertRaises(ValueError):
                engine.validate_rule(dict(self.rule, **changes))

    def test_calendar(self):
        def view(**changes):
            rule = dict(self.rule, **changes)
            engine.validate_rule(rule)
            return engine.view(rule, NOW.date(), NOW)
        self.assertEqual(view(archived=True)['status'], 'archived')
        self.assertEqual(view(last_completed='2026-01-31')['due'], '2026-02-28')
        self.assertEqual(view(kind='season', month=11, day=1, first_cycle=2026,
                              completed_cycles=[2026], weekday=5)['due'], '2027-10-30')
        for month, status in [('2026-11','overdue'), ('2026-12','due'), ('2027-01','scheduled')]:
            self.assertEqual(view(first_due_period=month)['status'], status)
        self.assertEqual(engine.view(dict(self.rule,kind='measurement'),NOW.date(),NOW,
                                     {'source':'home_assistant'})['status'], 'measurement_pending')

    def test_reject_invalid_completions(self):
        for changes in (dict(expected_revision=99),dict(event_date='2027-01-01'),dict(cost=-1)):
            with self.assertRaises(ValueError):
                self.complete(**changes)
        for changes in (dict(deleted_at='2026-01-01'), dict(archived=True),
                        dict(kind='rotation',rotation_step=1),
                        dict(kind='rotation',last_completed='2026-12-11'),
                        dict(kind='season',completed_cycles=[0])):
            self.data['rules']['r'] = dict(self.rule, **changes)
            with self.assertRaises(ValueError):
                self.complete(cycle=0)
        self.data['rules']['r'] = dict(self.rule, kind='season', completed_cycles=[2026])
        with self.assertRaises(ValueError):
            self.complete(cycle=2026)
        self.assertFalse(self.data['logs'])

    def test_rotation_cannot_be_reordered_by_edit(self):
        self.rule.update(kind='rotation', steps=['A','B'])
        self.data, first = self.complete(cycle=0, shopping='Filter')
        self.assertEqual(next(iter(self.data['shopping'].values()))['log_id'], first)
        self.data, second = self.complete(cycle=1, operation_id='two', event_date='2026-12-11')
        for changes in (dict(event_date='2026-12-12'), dict(note=12), dict(cost=True),
                        dict(kind='missing'),dict(kind='purchase'),dict(rule_id='fake'),
                        dict(event_date='2028-01-01'),dict(event_period='2026')):
            with self.subTest(changes=changes), self.assertRaises(ValueError):
                engine.edit_log(self.data, first, changes, NOW)
        updated = engine.edit_log(self.data, first, {'cost':8}, NOW)
        self.assertEqual(updated['logs'][first]['cost'], 8)
        rolled = engine.delete_log(updated, second, NOW)
        self.assertEqual(rolled['rules']['r']['rotation_step'], 1)
        with self.assertRaises(ValueError):
            engine.edit_log(rolled, second, {'cost':1}, NOW)
        rolled['devices']['d']['deleted_at'] = NOW.isoformat()
        for method, args in [(engine.delete_log, (first,NOW)), (engine.edit_log,(first,{},NOW))]:
            with self.assertRaises(ValueError):
                method(rolled,*args)

    def test_undo_season_and_measurement(self):
        self.rule.update(kind='season',month=12,day=1)
        data, log = self.complete(cycle=2026)
        self.assertEqual(engine.delete_log(data,log,NOW)['rules']['r']['completed_cycles'], [])
        self.rule.update(kind='measurement', sensor_registry_id='s',threshold=20,
                         awaiting_since='2025-12-01T00:00:00+00:00')
        data, log = self.complete()
        data['logs'][log]['completion_sample'] = {'before':{'value':19}, 'after':{'value':85}}
        data['samples'] = {'r':{'value':85}}
        rolled = engine.delete_log(data,log,NOW)
        self.assertEqual(rolled['samples']['r']['value'],19)
        self.assertEqual(rolled['rules']['r']['awaiting_since'], self.rule['awaiting_since'])

    def test_invalid_imports(self):
        for changes in (dict(logs=[]),dict(today_tasks={'rule_ids':[42]}),
                        dict(today_tasks={'completed':{'log':None}})):
            with self.assertRaises(ValueError):
                engine.validate_data(dict(self.data, **changes))
        for collection, value in [('bad', {}), ('devices',{'id':'d'}),
                                  ('rules',dict(self.rule,id='new',device_id='lost'))]:
            with self.assertRaises(ValueError):
                engine.import_new(self.data,[dict(source_key='test',collection=collection,value=value)])
        before = deepcopy(self.data)
        self.data['devices']['d']['deleted_at'] = NOW.isoformat()
        _,counts = engine.import_new(self.data,[dict(source_key='test',collection='devices',
                                                      value=before['devices']['d'])])
        self.assertEqual(counts['existing'],1)
