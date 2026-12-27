"""Purchases live in device history only."""
from backend_test_support import DirectoryTestCase, deepcopy, engine, ns


class PurchaseDate(DirectoryTestCase):
    def test_legacy_purchase_is_migrated_once(self):
        for fields, expected in [
            (dict(purchase_date='2025-02-01', purchase_period='2025'), {'event_date':'2025-02-01'}),
            (dict(purchase_period='2024-11'), {'event_period':'2024-11'}),
            (dict(purchase_period='2012'), {'event_period':'2012'}),
            (dict(purchase_date=None), {}),
        ]:
            data = self.obj().data
            data['devices']['d'].update(fields)
            engine.sanitize_directory(data)
            self.assertNotIn('purchase_date', data['devices']['d'])
            self.assertNotIn('purchase_period', data['devices']['d'])
            events = [e for e in data['logs'].values() if e['kind']=='purchase']
            self.assertEqual(len(events), int(bool(expected)))
            if expected:
                self.assertEqual(events[0]['device_id'], 'd')
                self.assertLessEqual(expected.items(), events[0].items())
            self.assertEqual(engine.sanitize_directory(deepcopy(data)), data)

    def test_keep_existing_purchases_including_partial_dates(self):
        for date in ['2024-01-01', None]:
            data = self.obj().data
            data['devices']['d']['purchase_date'] = '2026-03-23'
            data['logs']['buy'] = dict(id='buy', device_id='d', event_date=date, kind='purchase', cost=15)
            before = deepcopy(data['logs'])
            engine.sanitize_directory(data)
            if date is None:
                before['buy']['event_date'] = '2026-03-23'
            else:
                self.assertEqual(data['devices']['d']['legacy_purchase'], {'event_date':'2026-03-23'})
            self.assertEqual(before, data['logs'])
            self.assertNotIn('purchase_date', data['devices']['d'])

    async def test_add_and_edit_purchase_never_recreate_device_field(self):
        obj = self.obj()
        await ns['execute'](obj,'add_log',dict(revision=obj.data['revision'], value=dict(
            id='buy',device_id='d',kind='purchase',event_date='2026-03-23')))
        self.assertNotIn('purchase_date',obj.data['devices']['d'])
        await ns['execute'](obj,'edit_log',dict(revision=obj.data['revision'],id='buy',
            value={'event_date':'2026-03-24'}))
        self.assertNotIn('purchase_date',obj.data['devices']['d'])
        self.assertEqual(obj.data['logs']['buy']['event_date'],'2026-03-24')

    async def test_invalid_entry_does_not_change_device(self):
        obj = self.obj()
        before = deepcopy(obj.data)
        with self.assertRaises(ValueError):
            await ns['execute'](obj,'add_log',dict(revision=obj.data['revision'], value=dict(
                id='buy',device_id='d',kind='purchase',event_date='not-a-date')))
        self.assertEqual(obj.data,before)
