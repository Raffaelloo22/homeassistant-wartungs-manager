from backend_test_support import DirectoryTestCase, ns


class ProtectedSaveFields(DirectoryTestCase):
    async def test_generic_saves_cannot_set_internal_lifecycle_fields(self):
        directory = self.obj()

        await ns['execute'](directory, 'save_device', {
            'revision': directory.data['revision'],
            'value': {
                'id': 'new-device', 'name': 'Neues Gerät',
                'deleted_at': '2026-11-29T00:00:00+00:00', 'predecessor_id': 'd',
                'successor_id': 'd', 'created_at': '2026-11-29T00:00:00+00:00',
                'device_updated_at': '2026-11-29T00:00:00+00:00',
                'in_storage': True, 'archived': True, 'archived_at': '2026-11-29'
            }
        })
        device = directory.data['devices']['new-device']
        for field in ('deleted_at', 'predecessor_id', 'successor_id',
                      'in_storage', 'archived', 'archived_at'):
            self.assertNotIn(field, device, field)
        self.assertNotEqual(device['created_at'], '2026-11-29T00:00:00+00:00')
        self.assertNotEqual(device['device_updated_at'], '2026-11-29T00:00:00+00:00')

        await ns['execute'](directory, 'save_rule', {
            'revision': directory.data['revision'],
            'value': {'id': 'r', 'device_id': 'd', 'name': 'Prüfen', 'kind': 'none',
                      'deleted_at': '2026-11-29T00:00:00+00:00',
                      'completion_state': {'forged': True}, 'awaiting_since': 'forged'}
        })
        rule = directory.data['rules']['r']
        for field in ('deleted_at', 'completion_state', 'awaiting_since'):
            self.assertNotIn(field, rule, field)

        await ns['execute'](directory, 'add_log', {
            'revision': directory.data['revision'],
            'value': {'device_id': 'd', 'event_date': '2026-11-29', 'kind': 'maintenance',
                      'note': 'Prüfung', 'deleted_at': '2026-11-29T00:00:00+00:00',
                      'completion_state': {'forged': True}, 'undone_at': 'forged'}
        })
        log = next(iter(directory.data['logs'].values()))
        for field in ('deleted_at', 'completion_state', 'undone_at'):
            self.assertNotIn(field, log, field)

        await ns['execute'](directory, 'save_shopping', {
            'revision': directory.data['revision'],
            'value': {'name': 'Einkauf', 'done': False, 'battery_inventory_auto': True,
                      'log_id': 'forged', 'completion_sample': {'forged': True}}
        })
        shopping = next(iter(directory.data['shopping'].values()))
        for field in ('battery_inventory_auto', 'log_id', 'completion_sample'):
            self.assertNotIn(field, shopping, field)
