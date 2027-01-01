# Wartungs-Manager

<img src="custom_components/ha_wartung/brand/icon.png" alt="Wartungs-Manager icon" width="64" height="64">

Automated maintenance planning and consumable stock management for Home Assistant, with device records, sensor-based tasks and an editable service history.

As your smart home grows, practical questions keep coming up:

- Which coin cell does the kitchen window sensor need?
- Didn't I just replace the car key battery five months ago?
- When is the coffee machine due for descaling?
- Did I descale the dishwasher last time, or run its intensive-cleaning cycle?
- What needs doing in the garden when winter arrives?

Wartungs-Manager keeps device records, maintenance tasks and consumable stock together. It calculates due dates, shows recorded battery types and documents confirmed work—from battery changes to seasonal garden maintenance.

Configure rules and links once: Wartungs-Manager calculates due dates, displays battery warnings and creates purchase reminders when stock runs low. Confirmed completions record history, advance recurring work and optionally deduct linked materials.

[Deutsche Anleitung](README.md) · [Report a problem](https://github.com/Raffaelloo22/homeassistant-wartungs-manager/issues)

## Automatic workflows

| Workflow | What happens |
| --- | --- |
| **Due dates and cycles** | Saved rules calculate overdue, current and future work. Completing an interval task schedules its next date from the actual completion. Seasonal cycles and rotating work steps advance when completed. |
| **Sensor-based maintenance** | A valid numeric Home Assistant sensor reading strictly below the configured threshold makes a task due. Unavailable or invalid readings remain pending. |
| **Battery warnings** | The open dashboard adds a battery-change task when a valid percentage is strictly below the shared helper value. Battery quantity and type come from the device record. |
| **Confirmed stock usage** | A completion can deduct its linked material. Battery quantity comes from the device; other material quantities come from the task or current rotation step. The dialog previews the resulting stock before confirmation. |
| **Purchase reminders** | Stock at or below an item's threshold creates a purchase reminder. A recorded purchase adds the entered quantity; the automatic reminder is complete once stock exceeds the threshold. |
| **Device capture** | Confirmed bulk capture classifies selected HA devices, suggests categories and checks existing links and possible duplicates. Areas follow the linked HA device. |
| **Purchase dates** | A dated purchase/order event fills an empty device purchase date while preserving an existing date. |
| **Scheduled summary** | An optional scheduled Home Assistant persistent notification summarizes stored maintenance tasks and open purchases, even while the dashboard is closed. |

Completions, consumption and purchases need your confirmation. Purchase reminders do not place orders. Percentage-based battery warnings are calculated in the open dashboard and are not part of the background summary.

## Screenshots

All screenshots show a fictional household. A new installation starts without devices or tasks. The guided tour shows you how to import devices, assign device models and create your first maintenance task.

![Device model gallery with linked device counts](docs/images/device-models-gallery.jpg)

**New in version 1.6** · Look up a device, its purchase details and maintenance log directly on your dashboard. [Set up the device card](docs/dashboard.en.md#device-card)

<img src="docs/images/dashboard/geraeteakte.png" alt="Coffee machine dashboard card with purchase details and supplies (German sample data)" width="480">

<details>
<summary>Tasks with due dates, battery requirements and purchase reminders</summary>

![Tasks with due dates, battery quantities and purchase reminders](docs/images/tasks-desktop.jpg)

</details>

<details>
<summary>Device overview with categories, areas and change filter</summary>

![Device overview with search, filters and grouped device cards](docs/images/devices-desktop.jpg)

</details>

<details>
<summary>Coffee machine record with tasks and service history</summary>

![Coffee machine record with linked consumables, tasks and maintenance history](docs/images/device-coffee-desktop.jpg)

</details>

<details>
<summary>Battery and consumable inventory</summary>

![Stock, purchase thresholds, notes and inventory actions](docs/images/consumables-desktop.jpg)

</details>

<details>
<summary>Log with device links, maintenance events and recorded consumption</summary>

![Log with linked devices, maintenance events, dates, recording times and material consumption](docs/images/log-desktop.jpg)

</details>

<details>
<summary>Settings for battery warnings, notifications and regional options</summary>

![Settings for battery warnings, Home Assistant notifications, currency and language](docs/images/settings-desktop.jpg)

</details>

<details>
<summary>Consumables on a phone</summary>

<img src="docs/images/consumables-mobile.jpg" alt="Compact stock buttons, notes and actions on a phone" width="320">

</details>

## What it does

- When editing a device model, drop a JPG, PNG or WebP image into the photo field or choose a file. Check the preview and save the image for all linked devices.
- **Device models** share a photo, manufacturer, type, category and battery details across linked devices. Each device has its own area, tasks and history. Select an existing model or create one when adding a device.
- The device record shows individual details above the shared model details. A dash (`-`) marks empty fields in both sections.
- Keep manual device records or link them to Home Assistant devices. Import selected Home Assistant device groups with a preview and duplicate checks.
- Plan tasks by one-off date, interval, annual season, rotating work steps, sensor value, device indication or without a due date. A rotation can link a different material to each step. Record completion dates, costs and notes, and edit the resulting history.
- Link tasks to batteries or other consumables. Confirm stock deductions on completion; quantities for batteries come from the device record.
- Group the device list, gallery or inventory by category, manufacturer or area. Filter devices and models by manufacturer or find missing categories and manufacturers. Each device can have its own information URL alongside the model link.
- Click a heading to sort the inventory. Collapse groups to show just their totals. The PDF keeps collapsed groups and lists active filters. **All** excludes archived and deleted devices from the inventory.
- The device history separates acquisition costs from other costs. Use **Show purchases** in the log to include purchases.
- In the **Devices** inventory, drag headers to reorder columns or drag their edges to resize them. **Export this view as PDF** below the table includes filtered devices, grouping, column order, purchase prices, other costs and totals.
- Search batteries and other consumables instantly by name, notes, unit, shop address or linked device, with accent-insensitive matching and a clear button. Switch between cards and a compact stock list showing quantity, name and associated devices. The list groups batteries and other materials and sorts each group alphabetically; clicking an article name opens its edit dialog. Other actions remain in the card view; removal is available in the item’s edit dialog.
- **Device assignment: All | with | without** shows all articles, those with linked devices, or those without them. It combines with text search in cards, inventory and PDF exports.
- Drag a column heading to reorder the stock inventory. Batteries and other consumables share the same column order and widths.
- Click **Export this view as PDF** at the bottom of the inventory to download the filtered stock list as a compact PDF with one line per article. Long text is visibly shortened with an ellipsis. Group headings appear once; column headings repeat on new pages. The title has no subtitle lines. Each footer shows the logo on the left, date and time in the centre, and the page number on the right. The assignment filter also applies to PDF exports.
- Select the battery type in the device model. Battery cards show the summed battery demand of their associated devices.
- Enable **Do not restock** in the battery type editor to suppress linked open purchase reminders and its purchase action, for example for rechargeable batteries. The threshold is retained for re-enabling, and recorded purchases remain intact.
- Add an optional shop URL to a battery type or material. Its **Shop** link opens in a new tab from the inventory or the associated purchase reminder.
- On desktop and mobile, cards show stock and status without a bar. **Edit** appears above **To buy**, with **Shop** to the left of **To buy** when available. Expand the device list to use the full card width.
- Track stock, individual purchase thresholds, purchase requests, notes and the devices that use each item. Battery usage lists include the required quantity per device; linked purchase notes are shared with the material.
- Find low batteries in the task view using a shared Home Assistant threshold helper.
- Organize devices as active, stored, archived or in the trash; link related devices in both directions, and edit or reorder categories and event types. Stored and archived devices retain history without active reminders.
- Run a read-only data check for missing HA links, invalid material assignments, incomplete battery details and possible duplicates.
- Undo a recent completion for 30 seconds, including its associated stock deduction. History corrections update linked maintenance state; removing a recorded consumption returns its quantity to current stock.
- Export and import the directory as JSON. An optional daily, weekly or monthly summary appears as a Home Assistant persistent notification.

The **Log** view combines text search with an immediate year filter based on the event date or period. Settings opens with the introductory guide followed by three cards for **Battery warning**, **Home Assistant notification**, and **Regional settings** for currency and language. Changed fields save automatically on blur. Choose a daily, weekly or monthly schedule; months without the chosen day use their last day.

The dashboard has **Tasks**, **Devices**, **Device models**, **Consumables**, **Analytics**, **Log** and **Settings**. Its interface is available in German, English and French. The language follows Home Assistant or the system by default and can be changed in Regional settings. Your choice also applies to inventory PDFs and notifications. By default, notifications use the language configured in Home Assistant. On phones, the tabs use icons and consumables use compact cards with a stock button and an actions menu.

### Analytics

Drag the grey handle at the top centre of each tile to reorder the metrics or swap the two charts. Each browser remembers the order for each user. You can also focus a tile and press Alt and the arrow keys.

**Completed tasks** and **Cost overview** show monthly bars for the selected year. Choose **All** to compare annual totals as lines. The cost chart separates acquisition costs from all other costs. Only the displayed amounts are rounded to whole currency units. **Hide from inventory** also excludes the device from the cost overview while preserving its history.

## Requirements

- Home Assistant **2026.11.0 or newer**.
- A Home Assistant administrator account. The dashboard and its API are administrator-only.
- No cloud account, external subscription or vendor integration is required. Devices without a Home Assistant counterpart can be entered manually.

Dates use the `dd.mm.yy` format and decimal points. The currency for costs is configurable; existing installations retain CHF, while a fresh setup uses the Home Assistant currency when available. The integration name remains Wartungs-Manager in all three languages.

## Installation

[![ZIP downloads](https://raw.githubusercontent.com/Raffaelloo22/homeassistant-wartungs-manager/download-badges/downloads-en.svg)](https://github.com/Raffaelloo22/homeassistant-wartungs-manager/releases)

The counter tracks downloads of `ha_wartung.zip` starting with the first release that includes this file. Updates and repeat downloads count too. Earlier downloads are unknown.

### Marketplace

Starting with version 1.3.1, Marketplace installs the verified `ha_wartung.zip` package.

[Open this repository in Home Assistant](https://my.home-assistant.io/redirect/hacs_repository/?owner=Raffaelloo22&repository=homeassistant-wartungs-manager&category=integration).

Search for **Wartungs-Manager** in Marketplace. Download the integration and restart Home Assistant when prompted.

Then open **Settings → Devices & services → Add integration**, search for **Wartungs-Manager**, and complete setup. Open **Wartung** in the sidebar.

[Start the integration setup](https://my.home-assistant.io/redirect/config_flow_start/?domain=ha_wartung).

### Manual installation

1. Download a release from this repository.
2. Copy the `custom_components/ha_wartung` directory into your Home Assistant configuration directory's `custom_components` directory. Preserve the folder name `ha_wartung`.
3. Restart Home Assistant.
4. Add **Wartungs-Manager** under **Settings → Devices & services**.

Only one Wartungs-Manager directory is configured per Home Assistant instance. It starts empty: the release contains no household records, imported devices or example tasks. A guided introduction covers importing Home Assistant devices, adding a device, creating a maintenance task, and then using the task view.

## First steps

1. Open **Devices** and add a device, or use **Import from Home Assistant** to preview selected device groups before importing them.
2. Assign a category and, for replaceable batteries, enter the battery type and quantity. Areas come from the linked Home Assistant device.
3. Open a device and choose **New task**. A new task defaults to **No due date**; set a date, interval, season or rotation when needed.
4. Add batteries and materials in **Consumables**, then link them to the relevant tasks and devices.
5. Record completions in **Tasks**. The completion dialog asks before reducing linked stock. A completion can be undone for 30 seconds; history remains editable later.

The task view puts **Do today** at the top. Click a card under **To do** to select it for today; click it again in the top section to remove it. The selection is shared by all users and resets at midnight. The progress bar counts completed tasks from the shared daily selection, independently of search filters. Undoing a completion on the same day puts the task back in the selection. Below it are **To do**, **Due soon**, **Planned**, **When prompted by device** and purchase reminders. The **Now** filter means due or requiring attention; **Soon** covers tomorrow through the next 14 days, inclusive; **Alle** shows all open tasks. A completed one-off task stays in history; a completed recurring task is grouped with its next date in the device record until it becomes due again.

## Optional dashboards and automations

Maintenance Manager includes everything you need without setting up any cards or dashboards. If you use your own dashboard, such as a family task board, you can now import maintenance tasks automatically and report completions directly.

As an administrator, use the visual card editor to select a device and then a task. You can also show all due tasks or a read-only shopping list.

The optional read-only device card lets administrators search by device, manufacturer or area and check photos, consumables and maintenance history. Use the link in the header to open the device list.

[Dashboard cards, actions and YAML examples](docs/dashboard.en.md)

## Battery warnings and sensor tasks

Maintenance Manager automatically detects percentage battery sensors on linked Home Assistant devices, including existing devices. Under **Edit device → Battery sensor**, choose a specific sensor or select **No battery sensor** to disable the link.

Battery warnings use `input_number.batterien_schwellwert` by default. The dashboard never creates this helper automatically. If it is missing, a button in the battery settings lets you explicitly create it with an initial value of 20%. Existing helpers and their values are preserved. In the battery warning settings, you can select an existing `input_number` helper instead. The slider writes to the selected helper. Currency and language are configured together in **Regional settings**.

A valid battery percentage triggers a warning only when it is **strictly below** the threshold. An unknown, unavailable or invalid battery level does not trigger a percentage warning. If the helper is absent or unavailable, the dashboard identifies the fallback threshold of 20%. Archived, stored and trashed devices are excluded, as are devices whose battery warning is disabled.

These percentage warnings are calculated in the dashboard. They are not separate persisted maintenance rules and are currently **not included in the background summary**. Recording a battery change does not change the physical sensor's reported percentage.

A **Measurement** task has a sensor, due threshold and target value. The form shows the current sensor value and unit. Unknown, unavailable, restored or non-numerical values remain pending. Once a reading makes the task due, a later new Home Assistant report at or above the target completes it automatically and records the completion in history. Linked stock is not deducted automatically.

## Updates and diagnostics

Setup requires confirmation only. Choose your language, currency, battery threshold and notification schedule in the dashboard settings.

The open dashboard checks for changes about once a minute. Even with the dashboard closed, Home Assistant checks sensor targets, scheduled notifications and today's selection every minute. The device integration determines how often Home Assistant receives readings.

For a weekly reminder, use the built-in notification schedule. For a custom automation, a `persistent_notification.create` action with the message `[Open Maintenance Manager](/wartung)` links administrators to the dashboard.

Download diagnostics from the integration entry menu under **Settings → Devices & services**. The integration reports its load status and, when loaded, counts of devices, rules, history entries and shopping requests. Check system information added by Home Assistant before sharing.

If the directory is invalid and there is no usable fallback, check **Settings → System → Repairs**. Back up the current installation before restoring a known good Home Assistant backup containing maintenance data. The issue clears after a successful load.

## Data, backups and updates

Device records, tasks, history, stock and settings are stored locally through Home Assistant's storage API, outside the integration's code directory. A full Home Assistant backup that includes the configuration directory includes these files. There is no telemetry or automatic upload of maintenance records.

**Settings → Export and import data** provides a separate JSON export. Exports can contain device names, serial numbers, notes and purchase information; treat them as private. Import replaces the existing directory and requires explicit confirmation. It is not a merge.

Update through Marketplace, then follow Home Assistant's restart prompt. Keep a current Home Assistant backup before updating. The integration domain and storage name remain `ha_wartung`, preserving existing directories when this package replaces an earlier installation of the same integration. Do not install two repositories providing this domain at the same time.

**Reset data** permanently clears device, task, history, purchasing and consumable data. It retains category and event-type names and order, and general settings. It does not remove Home Assistant devices, entities, automations or the threshold helper.

## Removing the integration

Remove **Wartungs-Manager** under **Settings → Devices & services**, then remove its code through Marketplace and restart when prompted. This removes the sidebar panel; it does not erase saved maintenance data or the battery threshold helper. Re-adding the integration can load the retained directory.

If you want to erase the maintenance directory, export anything you need and use **Reset data** before removing the integration. That reset retains general settings, categories and event types. Remove an unused threshold helper separately in Home Assistant only after checking that no other automation or dashboard uses it. Do not edit `.storage` files by hand.

## Troubleshooting and limits

- **No sidebar entry:** sign in as an administrator, confirm that the integration was added, then reload the page. After an update, follow any restart prompt.
- **Sensor task remains pending:** check that the selected sensor exists and reports a number. A text state such as `not_charging` cannot be compared with a percentage threshold.
- **Battery task remains after a change:** the reported battery percentage still controls the warning. The sensor may need time to report a new value.
- **Duplicate import concern:** review the import preview. Existing Home Assistant device links and name conflicts are skipped; differently named manual records need your review.
- **Unexpected stock:** check the linked task material and its quantity. Negative stock represents missing items; it is permitted for other consumables.
- **Weekly summaries:** these are persistent notifications inside Home Assistant, not mobile push messages or email. Their planning horizon is seven days, while the dashboard's **Soon** filter uses 14 days.

Use [Issues](https://github.com/Raffaelloo22/homeassistant-wartungs-manager/issues) for bugs and feature requests. Include the Home Assistant version, Wartungs-Manager version and steps to reproduce, with anonymized screenshots or logs. Do not post exports, access tokens or private household information. See [SECURITY.md](SECURITY.md) for security reports and [CONTRIBUTING.md](CONTRIBUTING.md) for development.

## Support development

If Wartungs-Manager is useful to you, you can support its development with a coffee:

<a href="https://buymeacoffee.com/raffaelloo"><img src="docs/assets/buy-me-a-coffee.webp" alt="Support Wartungs-Manager on Buy Me a Coffee" width="218"></a>

## License

[MIT](LICENSE). Copyright © 2026 Raffaelloo22.
