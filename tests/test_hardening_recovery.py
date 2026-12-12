import asyncio
import logging
from types import MethodType, SimpleNamespace

from backend_test_support import DirectoryTestCase, engine, ns


class StoreRecovery(DirectoryTestCase):
    async def test_invalid_store_uses_valid_rollback_and_never_saves_empty_data(self):
        directory = self.obj()
        restored = engine.blank()
        restored['devices']['backup-device'] = {
            'id': 'backup-device', 'name': 'Gerät aus Sicherung'
        }
        saved_primary = []
        notifications = []

        class Store:
            def __init__(self, value):
                self.value = value

            async def async_load(self):
                return self.value

            async def async_save(self, value):
                saved_primary.append(value)
                self.value = value

        directory.store = Store({'schema': 99, 'revision': 0})
        directory.rollback = Store(restored)
        directory.registry = lambda areas_only=False: {'devices': []}

        async def executor(function, *args):
            return function(*args)

        directory.hass = SimpleNamespace(
            config=SimpleNamespace(path=lambda *_parts: '/nonexistent'),
            async_add_executor_job=executor
        )
        missing = object()
        keys = ('_LOGGER', 'DOMAIN', 'persistent_notification', 'purge_device_image_files')
        previous = {key:ns.get(key, missing) for key in keys}
        try:
            ns['_LOGGER'] = SimpleNamespace(error=lambda *args: None)
            ns['DOMAIN'] = 'ha_wartung'
            ns['persistent_notification'] = SimpleNamespace(
                async_create=lambda *args, **kwargs: notifications.append((args, kwargs))
            )
            ns['purge_device_image_files'] = lambda _path: None
            await ns['load'](directory)
        finally:
            for key, value in previous.items():
                if value is missing:
                    ns.pop(key, None)
                else:
                    ns[key] = value

        self.assertEqual(directory.data['devices']['backup-device']['name'], 'Gerät aus Sicherung')
        self.assertTrue(saved_primary)
        self.assertTrue(saved_primary[-1]['devices'])
        self.assertEqual(directory.store.value['devices']['backup-device']['name'], 'Gerät aus Sicherung')
        self.assertTrue(any('Daten aus Sicherung wiederhergestellt' in str(args) + str(kwargs)
                            for args, kwargs in notifications))

    async def test_invalid_store_and_rollback_raise_without_overwriting_store(self):
        directory = self.obj()
        invalid = {'schema': 99, 'revision': 0}
        saves = []

        class Store:
            def __init__(self, value):
                self.value = value

            async def async_load(self):
                return self.value

            async def async_save(self, value):
                saves.append(value)

        directory.store = Store(invalid)
        directory.rollback = Store(invalid)
        directory.registry = lambda areas_only=False: {'devices': []}

        async def executor(function, *args):
            return function(*args)

        directory.hass = SimpleNamespace(
            config=SimpleNamespace(path=lambda *_parts: '/nonexistent'),
            async_add_executor_job=executor
        )
        class NotReady(Exception):
            def __init__(self, **kwargs):
                super().__init__(kwargs["translation_key"])

        missing = object()
        keys = ('_LOGGER', 'DOMAIN', 'ConfigEntryNotReady', 'persistent_notification',
                'purge_device_image_files')
        previous = {key:ns.get(key, missing) for key in keys}
        try:
            ns.update(
                _LOGGER=SimpleNamespace(error=lambda *args: None), DOMAIN='ha_wartung',
                ConfigEntryNotReady=NotReady,
                persistent_notification=SimpleNamespace(async_create=lambda *args, **kwargs: None),
                purge_device_image_files=lambda _path: None
            )
            with self.assertRaises(NotReady):
                await ns['load'](directory)
        finally:
            for key, value in previous.items():
                if value is missing:
                    ns.pop(key, None)
                else:
                    ns[key] = value

        self.assertEqual(saves, [])
        self.assertEqual(directory.store.value, invalid)
