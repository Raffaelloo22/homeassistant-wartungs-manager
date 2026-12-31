"""Exercise offline boundaries in addition to the real Home Assistant lifecycle."""
import __future__
import ast
from datetime import datetime, timedelta, timezone
from types import SimpleNamespace
from unittest.mock import AsyncMock, Mock, patch
import runpy

from backend_test_support import DirectoryTestCase, ROOT, engine, ns, s
from diagnostics import async_get_config_entry_diagnostics
from onboarding import device_type


class QualityScale(DirectoryTestCase):
    async def test_repair_lasts_until_valid_load(self):
        path = ROOT / "custom_components/ha_wartung/__init__.py"
        setup = next(node for node in s.body if getattr(node, "name", "") == "async_setup_entry")
        directory = Mock()
        directory.load = AsyncMock(side_effect=[RuntimeError("storage"), None])
        issues = Mock()
        panel = AsyncMock()
        scope = dict(Directory=Mock(return_value=directory), ConfigEntryNotReady=RuntimeError,
                     Platform=SimpleNamespace(TODO="todo"), ir=issues, DOMAIN="ha_wartung", Path=type(path), __file__=str(path),
                     panel_custom=panel, VERSION="test", async_track_time_interval=Mock(),
                     timedelta=timedelta)
        exec(compile(ast.Module(body=[setup], type_ignores=[]), str(path), "exec",
                     flags=__future__.annotations.compiler_flag), scope)
        hass = Mock(async_add_executor_job=AsyncMock(side_effect=lambda fn: fn()))
        hass.config_entries.async_forward_entry_setups = AsyncMock()
        entry = Mock()
        with self.assertRaisesRegex(RuntimeError, "storage"):
            await scope["async_setup_entry"](hass, entry)
        issues.async_create_issue.assert_called_once_with(
            hass, "ha_wartung", "invalid_storage", is_fixable=False,
            severity=issues.IssueSeverity.ERROR, translation_key="invalid_storage")
        issues.async_delete_issue.assert_not_called()
        panel.async_register_panel.assert_not_awaited()
        self.assertTrue(await scope["async_setup_entry"](hass, entry))
        hass.config_entries.async_forward_entry_setups.assert_awaited_once_with(entry, ["todo"])
        issues.async_delete_issue.assert_called_once_with(hass, "ha_wartung", "invalid_storage")
        self.assertIs(entry.runtime_data, directory)

    async def test_flow_confirmation_and_duplicate_guard(self):
        class Flow:
            def __init_subclass__(cls, domain):
                cls.domain = domain

        modules = {
            "probatio": SimpleNamespace(Schema=dict),
            "homeassistant.config_entries": SimpleNamespace(ConfigFlow=Flow),
        }
        with patch.dict("sys.modules", modules):
            flow = runpy.run_path(str(ROOT / "custom_components/ha_wartung/config_flow.py"))["WartungConfigFlow"]()
        flow.async_set_unique_id = AsyncMock()
        flow._abort_if_unique_id_configured = Mock()
        flow.async_show_form = Mock(return_value="form")
        flow.async_create_entry = Mock(return_value="created")
        self.assertEqual(await flow.async_step_user(), "form")
        flow.async_create_entry.assert_not_called()
        self.assertEqual(await flow.async_step_user({}), "created")
        flow.async_set_unique_id.assert_awaited_with("household")
        flow._abort_if_unique_id_configured.side_effect = RuntimeError("duplicate")
        with self.assertRaisesRegex(RuntimeError, "duplicate"):
            await flow.async_step_user({})
        flow.async_create_entry.assert_called_once_with(title="Wartungs-Manager", data={})

    async def test_diagnostics_allowlist(self):
        entry = SimpleNamespace()
        report = async_get_config_entry_diagnostics
        self.assertEqual(await report(None, entry), {"loaded": False})
        entry.runtime_data = self.obj()
        entry.runtime_data.data["devices"]["d"]["notes"] = "private"
        self.assertEqual(await report(None, entry), {
            "loaded": True, "counts": {"devices": 1, "rules": 0, "shopping": 0, "logs": 0}
        })

    async def test_rechargeable_rename_suppresses_restock(self):
        obj = self.obj()
        obj.data["settings"]["battery_inventory"] = {"AA": 2}
        await ns["execute"](obj, "edit_battery_type", {
            "revision": 0, "type": "AA", "new_type": "NiMH", "quantity": 0,
            "device_ids": [], "rechargeable": True, "no_restock": False,
        })
        for key in ("battery_no_restock", "battery_rechargeable_types"):
            self.assertEqual(obj.data["settings"][key], ["NiMH"])
        self.assertFalse(obj.data["shopping"])

    def test_import_sensor_classification(self):
        for domain, kind, expected in [
            ("binary_sensor", "motion", "motion"), ("sensor", "pm25", "air"),
            ("sensor", "humidity", "weather"), ("weather", None, "weather"),
            ("event", None, "button"), ("sensor", None, "sensor"),
            ("button", None, "button"), ("unknown", None, None),
        ]:
            self.assertEqual(device_type({"entity_types": [
                {"domain": domain, "device_class": kind}]}), expected)

    def test_replacement_preserves_history_and_resets_season(self):
        data = self.obj().data
        data["rules"]["r"] = dict(id="r", name="Test", device_id="d", kind="season",
                                  month=5, day=1, first_cycle=2024, completed_cycles=[2024])
        new = dict(id="new", name="New")
        changed, identity = engine.replace_device(data, "d", new, "2026-01-01", ["r"])
        self.assertEqual(changed["devices"]["d"]["successor_id"], identity)
        self.assertEqual(changed["devices"][identity]["predecessor_id"], "d")
        copied, = [r for r in changed["rules"].values() if r["device_id"] == identity]
        self.assertEqual(copied["first_cycle"], 2026)
        self.assertNotIn("completed_cycles", copied)
        self.assertEqual(changed["rules"]["r"], data["rules"]["r"])
        with self.assertRaises(ValueError):
            engine.replace_device(changed, "d", new, "2026-03-01")
        with self.assertRaises(ValueError):
            engine.replace_device(data, "d", data["devices"]["d"], "2026-01-01")
        data["rules"]["r"]["kind"] = "measurement"
        with self.assertRaises(ValueError):
            engine.replace_device(data, "d", new, "2026-01-01", ["r"])

    def test_history_estimate_ignores_deleted_and_duplicate_dates(self):
        data = self.obj().data
        data["rules"]["r"] = dict(id="r", name="Clean", device_id="d", kind="on_demand")
        for i, day in enumerate([1, 4, 4, 7, 25]):
            data["logs"][str(i)] = dict(id=str(i), rule_id="r", device_id="d", kind="maintenance",
                                         event_date=f"2026-01-{day:02}", deleted_at="2026-01-26" if i == 4 else None)
        self.assertEqual(engine.observed_interval(data, "r"), {
            "observations": 3, "observed_interval_days": 3, "estimated_due": "2026-01-10"})
        now = datetime.now(timezone.utc)
        after = engine.delete_rule(data, "r", now)
        self.assertEqual(after["logs"], data["logs"])
        with self.assertRaises(ValueError):
            engine.delete_rule(after, "r", now)
        data["devices"]["d"]["deleted_at"] = now.isoformat()
        with self.assertRaises(ValueError):
            engine.delete_rule(data, "r", now)
