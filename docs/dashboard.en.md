# Dashboard cards, actions and YAML examples

As an administrator, use the visual card editor to select a device and then a task. You can also show all due tasks or a read-only shopping list.

## Maintenance on a task board

Home Assistant administrators and automations can list due and overdue maintenance. The board uses the same saved rules as Maintenance Manager. Stored, archived and deleted devices, automatic battery alerts without a maintenance rule and tasks without a due condition are excluded.

```yaml
- action: ha_wartung.list_due_tasks
  response_variable: board
```

Each item in `board.tasks` includes `task_id`, `occurrence_id`, `device_id`, `device_name`, `name`, `due`, `status`, `cycle` and `has_material`. For rotations the name shows the current step. Measurement tasks may have a null due date. Match rows by task ID and store the occurrence ID with the displayed item. On confirmation pass both IDs from the selected item (the `selected` variable below).

```yaml
- action: ha_wartung.complete_task
  data:
    task_id: "{{ selected.task_id }}"
    occurrence_id: "{{ selected.occurrence_id }}"
    consume_material: false
  response_variable: result
```

The action records the history, updates today's selection and calculates the next due date. Optional fields are `event_date` (YYYY-MM-DD, defaults to today), `note`, `cost` and `consume_material` (enable only for linked supplies). The response includes `log_id` and `already_saved`. Retrying with the same IDs does not book a second completion. If the task changes, refresh the list and request confirmation for the new occurrence.

Use `ha_wartung.get_task` with `task_id` to retrieve a single task even before it is due. The response includes `is_due`, `last_completed`, `area` and `category` under `task`. Only the current due occurrence can be completed.

For board synchronisation, listen for `ha_wartung.task_due`, `ha_wartung.task_completed`, `ha_wartung.task_updated` and `ha_wartung.task_deleted`. Events include task, occurrence and device IDs and status. Completion also includes `log_id`. Fetch the list once at startup, then retrieve changed tasks individually or remove deleted tasks.

## Dashboard card

Register `/ha_wartung/tasks-card.js?v=1.5.0-4` as a JavaScript module resource and add a manual card with `type: custom:ha-wartung-tasks`. As an administrator you can filter by device, area and category. Expand the task hint below the device name. Select “Complete” to open the same dialog as in Maintenance Manager. Check the date, optional note, cost and the stock deduction, which is preselected for available material. The card refreshes on changes and every minute. Optionally limit the card in YAML with `task_ids` (list), `device_id`, `area` or `category`.

The read-only Maintenance Manager shopping list shows outstanding purchases. Its state is the number of open items. Record purchases and quantities in Maintenance Manager. The list updates automatically. Check the entity ID in Home Assistant.

```yaml
type: todo-list
entity: todo.wartungs_manager_nachkaufen
```

Use `task_id` on the maintenance card to show one task even before it is due. To show one shopping item, set `entity` to the to-do list and `shopping_id` to the `uid` returned by `todo.get_items` instead.
