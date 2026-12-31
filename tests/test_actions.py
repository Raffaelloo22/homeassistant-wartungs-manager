"""Home Assistant board action tests with the real storage transaction."""
import asyncio
from datetime import datetime, timedelta, timezone
from types import SimpleNamespace
from unittest import IsolatedAsyncioTestCase
from unittest.mock import AsyncMock, MagicMock
from test_daily_plan import load_integration


class BoardActions(IsolatedAsyncioTestCase):
    def setUp(self):
        self.wm = wm = load_integration()
        self.a = wm.actions
        self.now = datetime(2026, 12, 31, 12, tzinfo=timezone.utc)
        wm.dt_util.now.return_value = self.now
        hass = MagicMock()
        self.obj = wm.Directory(hass)
        self.obj.store.async_save = AsyncMock()
        self.obj.rollback.async_save = AsyncMock()
        data = self.obj.data
        data['devices']['d'] = dict(id='d', name='Machine')
        data['rules']['r'] = dict(id='r', device_id='d', name='Filter', kind='interval',
                                  months=1, first_due='2026-12-30',
                                  consumable=dict(kind='material', id='f', quantity=1))
        data.setdefault('settings', {})['consumables'] = {'f':dict(id='f', name='Filter', unit='pcs', quantity=3, threshold=1)}
        data['today_tasks'] = dict(date='2026-12-31', rule_ids=['r'])

    def tasks(self):
        return self.a.due_tasks(self.obj, self.now)

    def payload(self):
        task, = self.tasks()
        return {k:task[k] for k in ('task_id','occurrence_id')}

    async def complete(self, fields):
        return await self.a.complete_task(self.obj, fields, self.now)

    async def test_parallel_repeat_and_undo(self):
        fields = dict(self.payload(), consume_material=True, note='done', cost=3.5, event_date='2026-12-30')
        async with self.obj.lock:
            calls = [asyncio.create_task(self.complete(fields)) for _ in range(2)]
            await asyncio.sleep(0)
        a, b = await asyncio.gather(*calls)
        self.assertEqual(a['log_id'], b['log_id'])
        self.assertCountEqual([a['already_saved'], b['already_saved']], [False, True])
        data = self.obj.data
        log, = data['logs'].values()
        self.assertEqual((log['note'], log['cost'], log['event_date']), ('done',3.5,'2026-12-30'))
        self.assertEqual(data['settings']['consumables']['f']['quantity'], 2)
        self.assertEqual(data['today_tasks']['rule_ids'], [])
        self.assertEqual(self.wm.engine.view(data['rules']['r'],self.now.date(),self.now)['due'],'2027-01-30')
        self.assertFalse(self.tasks())
        await self.obj.execute('undo_completion', {'id':a['log_id'], 'revision':data['revision']})
        self.assertNotEqual(self.payload()['occurrence_id'], fields['occurrence_id'])
        self.assertEqual(self.obj.data['settings']['consumables']['f']['quantity'],3)

    async def test_filters_and_stale(self):
        fields = self.payload()
        d = self.obj.data['devices']['d']
        for flag in ('archived','in_storage','deleted_at'):
            d[flag] = True
            self.assertEqual(self.tasks(), [])
            del d[flag]
        r = self.obj.data['rules']['r']
        for date in ('2027-01-01', '2026-02-30'):
            with self.assertRaisesRegex(ValueError,'invalid_date'):
                await self.complete(dict(fields,event_date=date))
        r['first_due'] = '2027-01-02'
        self.assertEqual(self.tasks(), [])
        r['first_due'] = '2026-12-31'
        with self.assertRaisesRegex(ValueError, 'stale_task'):
            await self.complete(fields)
        self.assertFalse(self.obj.data['logs'])
        await self.complete(self.payload())
        self.assertEqual(self.obj.data['settings']['consumables']['f']['quantity'], 3)

    async def test_rotation_and_season(self):
        r = self.obj.data['rules']['r']
        r.update(kind='rotation', steps=['Wash','Rinse'])
        self.assertEqual(self.tasks()[0]['name'], 'Wash')
        await self.complete(self.payload())
        self.assertEqual(self.obj.data['rules']['r']['rotation_step'],1)
        self.obj.data['rules']['r'] = dict(id='r', name='Winter', device_id='d', kind='season',
                                           first_cycle=2025, month=11, day=1)
        fields = self.payload()
        with self.assertRaisesRegex(ValueError, 'missing_material'):
            await self.complete(dict(fields,consume_material=True))
        await self.complete(fields)
        self.assertEqual(self.tasks()[0]['cycle'], 2026)
        self.assertTrue((await self.complete(fields))['already_saved'])
        self.assertEqual(self.tasks()[0]['cycle'], 2026)

    async def test_measurement(self):
        self.wm.er.async_get.return_value.async_get.return_value = SimpleNamespace(domain='sensor')
        self.obj.data['rules']['r'] = dict(id='r', name='Charge', device_id='d',kind='measurement',
                                          sensor_registry_id='s',threshold=20)
        self.obj.sample = lambda rule: None
        self.assertEqual(self.tasks(), [])
        self.obj.sample = lambda rule: dict(source='home_assistant',value=10,reported_at=self.now.isoformat())
        fields = self.payload()
        self.now += timedelta(seconds=1)
        self.wm.dt_util.now.return_value = self.now
        await self.complete(fields)
        self.assertFalse(self.tasks())

    async def test_registration_and_response(self):
        hass = self.obj.hass
        hass.config_entries.async_loaded_entries.return_value = [SimpleNamespace(runtime_data=self.obj)]
        register = self.a.service.async_register_admin_service
        register.reset_mock()
        self.a.register_actions(hass, 'ha_wartung')
        calls = {c.args[2]:c.args[3] for c in register.call_args_list}
        self.assertEqual((await calls['list_due_tasks'](None))['tasks'], self.tasks())
        call = SimpleNamespace(data=self.payload(),return_response=False)
        self.assertIsNone(await calls['complete_task'](call))
        call.return_response = True
        self.assertTrue((await calls['complete_task'](call))['already_saved'])
        row = (await calls['get_task'](call))['task']
        self.assertFalse(row['is_due'])
        self.assertEqual(row['due'], '2027-01-31')
        self.assertEqual(row['last_completed'], '2026-12-31')

    async def test_event_transitions(self):
        fire = self.obj.hass.bus.async_fire
        self.obj.track_tasks(initial=True)
        self.obj.track_tasks()
        fire.assert_not_called()
        fields = self.payload()
        await self.complete(fields)
        await self.complete(fields)
        self.wm.dt_util.now.return_value = self.now + timedelta(days=31)
        self.obj.track_tasks()
        self.obj.track_tasks()
        self.obj.data['rules']['r']['name'] = 'Renamed'
        self.obj.track_tasks()
        del self.obj.data['rules']['r']
        self.obj.track_tasks()
        events = [c.args for c in fire.call_args_list if c.args[0].startswith('ha_wartung.task_')]
        self.assertEqual([key.split('.')[-1] for key, row in events],
                         ['task_completed','task_due','task_updated','task_deleted'])
        self.assertEqual(events[0][1]['occurrence_id'], fields['occurrence_id'])
        self.assertTrue(all('name' not in row and row['task_id']=='r' for _,row in events))

    async def test_card_completion_context(self):
        self.obj.data['rules']['r']['review_note'] = 'Check seal'
        task, = self.tasks()
        self.assertEqual(task['review_note'], 'Check seal')
        params = dict(rule_id='r', occurrence_id=task['occurrence_id'])
        context = await self.obj.execute('completion_context', params)
        self.assertEqual(context['rules']['r']['review_note'], task['review_note'])
        self.assertNotIn('logs', context)
        self.assertNotIn('photos', context)
        payload = dict(params, revision=context['revision'], event_date=context['today'],
                       operation_id='board:'+params['occurrence_id'], consume_material=True)
        with self.assertRaises(ValueError):
            await self.obj.execute('complete', dict(payload, occurrence_id='wrong'))
        result = await self.obj.execute('complete', payload)
        self.assertEqual(self.obj.data['settings']['consumables']['f']['quantity'], 2)
        replay = await self.complete(dict(task_id='r', occurrence_id=params['occurrence_id']))
        self.assertEqual(result['id'], replay['log_id'])
        self.assertTrue(replay['already_saved'])
        with self.assertRaises(ValueError):
            await self.obj.execute('completion_context', params)
