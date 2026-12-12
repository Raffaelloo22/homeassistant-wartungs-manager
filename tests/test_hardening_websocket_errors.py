import ast
import logging
import unittest
from types import SimpleNamespace

from backend_test_support import ROOT


class WebsocketErrorMessages(unittest.IsolatedAsyncioTestCase):
    async def test_missing_required_field_returns_generic_user_message(self):
        source = ast.parse((ROOT / 'custom_components/ha_wartung/__init__.py').read_text())
        function = next(node for node in source.body
                        if isinstance(node, ast.AsyncFunctionDef) and node.name == 'ws_request')
        function.decorator_list = []
        module = ast.Module(body=[function], type_ignores=[])
        ast.fix_missing_locations(module)
        namespace = {
            'DOMAIN': 'ha_wartung', '_LOGGER': logging.getLogger(__name__)
        }
        exec(compile(module, str(ROOT / 'custom_components/ha_wartung/__init__.py'), 'exec'), namespace)
        errors = []

        class Directory:
            async def execute(self, _action, _payload):
                raise KeyError('private field detail')

        entry = SimpleNamespace(runtime_data=Directory())
        hass = SimpleNamespace(config_entries=SimpleNamespace(
            async_loaded_entries=lambda domain: [entry]))
        connection = SimpleNamespace(send_error=lambda *args: errors.append(args))

        await namespace['ws_request'](hass, connection, {
            'id': 4, 'action': 'delete_log', 'payload': {}
        })

        self.assertEqual(errors, [(4, 'invalid_request', 'Ungültige Anfrage. Bitte Ansicht aktualisieren.')])
