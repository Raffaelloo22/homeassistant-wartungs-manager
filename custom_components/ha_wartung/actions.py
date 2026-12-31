"""Admin-only Home Assistant actions for synchronising scheduled maintenance."""
from hashlib import sha256
import json
import re

import probatio as vol
from homeassistant.core import SupportsResponse
from homeassistant.exceptions import ServiceValidationError
from homeassistant.helpers import service
from homeassistant.util import dt as dt_util

from . import engine
from .materials import rule_link


def task_rows(directory, now, task_id=None):
    """Resolve the same device, area, status and rotation step as the panel."""
    data = directory.data
    events = {}
    for event in data['logs'].values():
        key = event.get('rule_id')
        if key and 'completion_state' in event:
            events.setdefault(key, []).append(event['id'])
    registry = directory.registry(areas_only=True)
    areas = {item['id']: item.get('area') for item in registry['devices']}
    rows = {}
    for key, rule in data['rules'].items():
        if task_id is not None and key != task_id:
            continue
        device = data['devices'].get(rule['device_id'])
        if not device or rule.get('deleted_at') or device.get('deleted_at'):
            continue
        sample = directory.sample(rule) if rule['kind'] == 'measurement' else None
        view = engine.view(rule, now.date(), now, sample)
        if device.get('archived') or device.get('archived_at') or device.get('in_storage'):
            view['status'] = 'archived'
        material = rule_link(rule)
        # Arming a target is internal bookkeeping, not a new occurrence.
        config = {k:v for k,v in rule.items() if k != 'measurement_armed_at'}
        generation = [config, view['due'], view['cycle'], sorted(events.get(key, []))]
        if material and material['kind'] == 'battery':
            generation.append(device.get('battery_quantity'))
        occurrence = sha256(json.dumps(generation, sort_keys=True).encode()).hexdigest()
        area = (areas.get(device['ha_device_id']) if device.get('ha_device_id')
                else registry['area_names'].get(device.get('manual_area_id')))
        model = data.get('device_types', {}).get(device.get('device_type_id'), {})
        rows[key] = dict(task_id=key, occurrence_id=occurrence, device_id=device['id'],
                         device_name=device['name'], name=view.get('task_name', rule['name']),
                         due=view['due'], status=view['status'], cycle=view['cycle'],
                         category=model.get('category', device.get('category')), area=area,
                         review_note=rule.get('review_note') or '',
                         kind=rule['kind'], last_completed=rule.get('last_completed'),
                         has_material=bool(material), is_due=view['status'] in ('due', 'overdue'))
    return rows


def due_tasks(directory, now, task_id=None):
    rows = task_rows(directory, now, task_id)
    return sorted((row for row in rows.values() if row['is_due']),
                  key=lambda t: (t['due'] or '9999-12-31', t['device_name'], t['task_id']))


def publish_changes(directory, completed=(), *, initial=False):
    """Publish only IDs and status, never user text, notes, costs or sensor values."""
    current = task_rows(directory, dt_util.now())
    previous = directory.task_snapshot
    directory.task_snapshot = current
    if initial:
        return

    def emit(kind, row, **extra):
        payload = {k:row[k] for k in ('task_id', 'occurrence_id', 'device_id', 'status')}
        directory.hass.bus.async_fire('ha_wartung.task_' + kind, {**payload, **extra})

    finished = set()
    for log_id in completed:
        key = directory.data['logs'][log_id]['rule_id']
        finished.add(key)
        emit('completed', previous.get(key) or current[key], status='completed', log_id=log_id)
    for key in previous.keys() - current.keys():
        emit('deleted', previous[key], status='deleted')
    for key, row in current.items():
        old = previous.get(key)
        if row == old:
            continue
        if row['is_due'] and (not old or not old['is_due'] or key in finished
                              or (old['due'], old['cycle']) != (row['due'], row['cycle'])):
            emit('due', row)
        elif key not in finished:
            emit('updated', row)


async def complete_task(directory, fields, now):
    """Dispatch through the panel's locked, revision-checked stock and history transaction."""
    key, occurrence = fields['task_id'], fields['occurrence_id']
    operation = 'board:' + occurrence
    data = directory.data
    existing = data['operations'].get(operation)
    if existing:
        if data['logs'].get(existing, {}).get('rule_id') != key:
            raise ValueError('stale_task')
        return {'log_id': existing, 'already_saved': True}
    matches = due_tasks(directory, now, key)
    if not matches or matches[0]['occurrence_id'] != occurrence:
        raise ValueError('stale_task')
    date = fields.get('event_date', now.date().isoformat())
    if not re.fullmatch(r'[0-9]{4}-[0-9]{2}-[0-9]{2}', date):
        raise ValueError('invalid_date')
    try:
        actual = engine.parse_date(date)
    except ValueError:
        raise ValueError('invalid_date') from None
    last = data['rules'][key].get('last_completed')
    if actual > now.date() or (last and actual < engine.parse_date(last)):
        raise ValueError('invalid_date')
    if fields.get('consume_material') and not matches[0]['has_material']:
        raise ValueError('missing_material')
    result = await directory.execute('complete', dict(
        rule_id=key, revision=data['revision'], operation_id=operation,
        cycle=matches[0]['cycle'], event_date=date, note=fields.get('note', ''),
        cost=fields.get('cost'), consume_material=fields.get('consume_material', False)))
    return {'log_id': result['id'], 'already_saved': result.get('already_saved', False)}


def register_actions(hass, domain):
    """Resolve the loaded entry per call so the handlers survive reloads."""
    def directory():
        entries = hass.config_entries.async_loaded_entries(domain)
        if len(entries) != 1 or entries[0].runtime_data is None:
            raise ServiceValidationError(translation_domain=domain, translation_key='not_loaded')
        return entries[0].runtime_data

    async def list_due(call):
        return {'tasks': due_tasks(directory(), dt_util.now())}

    async def get_task(call):
        key = call.data['task_id']
        row = task_rows(directory(), dt_util.now(), key).get(key)
        if row is None:
            raise ServiceValidationError(translation_domain=domain, translation_key='task_not_found')
        return {'task': row}

    async def complete(call):
        try:
            result = await complete_task(directory(), call.data, dt_util.now())
        except ValueError as exc:
            key = str(exc)
            if key not in ('stale_task', 'missing_material', 'invalid_date'):
                key = 'completion_failed'
            raise ServiceValidationError(translation_domain=domain, translation_key=key) from exc
        return result if call.return_response else None

    service.async_register_admin_service(
        hass, domain, 'list_due_tasks', list_due, supports_response=SupportsResponse.ONLY)
    service.async_register_admin_service(
        hass, domain, 'get_task', get_task,
        schema=vol.Schema({vol.Required('task_id'): str}), supports_response=SupportsResponse.ONLY)
    service.async_register_admin_service(
        hass, domain, 'complete_task', complete,
        schema=vol.Schema({
            vol.Required('task_id'): str,
            vol.Required('occurrence_id'): vol.All(str, vol.Match(r'^[a-f0-9]{64}$')),
            vol.Optional('event_date'): str,
            vol.Optional('note'): vol.All(str, vol.Length(max=20000)),
            vol.Optional('cost'): vol.Any(int, float),
            vol.Optional('consume_material', default=False): bool,
        }), supports_response=SupportsResponse.OPTIONAL)
