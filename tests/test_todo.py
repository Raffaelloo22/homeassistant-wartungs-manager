"""Exercise the read-only list with the same bus listener used by Home Assistant."""
import importlib
import sys
from types import SimpleNamespace
from unittest import IsolatedAsyncioTestCase
from unittest.mock import Mock, patch

from test_daily_plan import load_integration


class ShoppingListTest(IsolatedAsyncioTestCase):
    async def test_live_list_and_unsubscribe(self):
        wm = load_integration()

        class Entity:
            async def async_added_to_hass(self):
                pass

        platform = SimpleNamespace(TodoItem=SimpleNamespace, TodoListEntity=Entity,
                                   TodoItemStatus=SimpleNamespace(NEEDS_ACTION='open'))
        with patch.dict(sys.modules, {
            wm.__name__:wm, "homeassistant.components.todo":platform,
            "homeassistant.core":SimpleNamespace(callback=lambda fn:fn),
        }):
            todo = importlib.import_module(wm.__name__ + ".todo")
        hass = Mock()
        directory = SimpleNamespace(data={"shopping":{
            "f":{"name":"Filter", "done":False, "notes":"private"},
            "old":{"name":"Old", "done":True},
        }})
        entry = SimpleNamespace(entry_id="one", runtime_data=directory)
        add = Mock()
        await todo.async_setup_entry(hass, entry, add)
        entity, = add.call_args.args[0]
        entity.hass = hass
        entity.async_on_remove = Mock()
        entity.async_write_ha_state = Mock()
        await entity.async_added_to_hass()
        self.assertEqual(entity._attr_supported_features, 0)
        self.assertEqual(vars(entity._attr_todo_items[0]), dict(uid="f", summary="Filter", status="open"))
        self.assertEqual(len(entity._attr_todo_items), 1)
        event, update = hass.bus.async_listen.call_args.args
        self.assertEqual(event, "ha_wartung_changed")
        entity.async_on_remove.assert_called_once_with(hass.bus.async_listen.return_value)
        update(None)
        entity.async_write_ha_state.assert_not_called()
        directory.data = {"shopping":{"b":{"name":"AA batteries"}}}
        update(None)
        self.assertEqual(entity._attr_todo_items[0].uid, "b")
        entity.async_write_ha_state.assert_called_once()
        directory.data["shopping"]["b"]["done"] = True
        update(None)
        self.assertEqual(entity._attr_todo_items, [])
