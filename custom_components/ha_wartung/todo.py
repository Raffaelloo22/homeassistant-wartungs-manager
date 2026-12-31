"""Read-only shopping list backed by the Wartungs-Manager directory."""

from homeassistant.components.todo import TodoItem, TodoItemStatus, TodoListEntity
from homeassistant.core import callback

from . import DOMAIN


async def async_setup_entry(hass, entry, async_add_entities):
    """Publish one shopping list per installation."""
    async_add_entities([RestockList(entry)])


class RestockList(TodoListEntity):
    """Only purchases recorded in the manager may change stock."""

    _attr_has_entity_name = True
    _attr_translation_key = "restock"
    _attr_should_poll = False
    _attr_supported_features = 0
    _attr_suggested_object_id = "wartungs_manager_nachkaufen"

    def __init__(self, entry):
        self._attr_unique_id = f"{entry.entry_id}_restock"
        self._directory = entry.runtime_data

    def _items(self):
        return [
            TodoItem(uid=key, summary=item["name"], status=TodoItemStatus.NEEDS_ACTION)
            for key, item in self._directory.data["shopping"].items()
            if not item.get("done")
        ]

    async def async_added_to_hass(self):
        await super().async_added_to_hass()
        self.async_on_remove(
            self.hass.bus.async_listen(DOMAIN + "_changed", self._refresh)
        )
        self._attr_todo_items = self._items()

    @callback
    def _refresh(self, event):
        items = self._items()
        if self._attr_todo_items != items:
            self._attr_todo_items = items
            self.async_write_ha_state()
