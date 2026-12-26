// Offline browser regression. Never connect to a household or submit a dialog.
const { chromium } = require("playwright");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const root = "custom_components/ha_wartung/";
const keys = (obj) =>
  Object.entries(obj)
    .flatMap(([k, v]) =>
      typeof v === "string"
        ? (assert.ok(v.trim()), [k])
        : keys(v).map((child) => k + "." + child),
    )
    .sort();
const catalog = (file) =>
  keys(JSON.parse(fs.readFileSync(root + file, "utf8")));
for (const lang of ["de", "en", "fr"]) {
  assert.deepEqual(
    catalog("translations/" + lang + ".json"),
    catalog("strings.json"),
  );
}
const photo = { name: "WMF Perfection 640" };
const devices = {},
  device_types = {},
  logs = {},
  views = [],
  rules = {},
  settings = {
    currency: "EUR",
    device_categories: ["Home appliances", "Smart Home"],
    consumables: {},
    battery_inventory: { AA: 8, AAA: 2, CR1632: 5, CR2032: 6 },
    battery_inventory_thresholds: { AA: 4, AAA: 2, CR1632: 1, CR2032: 1 },
    battery_shop_urls: { AA: "https://example.org/aa" },
    battery_notes: {
      AA: "For the weather station and smoke alarm.",
      AAA: "Spare batteries for the keypad.",
      CR1632: "For the kitchen and office windows.",
      CR2032: "For the door sensor.",
    },
  };
for (let [id, name, battery_type, battery_quantity] of [
  ["coffee", "Coffee machine"],
  ["wash", "Dishwasher"],
  ["water", "Water softener"],
  ["weather", "Weather station", "AA", 2],
  ["alarm", "Smoke alarm", "AA", 6],
  ["pad", "Keypad", "AAA", 4],
  ["w1", "Kitchen window", "CR1632", 1],
  ["w2", "Office window", "CR1632", 1],
]) {
  let d = (devices[id] = {
    id,
    name,
    device_type_id: id,
    battery_type,
    battery_quantity,
    category: battery_type ? "Smart Home" : "Home appliances",
  });
  if (id === "coffee")
    Object.assign(d, {
      manufacturer: "WMF",
      model: "Perfection 640",
      area: "Kitchen",
      notes: "Check water hardness after changing the filter.",
      photo_id: "p",
    });
  device_types[id] = { ...d, name: id === "coffee" ? photo.name : name };
}
for (let [id, name, due, status] of [
  ["r", "Replace water filter", "2026-10-12", "due"],
  ["s", "Clean brew group", "2026-10-18", "soon"],
]) {
  rules[id] = { id, device_id: "coffee", name, kind: "interval", months: 3 };
  views.push({
    rule_id: id,
    device_id: "coffee",
    device_name: devices.coffee.name,
    name,
    due,
    status,
  });
}
for (let [event_date, note] of [
  ["2026-10-11", "Cleaned the brew group and rinsed the drip tray."],
  ["2026-09-20", "Cleaned the milk system and spout."],
  ["2026-07-12", "Replaced the filter and checked water hardness."],
  ["2026-04-12", "Set up the coffee machine."],
])
  logs[event_date] = {
    id: event_date,
    device_id: "coffee",
    kind: event_date === "2026-04-12" ? "installation" : "maintenance",
    event_date,
    note,
  };
const data = {
  shopping: {},
  settings,
  devices,
  device_types,
  logs,
  views,
  rules,
  today: "2026-10-12",
  photos: { p: { ...photo, id: "p" } },
  version: "1.3.2",
  version_date: "26.12.26",
  timezone: "Europe/Zurich",
};
(async () => {
  const browser = await chromium.launch({
    executablePath: process.env.CHROMIUM_PATH,
  });
  try {
    settings.consumables = {
      filter: {
        id: "filter",
        name: "Carbon",
        unit: "kg",
        quantity: 2,
        threshold: 1,
        device_ids: ["coffee"],
      },
    };
    data.photos = {};
    delete devices.coffee.photo_id;
    delete device_types.coffee.photo_id;
    data.shopping = {
      buy: {
        name: "Batterien AAA nachkaufen",
        battery_type: "AAA",
        requested_quantity: 4,
        requested_unit: "Stück",
      },
    };
    for (let [id, dev, name] of [
      ["d", "wash", "Clean drain filter"],
      ["a", "alarm", "Test smoke alarm"],
    ]) {
      rules[id] = { id, device_id: dev, name, kind: "interval", months: 3 };
      views.push({
        rule_id: id,
        device_id: dev,
        device_name: devices[dev].name,
        name,
        due: "2026-10-12",
        status: "due",
      });
    }
    const res = {};
    for (let lang of ["de", "en", "fr"]) {
      data.settings.language = lang;
      const page = await browser.newPage({
        viewport: { width: 1260, height: 1000 },
        deviceScaleFactor: 2,
        locale: "en-GB",
        colorScheme: "dark",
        offline: true,
      });
      await page.clock.setFixedTime(new Date("2026-10-12T10:15:00Z"));
      await page.setContent(
        "<style>body{margin:0;--primary-background-color:#111;--primary-text-color:#e4e4e4;--card-background-color:#1d1d1d;--secondary-background-color:#292929;--divider-color:#353535;--secondary-text-color:#aaa;--primary-color:#73bfbc;--primary-font-family:Arial,sans-serif}</style>",
      );
      await page.addScriptTag({
        path: "custom_components/ha_wartung/frontend/panel.js",
      });
      res[lang] = await page.evaluate(
        async ({ data, lang }) => {
          let p = document.createElement("ha-wartung-panel");
          Object.assign(p, {
            data,
            reg: { devices: [], sensors: [], areas: [] },
            tab: "tasks",
            _narrow: false,
            _hass: {
              language: lang,
              states: {},
              user: { is_admin: true },
              config: { time_zone: "Europe/Zurich" },
            },
          });
          document.body.append(p);
          let r = p.shadowRoot,
            output = {};
          function scan(root) {
            let a = [],
              w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
            while (w.nextNode()) {
              let t = w.currentNode;
              if (
                !t.parentElement.closest("style,script,svg") &&
                t.nodeValue.trim()
              )
                a.push(t.nodeValue.trim());
            }
            for (let el of root.querySelectorAll(
              "[placeholder],[aria-label],[title]",
            ))
              for (let k of ["placeholder", "aria-label", "title"])
                if (el.getAttribute(k)) a.push(el.getAttribute(k));
            return [...new Set(a)];
          }
          for (let [name, tab, layout] of [
            ["tasks", "tasks"],
            ["devices", "devices"],
            ["gallery", "devices", "gallery"],
            ["record", "devices"],
            ["models", "types", "cards"],
            ["modelsGallery", "types", "gallery"],
            ["inventory", "batteries", "cards"],
            ["list", "batteries", "list"],
            ["log", "log"],
            ["settings", "settings"],
          ]) {
            try {
              Object.assign(p, {
                tab,
                selected: name === "record" ? "coffee" : null,
                deviceLayout: layout,
                typeLayout: layout,
                inventoryLayout: layout,
              });
              p.draw();
              output[name] = scan(r);
              if (tab === "settings") {
                p.hass = {
                  ...p._hass,
                  states: {
                    "input_number.batterien_schwellwert": {
                      state: "25",
                      attributes: { min: 0, max: 100, step: 1 },
                    },
                  },
                };
                output.helperRefresh = scan(r);
              }
            } catch (e) {
              output[name] = ["ERR " + e];
            }
          }
          for (let [action, id] of [
            ["device", ""],
            ["device", "coffee"],
            ["edittype", "coffee"],
            ["rule", "r"],
            ["newrule", "coffee"],
            ["log", "coffee"],
            ["addbatterytype", ""],
            ["editbatterytype", "AAA"],
            ["material", ""],
            ["duplicatedevice", "coffee"],
            ["addtask", ""],
            ["newrule", "pad"],
            ["completion", "r"],
            ["deleterule", "r"],
            ["deletebattery", "pad"],
            ["deletematerial", "filter"],
            ["materialstock", "filter"],
            ["deletebatterytype", "AAA"],
            ["batterystock", "AA"],
            ["batterylog", "pad"],
            ["deletelog", "2026-10-11"],
            ["editlog", "2026-10-11"],
            ["delete", "pad"],
            ["addeventtype", ""],
            ["deleteeventtype", "maintenance"],
            ["deletecategory", "Smart Home"],
            ["renamecategory", "Smart Home"],
            ["addcategory", ""],
            ["requestpurchase", "battery:AAA"],
            ["shopping", ""],
            ["deleteshopping", "buy"],
            ["editshopping", "buy"],
            ["resetalldata", ""],
            ["restore", ""],
            ["importphotos", ""],
          ]) {
            try {
              await p.act(action, id);
              let d = r.querySelector("dialog");
              output[action + id] = d?.open ? scan(d) : ["ERR closed"];
              p.close();
            } catch (e) {
              output[action + id] = ["ERR " + e];
            }
          }
          output.validation = [
            "Bitte eine gültige Nachkauf-Schwelle für einen vorhandenen Batterietyp eingeben.",
            "Der Sensor gehört nicht zum ausgewählten HA-Gerät.",
            "1 Geräte und 2 Aufgaben geprüft · 1 Hinweise",
            "Bei «Demo» ist der benötigte Batterietyp noch nicht erfasst.",
            "Gestern",
            "15 % · Warnschwelle 25 %",
          ].map((value) => p.tr(value));
          output.tour = p
            .walkthroughSteps()
            .map((s) => [p.tr(s.title), p.tr(s.text)]);
          output.pdf = p
            .inventoryPdfPayload()
            .items.flatMap((t) => [t.name, t.usage || ""]);
          let keys = Object.keys(UI_TRANSLATIONS[lang] || {});
          output.keys = keys;
          return output;
        },
        { data, lang },
      );
      await page.close();
    }
    assert.deepEqual(
      res.en.keys.sort(),
      res.fr.keys.sort(),
      "Different EN and FR translation keys",
    );
    const examples = new Set([
      ...Object.values(devices).flatMap((d) => [d.name, d.notes]),
      ...views.map((v) => v.name),
      ...Object.values(logs).map((l) => l.note),
      ...Object.values(settings.battery_notes),
      ...Object.keys(settings.battery_inventory),
      ...settings.device_categories,
      "Kitchen",
      "Kitchen / Perfection 640",
      "Smart Home",
      "Kitchen window, Office window",
      "Weather station, Smoke alarm",
      "Carbon",
      "Carbon · kg",
      "| WMF",
      "WMF",
      "Perfection 640",
      "WMF Perfection 640",
      "WMF · Perfection 640 · Home appliances",
      ...views.map((v) => v.device_name + " – " + v.name),
      ...Object.values(devices).map(
        (d) => "Smart Home · " + d.battery_quantity + " × " + d.battery_type,
      ),
    ]);
    // Only data from the fixture, units, brand names and genuine cognates may be identical.
    const same = new Set([
      "EUR",
      "PDF",
      "kg",
      "Installation",
      "Shop",
      "English (EN)",
      "Français (FR)",
      "input_number.batterien_schwellwert",
    ]);
    const cognates = {
      en: [
        "Log",
        "Name",
        "Status",
        "April 2026",
        "September 2026",
        "d.m.yy",
        "mm.yy",
        "Link: -",
        "Jan",
        "Feb",
        "Apr",
        "Jun",
        "Jul",
        "Aug",
        "Nov",
      ],
      fr: ["Liste", "Galerie"],
    };
    const errors = new Set();
    for (const [lang, sections] of Object.entries(res)) {
      assert.equal(sections.tour.length, 10);
      for (const [area, values] of Object.entries(sections)) {
        if (area === "keys") continue;
        assert.ok(values.length, area);
        for (const text of values.flat()) {
          assert.ok(!text.startsWith("ERR"), lang + " " + area + " " + text);
          if (
            lang === "de" ||
            !/[a-zA-Zäöüß]/i.test(text) ||
            same.has(text) ||
            examples.has(text) ||
            cognates[lang].includes(text) ||
            /^Version [\d.]+ · [\d.]+$/.test(text)
          )
            continue;
          if (
            res.de[area].flat().includes(text) ||
            /\b(?:Geräte?|Aufgaben?|Einträge|Speichern|Fälligkeit|Benötigt|Stück|Bestand|auswählen|Bearbeiten|Schwellenwert|entfernen|Beispiel|Verbrauchsmaterial)\b/iu.test(
              text,
            )
          )
            errors.add(lang + " " + area + ": " + text);
        }
      }
    }
    assert.equal(errors.size, 0, [...errors].join("\n"));
    console.log(
      "DE/EN/FR passed:",
      res.en.keys.length,
      "keys,",
      Object.keys(res.de).length - 1,
      "scenarios per language",
    );
  } finally {
    await browser.close();
  }
})();
