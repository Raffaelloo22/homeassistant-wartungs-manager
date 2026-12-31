"""Exercise a running, disposable Home Assistant through its public APIs.

Executed inside the official Core container so aiohttp is already available.
Never point this probe at a real household: it creates only synthetic fixtures.
"""
from __future__ import annotations

import asyncio
from base64 import b64decode
from copy import deepcopy
from datetime import datetime
import json
from pathlib import Path
import secrets
import sys

from aiohttp import ClientSession, ClientTimeout

BASE = "http://127.0.0.1:8123"
CLIENT = "http://127.0.0.1:18767/"
STATE = Path("/config/release-test-state.json")
DOMAIN = "ha_wartung"
BATTERY_SHOP_URL = "https://example.com/shop/aa"
MATERIAL_SHOP_URL = "https://example.com/shop/filter"
DEVICE_COPY_OPERATION = "fixture-device-copy"


def check(value, message):
    if not value:
        raise AssertionError(message)


class AuthenticationError(AssertionError):
    """The server rejected a token; retrying startup cannot repair it."""


class API:
    def __init__(self, session, token=None):
        self.session, self.token = session, token

    async def request(self, method, path, value=None, form=False):
        headers = {"Authorization": "Bearer " + self.token} if self.token else {}
        kwargs = {"headers": headers}
        if value is not None:
            kwargs["data" if form else "json"] = value
        async with self.session.request(method, BASE + path, **kwargs) as response:
            text = await response.text()
            check(response.status < 400, f"{method} {path}: HTTP {response.status}: {text[:500]}")
            try:
                return json.loads(text)
            except json.JSONDecodeError:
                return text

    async def ws(self, command=None, *, expect_error=None):
        async with self.session.ws_connect(BASE + "/api/websocket") as websocket:
            check((await websocket.receive_json())["type"] == "auth_required", "WS authentication handshake")
            await websocket.send_json({"type": "auth", "access_token": self.token})
            auth = await websocket.receive_json()
            if auth.get("type") == "auth_invalid":
                raise AuthenticationError("WS authentication rejected")
            check(auth.get("type") == "auth_ok", "WS authentication")
            if command is None:
                return None
            await websocket.send_json({"id": 1, **command})
            result = await websocket.receive_json()
            check(result.get("id") == 1 and result.get("type") == "result", f"WS response: {result}")
            if expect_error:
                check(not result.get("success") and result.get("error", {}).get("code") == expect_error,
                      f"Expected {expect_error}: {result}")
                return result
            check(result.get("success"), f"WS {command['type']}: {result}")
            return result.get("result")

    async def action(self, action, **payload):
        return await self.ws({"type": DOMAIN + "/request", "action": action, "payload": payload})

    async def mutate(self, action, **payload):
        current = await self.action("get", fields=["revision"])
        return await self.action(action, revision=current["revision"], **payload)


async def wait_ready(api, path="/api/onboarding"):
    for attempt in range(180):
        try:
            await api.request("GET", path)
            return
        except Exception:
            await asyncio.sleep(1)
    raise AssertionError("Disposable Home Assistant did not become ready in 180 seconds")


async def wait_running(api):
    """HTTP readiness precedes Core's signal handlers and final-write lifecycle."""
    for attempt in range(180):
        response = await api.request("GET", "/api/core/state")
        state = response.get("state")
        if state == "RUNNING":
            return
        check(state in ("NOT_RUNNING", "STARTING"), f"Unexpected Home Assistant core state: {state!r}")
        await asyncio.sleep(1)
    raise AssertionError("Home Assistant core did not reach RUNNING in 180 seconds")


async def token_grant(api, grant):
    return await api.request("POST", "/auth/token", {**grant, "client_id": CLIENT}, form=True)


async def access_token(api, code):
    result = await token_grant(api, {"grant_type": "authorization_code", "code": code})
    return result["access_token"]


async def login_api(session, username, password):
    anonymous = API(session)
    login = await anonymous.request("POST", "/auth/login_flow", {
        "client_id": CLIENT, "handler": ["homeassistant", None], "redirect_uri": CLIENT,
    })
    login = await anonymous.request("POST", "/auth/login_flow/" + login["flow_id"], {
        "client_id": CLIENT, "username": username, "password": password,
    })
    return API(session, await access_token(anonymous, login["result"]))


async def refresh_api(session, state):
    anonymous = API(session)
    # The onboarding route disappears once setup is complete.
    await wait_ready(anonymous, "/auth/providers")
    try:
        await API(session, state["token"]).ws()
    except AuthenticationError:
        print("WARNING: Previous access token was rejected; validating the persisted refresh grant.", flush=True)
    # This must use the saved grant: a fresh login could hide lost auth storage.
    # HTTP errors (including invalid_grant) intentionally fail the test.
    result = await token_grant(anonymous, {
        "grant_type": "refresh_token", "refresh_token": state["refresh_token"],
    })
    api = API(session, result["access_token"])
    await api.ws()
    state["token"] = api.token
    return api


async def configure(api):
    flow = await api.request("POST", "/api/config/config_entries/flow", {"handler": DOMAIN})
    check(flow["type"] == "form", f"Config flow first step: {flow}")
    result = await api.request("POST", "/api/config/config_entries/flow/" + flow["flow_id"], {})
    check(result["type"] == "create_entry", f"Config flow creation: {result}")
    entry_id = result["result"]["entry_id"]
    for attempt in range(60):
        try:
            await api.action("get", fields=["revision"])
            return entry_id
        except Exception:
            await asyncio.sleep(1)
    raise AssertionError("Integration setup did not complete")


def supports_shop_urls(version):
    parts = version.split('.')
    check(len(parts) == 3 and all(part.isdecimal() for part in parts), "Unexpected package version")
    return tuple(map(int, parts)) >= (1, 2, 0)


def supports_device_copy(version):
    return tuple(map(int, version.split('.'))) >= (1, 2, 9)


def expanded_device(export, identity):
    """Compare API records even when shared fields live on the type in storage."""
    device = export["devices"][identity]
    if export["schema"] == 1:
        return device
    item = export["device_types"][device["device_type_id"]]
    return {**{k: v for k, v in item.items() if k != "name"}, **device}


def verify_type_upgrade(before, after):
    """Only the storage representation and one revision may change in this fixture."""
    check(before["schema"] == 1 and after["schema"] == 2, "Upgrade to typed device storage")
    restored = deepcopy(after)
    used = set()
    for identity in restored["devices"]:
        record = expanded_device(after, identity)
        used.add(record.pop("device_type_id"))
        restored["devices"][identity] = record
    check(used == set(restored.pop("device_types")), "Every migrated type has an installation")
    restored["schema"] = 1
    restored["revision"] -= 1
    check(restored == before, "Migration preserves the complete legacy fixture")


async def exercise_device_copy(api, viewer):
    """Exercise the actual admin-only, retry-safe WS mutation on synthetic data."""
    before = await api.action("export")
    revision = before["revision"]
    result = await api.action("duplicate_device", id="fixture-device", revision=revision,
                              operation_id=DEVICE_COPY_OPERATION)
    identity = result["id"]
    after = await api.action("export")
    check(identity not in before["devices"] and identity in after["devices"], "Copy has an independent device ID")
    check(len(after["devices"]) == len(before["devices"]) + 1, "Exactly one device was copied")
    check({key: value for key, value in after["devices"].items() if key != identity} == before["devices"],
          "Device duplication leaves the original and every other device unchanged")
    copied, source = expanded_device(after, identity), expanded_device(before, "fixture-device")
    if after["schema"] == 2:
        check(copied["device_type_id"] == source["device_type_id"] and after["device_types"] == before["device_types"],
              "Copy shares its source type")
    check(copied["name"] == result["name"] == source["name"] + " (Kopie)", "Copy result names the new device")
    for field in ("category", "notes", "battery_type", "battery_quantity"):
        check(copied[field] == source[field], "Copied metadata: " + field)
    check(not copied.get("in_storage") and not copied.get("archived") and not copied.get("archived_at")
          and not copied.get("deleted_at"), "New device copy is active")
    for field in ("ha_device_id", "serial", "battery_entity_id", "sensor_registry_id", "related_devices",
                  "predecessor_id", "successor_id", "controller_device_id", "incoming_devices"):
        check(not copied.get(field), "Physical identity or relationships were not inherited: " + field)
    check(copied["created_at"] == copied["device_updated_at"]
          and datetime.fromisoformat(copied["created_at"]).tzinfo is not None, "The real API stamps the new device")
    for collection in ("rules", "logs", "shopping", "imports", "settings"):
        check(after[collection] == before[collection], "Device duplication does not change " + collection)
    check(after.get("samples") == before.get("samples"), "Device duplication does not copy sensor samples")
    check(after["operations"] == {**before["operations"], DEVICE_COPY_OPERATION: identity},
          "Only the device-copy operation was booked")
    check(after["revision"] == revision + 1, "One device copy increments the data revision once")
    retry = await api.action("duplicate_device", id="fixture-device", revision=revision,
                             operation_id=DEVICE_COPY_OPERATION, value={"name": "Must not replace the saved copy"})
    check(retry["id"] == identity and retry.get("already_saved"), "Stale-revision retry returns the same copy")
    check(await api.action("export") == after, "Retry creates no second copy and makes no further writes")
    await viewer.ws({"type": DOMAIN + "/request", "action": "duplicate_device", "payload": {
        "id": "fixture-device", "revision": revision, "operation_id": DEVICE_COPY_OPERATION,
    }}, expect_error="unauthorized")
    check(await api.action("export") == after, "A viewer cannot execute or replay device duplication")


async def exercise_mark_devices_changed(api, viewer):
    """Only two synthetic devices' update timestamps and the revision may change."""
    before = await api.action("export")
    identities = ["fixture-device", "fixture-linked"]
    selected = await api.action("get_devices", device_ids=identities)
    check(set(selected) == {"devices", "revision", "today", "timezone"}, "Selected read exposes only its bounded response")
    check(selected["devices"] == {identity:expanded_device(before, identity) for identity in identities}
          and selected["revision"] == before["revision"], "Selected read returns exactly the requested records")
    check(selected["today"] and selected["timezone"], "Selected read includes date and timezone context")
    check(await api.action("export") == before, "Selected-device reads do not write or increment revision")
    await viewer.ws({"type": DOMAIN + "/request", "action": "get_devices", "payload": {
        "device_ids": identities,
    }}, expect_error="unauthorized")
    await api.ws({"type": DOMAIN + "/request", "action": "get_devices", "payload": {
        "device_ids": ["fixture-device", "missing-device"],
    }}, expect_error="invalid_request")
    check(await api.action("export") == before, "Unauthorized or invalid selected reads leave data unchanged")
    result = await api.action("mark_devices_changed", device_ids=identities, revision=before["revision"])
    timestamp = result["device_updated_at"]
    check(result["updated"] == len(identities) and datetime.fromisoformat(timestamp).tzinfo is not None,
          "Explicit device marking uses one aware server timestamp")
    expected = deepcopy(before)
    expected["revision"] += 1
    for identity in identities:
        expected["devices"][identity]["device_updated_at"] = timestamp
    check(await api.action("export") == expected,
          "Explicit marking changes only selected update timestamps and revision")
    await viewer.ws({"type": DOMAIN + "/request", "action": "mark_devices_changed", "payload": {
        "device_ids": identities, "revision": expected["revision"],
    }}, expect_error="unauthorized")
    await api.ws({"type": DOMAIN + "/request", "action": "mark_devices_changed", "payload": {
        "device_ids": identities, "revision": before["revision"],
    }}, expect_error="invalid_request")
    check(await api.action("export") == expected, "Unauthorized or stale marking cannot change any data")


async def set_shop_urls(api):
    """Exercise both new write APIs after preserving an old package's export."""
    await api.mutate("battery_inventory", shop_urls={"AA": BATTERY_SHOP_URL})
    current = await api.action("get", fields=["settings"])
    material = dict(current["settings"]["consumables"]["fixture-filter"], shop_url=MATERIAL_SHOP_URL)
    await api.mutate("save_consumable", value=material)


async def assert_snapshot(api, expected, *, shop_urls):
    actual = await api.action("export")
    check(actual == expected, "Persistent export changed across lifecycle operation")
    snapshot = await api.action("get")
    if "battery_threshold_entity" in snapshot["settings"]:
        check(snapshot["settings"]["currency"] == "EUR", "Currency preference persisted")
        helper_entity = snapshot["settings"]["battery_threshold_entity"]
        helper_state = await api.request("GET", "/api/states/" + helper_entity)
        check(float(helper_state["state"]) == 31, "Selected HA helper and its value survived")
    check(snapshot["devices"]["fixture-device"]["notes"] == "Synthetic device note", "Device notes persisted")
    check(snapshot["rules"]["fixture-rule"]["completed_due_date"] == "2020-01-01", "Completion provenance persisted")
    check(snapshot["logs"], "Completion history persisted")
    check(snapshot["settings"]["battery_inventory"]["AA"] == 3, "Battery stock persisted")
    check(snapshot["settings"]["consumables"]["fixture-filter"]["quantity"] == 1.5, "Material stock persisted")
    copy_id = expected.get("operations", {}).get(DEVICE_COPY_OPERATION)
    if copy_id:
        check(snapshot["devices"][copy_id] == expanded_device(expected, copy_id), "The independent device copy persisted")
    if shop_urls:
        check(snapshot["settings"]["battery_shop_urls"]["AA"] == BATTERY_SHOP_URL, "Battery shop link persisted")
        check(snapshot["settings"]["consumables"]["fixture-filter"]["shop_url"] == MATERIAL_SHOP_URL, "Material shop link persisted")
    panels = await api.ws({"type": "get_panels"})
    check("wartung" in panels and panels["wartung"]["require_admin"], "Admin-only panel registered")
    source = await api.request("GET", "/ha_wartung/panel.js")
    check("ha-wartung-panel" in source, "Bundled frontend is served")
    version = snapshot.get("version")
    if version and tuple(map(int, version.split('.'))) >= (1, 2, 5):
        filters = [{"assigned_only": False}]
        if tuple(map(int, version.split('.'))) >= (1, 2, 7):
            filters = [{"assignment_filter": mode} for mode in ("all", "with", "without")]
        for selection in filters:
            battery = {"kind": "battery", "name": "AA Batterie", "quantity": 3, "unit": "Stück",
                       "devices": ["Example appliance"]}
            if tuple(map(int, version.split('.'))) >= (1, 2, 12):
                battery["usage"] = "1 Gerät benötigt 2 Batterien"
            pdf = await api.action("inventory_pdf", items=[
                battery,
                {"kind": "material", "name": "Example filter", "quantity": 1.5, "unit": "pieces", "devices": []},
            ], query="", **selection)
            check(pdf["content_type"] == "application/pdf" and pdf["filename"].endswith(".pdf"), "PDF download metadata")
            check(b64decode(pdf["data"], validate=True).startswith(b"%PDF-"), "Real executor returns a PDF document")
        check(await api.action("export") == expected, "PDF download must not change records or revision")


async def bootstrap(session):
    anonymous = API(session)
    await wait_ready(anonymous)
    password = secrets.token_urlsafe(24)
    onboard = await anonymous.request("POST", "/api/onboarding/users", {
        "client_id": CLIENT, "name": "Release Test Owner", "username": "release-test-owner",
        "password": password, "language": "en",
    })
    grant = await token_grant(anonymous, {"grant_type": "authorization_code", "code": onboard["auth_code"]})
    token = grant["access_token"]
    api = API(session, token)
    await api.request("POST", "/api/onboarding/core_config", {})
    await api.request("POST", "/api/onboarding/analytics", {})
    await api.request("POST", "/api/onboarding/integration", {"client_id": CLIENT, "redirect_uri": CLIENT})
    await wait_running(api)
    entry_id = await configure(api)
    version = (await api.action("get", fields=["version"]))["version"]
    shop_urls = supports_shop_urls(version)
    empty = await api.action("export")
    check(all(not empty[name] for name in ("devices", "rules", "logs", "shopping")), "Fresh installation has no household data")
    duplicate = await api.request("POST", "/api/config/config_entries/flow", {"handler": DOMAIN})
    check(duplicate["type"] == "abort" and duplicate["reason"] == "already_configured", "Singleton config flow")
    # Use real auth and public WebSocket handlers, never a mocked connection/user.
    user = await api.ws({"type": "config/auth/create", "name": "Release Test Viewer", "group_ids": ["system-users"]})
    await api.ws({"type": "config/auth_provider/homeassistant/create", "user_id": user["user"]["id"],
                  "username": "release-test-viewer", "password": password})
    viewer = await login_api(session, "release-test-viewer", password)
    await viewer.ws({"type": DOMAIN + "/request", "action": "get", "payload": {}}, expect_error="unauthorized")
    await viewer.ws({"type": DOMAIN + "/request", "action": "save_device", "payload": {"value": {"name": "Must not be saved"}}}, expect_error="unauthorized")
    if tuple(map(int, version.split('.'))) >= (1, 2, 5):
        await viewer.ws({"type": DOMAIN + "/request", "action": "inventory_pdf", "payload": {"items": []}}, expect_error="unauthorized")
    check(not (await api.action("export"))["devices"], "Rejected request did not mutate storage")
    helper = await api.ws({"type": "input_number/create", "name": "Release battery threshold", "min": 0,
                           "max": 100, "step": 1, "mode": "slider", "initial": 31})
    helper_entity = "input_number." + helper["id"]
    helper_state = await api.request("GET", "/api/states/" + helper_entity)
    check(float(helper_state["state"]) == 31, "Existing helper value preserved when selected")
    await api.mutate("save_device", value={"id": "fixture-device", "name": "Example appliance", "category": "Haushalt",
                                          "notes": "Synthetic device note", "battery_type": "AA", "battery_quantity": 2})
    await api.mutate("save_device", value={"id": "fixture-linked", "name": "Example controller", "category": "Smart Home",
                                          "related_devices": [{"id": "fixture-device"}]})
    await api.mutate("battery_inventory", stocks={"AA": 3}, thresholds={"AA": 1}, notes={"AA": "Synthetic battery note"},
                     **({"shop_urls": {"AA": BATTERY_SHOP_URL}} if shop_urls else {}))
    await api.mutate("save_consumable", value={"id": "fixture-filter", "name": "Example filter", "unit": "pieces",
                                              "quantity": 2.5, "threshold": 1, "notes": "Synthetic material note", "device_ids": ["fixture-device"],
                                              **({"shop_url": MATERIAL_SHOP_URL} if shop_urls else {})})
    await api.mutate("save_rule", value={"id": "fixture-rule", "device_id": "fixture-device", "name": "Replace filter",
                                        "kind": "date", "due_date": "2020-01-01",
                                        "consumable": {"kind": "material", "id": "fixture-filter", "quantity": 1}})
    revision = (await api.action("get", fields=["revision"]))["revision"]
    if tuple(map(int, version.split('.'))) >= (1, 5, 0):
        query = {"type": "call_service", "domain": DOMAIN, "service": "list_due_tasks",
                 "service_data": {}, "return_response": True}
        denied = await viewer.ws(query, expect_error="home_assistant_error")
        check(denied["error"].get("message") == "Unauthorized", "Expected service access denial")
        tasks = (await api.ws(query))["response"]["tasks"]
        task, = [row for row in tasks if row["task_id"] == "fixture-rule"]
        fields = {"task_id": task["task_id"], "occurrence_id": task["occurrence_id"],
                  "event_date": "2020-01-01", "note": "Replace filter", "consume_material": True}
        request = {**query, "service": "complete_task", "service_data": fields}
        denied = await viewer.ws(request, expect_error="home_assistant_error")
        check(denied["error"].get("message") == "Unauthorized", "Expected service access denial")
        done = (await api.ws(request))["response"]
        retry = (await api.ws(request))["response"]
        check(done["log_id"] == retry["log_id"] and not done["already_saved"] and retry["already_saved"],
              "Action retry reuses the log and stock transaction")
        check(not (await api.ws(query))["response"]["tasks"], "Completed task is no longer due")
    else:
        done = await api.action("complete", revision=revision, rule_id="fixture-rule", operation_id="fixture-completion",
                                event_date="2020-01-01", note="Replace filter", consume_material=True)
        retry = await api.action("complete", revision=revision, rule_id="fixture-rule", operation_id="fixture-completion",
                                 event_date="2020-01-01", note="Replace filter", consume_material=True)
        check(done["id"] == retry["id"] and retry["already_saved"], "Idempotent completion retry")
    await api.ws({"type": DOMAIN + "/request", "action": "save_device", "payload": {
        "revision": revision, "value": {"id": "fixture-device", "name": "Stale update"}}}, expect_error="invalid_request")
    if supports_device_copy(version):
        await exercise_device_copy(api, viewer)
    device_mark_checked = tuple(map(int, version.split('.'))) >= (1, 2, 11)
    if device_mark_checked:
        await exercise_mark_devices_changed(api, viewer)
    expected = await api.action("export")
    await assert_snapshot(api, expected, shop_urls=shop_urls)
    STATE.write_text(json.dumps({"token": token, "refresh_token": grant["refresh_token"],
                                 "entry_id": entry_id, "expected": expected, "shop_urls": shop_urls, "initial_version": version,
                                 "device_mark_checked": device_mark_checked,
                                 "username": "release-test-owner", "password": password, "helper_entity": helper_entity}))
    print("PASS: fresh install, real config flow, singleton, admin boundary, atomic completion, persisted fixture", flush=True)


async def lifecycle(session, phase):
    state = json.loads(STATE.read_text())
    api = await refresh_api(session, state)
    await wait_running(api)
    STATE.write_text(json.dumps(state))
    # Wait for integration startup after validating the persisted auth grant.
    for attempt in range(120):
        try:
            await api.action("get", fields=["revision"])
            break
        except AuthenticationError:
            raise
        except Exception:
            await asyncio.sleep(1)
    if phase == "package-update" and state["expected"]["schema"] == 1:
        migrated = await api.action("export")
        verify_type_upgrade(state["expected"], migrated)
        state["expected"] = migrated
        STATE.write_text(json.dumps(state))
    await assert_snapshot(api, state["expected"], shop_urls=state["shop_urls"])
    if phase == "preferences":
        version = (await api.action("get", fields=["version"]))["version"]
        check(supports_shop_urls(version), "Updated package must support shop links")
        if supports_device_copy(version) and DEVICE_COPY_OPERATION not in state["expected"].get("operations", {}):
            viewer = await login_api(session, "release-test-viewer", state["password"])
            await exercise_device_copy(api, viewer)
        if tuple(map(int, version.split('.'))) >= (1, 2, 11) and not state.get("device_mark_checked"):
            viewer = await login_api(session, "release-test-viewer", state["password"])
            await exercise_mark_devices_changed(api, viewer)
            state["device_mark_checked"] = True
        await api.mutate("preferences", value={"currency": "EUR", "battery_threshold_entity": state["helper_entity"]})
        await set_shop_urls(api)
        state["shop_urls"] = True
        state["expected"] = await api.action("export")
        await assert_snapshot(api, state["expected"], shop_urls=state["shop_urls"])
        STATE.write_text(json.dumps(state))
    elif phase == "reload":
        response = await api.request("POST", "/api/config/config_entries/entry/" + state["entry_id"] + "/reload")
        check(response.get("require_restart") is False, f"Reload result: {response}")
        await assert_snapshot(api, state["expected"], shop_urls=state["shop_urls"])
    elif phase == "reinstall":
        report = await api.request("GET", "/api/diagnostics/config_entry/" + state["entry_id"])
        counts = {key: len(state["expected"][key]) for key in ("devices", "rules", "logs", "shopping")}
        check(report["data"] == {"loaded": True, "counts": counts}, "Diagnostics expose counts only")
        response = await api.request("DELETE", "/api/config/config_entries/entry/" + state["entry_id"])
        check(response.get("require_restart") is False, f"Removal result: {response}")
        await api.ws({"type": DOMAIN + "/request", "action": "get", "payload": {}}, expect_error="not_loaded")
        panels = await api.ws({"type": "get_panels"})
        check("wartung" not in panels, "Unloaded panel removed")
        state["entry_id"] = await configure(api)
        await assert_snapshot(api, state["expected"], shop_urls=state["shop_urls"])
        STATE.write_text(json.dumps(state))
    print("PASS: " + phase + " preserves real stored devices, links, tasks, history and inventory", flush=True)


async def main():
    async with ClientSession(timeout=ClientTimeout(total=20)) as session:
        if sys.argv[1] == "bootstrap":
            await bootstrap(session)
        else:
            await lifecycle(session, sys.argv[1])


if __name__ == "__main__":
    asyncio.run(main())
