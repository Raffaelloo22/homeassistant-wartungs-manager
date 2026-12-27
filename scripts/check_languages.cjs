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
  version: "1.4.0",
  version_date: "27.12.26",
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
          const switchOffsets = new Map();
          for (let [name, tab, layout] of [
            ["tasks", "tasks"],
            ["devices", "devices"],
            ["gallery", "devices", "gallery"],
            ["deviceInventory", "devices", "inventory"],
            ["record", "devices"],
            ["models", "types", "cards"],
            ["modelsGallery", "types", "gallery"],
            ["inventory", "batteries", "cards"],
            ["list", "batteries", "list"],
            ["log", "log"],
            ["analysis", "analysis"],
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
              p.style.width = "3840px";
              for (const selector of [".header-title", "#body"]) {
                const offset = r.querySelector(selector).getBoundingClientRect().left - p.getBoundingClientRect().left;
                if (Math.abs(offset - 24) > 1) throw Error(name + " left offset " + selector + ": " + offset);
              }
              p.style.removeProperty("width");
              if (["devices", "types", "log"].includes(tab) && !p.selected) {
                const buttons = [...r.querySelectorAll(tab === "log" ? "#logyear, #logyear + [data-action=logpurchases]" : ".device-switches button")];
                const rects = buttons.map(el => el.getBoundingClientRect());
                if (rects.length < (tab === "log" ? 2 : 4) || rects.some(box => !box.height || Math.abs(box.top - rects[0].top) > 1 || box.height !== rects[0].height))
                  throw Error(name + " toolbar " + JSON.stringify(rects.map(box => [box.top,box.height])));
              }
              if (["devices", "types", "batteries"].includes(tab) && !p.selected) {
                const toggle = r.querySelector(tab === "batteries" ? "#inventory-layout" : ".device-switches > .index-switch:has([data-action=devicelayout], [data-action=typelayout])");
                for (const width of [1600, 3000]) {
                  p.style.width = width + "px";
                  const x = toggle.getBoundingClientRect().left;
                  const gap = x - toggle.previousElementSibling.getBoundingClientRect().right;
                  if (gap < 12 || gap > 32 || Math.abs((switchOffsets.get(tab) ?? x) - x) > 1)
                    throw Error(name + " switch offset " + x + ", gap " + gap);
                  switchOffsets.set(tab, x);
                }
                p.style.removeProperty("width");
              }
              const gridSelector = {
                tasks: ".task-section .task-grid",
                devices: ".device-grid",
                models: ".type-list",
                inventory: ".device-grid",
                gallery: ".device-gallery",
                modelsGallery: ".device-gallery",
              }[name];
              if (gridSelector) {
                const grids = [...r.querySelectorAll(gridSelector)].filter(el => el.childElementCount);
                if (!grids.length) throw Error("Missing grid " + name);
                for (const [width, cards, photos] of [[320,1,1],[900,2,4],[1300,3,5],[1700,4,7],[2200,5,10],[3840,5,10]]) {
                  p.style.width = width + "px";
                  for (const grid of grids) {
                    for (const actions of grid.querySelectorAll(".inventory-actions")) {
                      const buy = actions.querySelector(".inventory-purchase");
                      const edit = actions.querySelector("button:not(.inventory-purchase)");
                      if (!buy || !edit) continue;
                      const top = edit.getBoundingClientRect(), bottom = buy.getBoundingClientRect();
                      if (top.bottom > bottom.top || Math.abs(top.right - bottom.right) > 1 ||
                          Math.min(top.height, bottom.height) < (matchMedia("(any-pointer:coarse)").matches ? 44 : 30))
                        throw Error("Inventory action layout at " + width);
                    }
                    if (grid.closest('[data-tour-target="tasks-list"]')) {
                      const heights = [...grid.children].map(el => el.getBoundingClientRect().height);
                      if (Math.max(...heights) - Math.min(...heights) > 1) throw Error("Unequal task heights at " + width);
                    }
                    const count = getComputedStyle(grid).gridTemplateColumns.split(" ").length;
                    if (count !== (layout === "gallery" ? photos : cards) || grid.scrollWidth > grid.clientWidth + 1)
                      throw Error(name + " at " + width + ": " + count + " columns, " + grid.scrollWidth + "/" + grid.clientWidth);
                  }
                }
                p.style.removeProperty("width");
              }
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
      await page.evaluate(() => {
        const panel = document.querySelector("ha-wartung-panel");
        Object.assign(panel, { tab: "devices", selected: null, deviceLayout: "cards" });
        for (const tab of ["types", "devices"]) {
          for (const layout of tab === "types" ? ["cards", "gallery"] : ["cards", "gallery", "inventory"]) {
            Object.assign(panel, {tab, typeLayout: layout, deviceLayout: layout, deviceMode: "all"});
            panel.draw();
            const root = panel.shadowRoot;
            const filter = root.querySelector("#manufacturerfilter");
            if (filter.previousElementSibling.id !== (tab === "types" ? "typecategory" : "area"))
              throw Error("Manufacturer filter position");
            const selector = tab === "types" ? ".type-card" : layout === "inventory" ? ".asset-inventory tbody tr" : layout === "gallery" ? ".gallery-card" : ".device-grid > .row";
            const count = () => root.querySelectorAll(selector).length;
            const before = count();
            filter.value = "wmf";
            filter.dispatchEvent(new Event("change"));
            if (count() !== 1 || before <= 1) throw Error("Manufacturer filter " + tab + "/" + layout + ": " + before + " to " + count());
            filter.value = "";
            filter.dispatchEvent(new Event("change"));
            if (count() !== before) throw Error("Reset manufacturer filter");
          }
        }
        panel.deviceLayout = "cards";
        for (const deviceMode of ["storage", "archive", "trash"]) {
          panel.deviceMode = deviceMode;
          panel.draw();
          const hint = panel.shadowRoot.querySelector(".device-mode-hint");
          for (const width of [360, 1600]) {
            panel.style.width = width + "px";
            if (!hint || hint.clientWidth !== hint.parentElement.clientWidth || hint.scrollWidth > hint.clientWidth)
              throw Error("Device filter hint width: " + deviceMode + " at " + width);
          }
        }
        panel.style.removeProperty("width");
      });
      if (lang === "de") for (const tab of ["devices", "batteries"]) {
        await page.evaluate(tab => {
          const p = document.querySelector("ha-wartung-panel");
          Object.assign(p, { tab, selected: null, deviceLayout: "inventory", inventoryLayout: "list", deviceMode: "all" });
          p.draw();
        }, tab);
        if (tab === "batteries") {
          assert.equal(await page.locator("#inventory-layout [data-id=list]").textContent(), "Inventar");
          const stock = page.locator(".inventory-list-stock");
          assert.equal(await page.locator(".inventory-list table").count(), 2);
          assert.ok(await stock.evaluateAll(rows => rows.every(el => Math.abs(el.firstElementChild.getBoundingClientRect().left - rows[0].getBoundingClientRect().left) < 1)));
        }
        const pdf = page.locator('[data-action="inventorypdf"]');
        assert.equal(await pdf.count(), 1);
        assert.equal(await pdf.textContent(), "diese Ansicht als PDF ausgeben");
        assert.equal(await page.locator("#inventory-layout [data-action=inventorypdf]").count(), 0);
        const projection = () => page.evaluate(() => {
          const panel = document.querySelector("ha-wartung-panel");
          return panel.tab === "devices" ? panel.devicePdfPayload() : panel.inventoryPdfPayload();
        });
        if (tab === "devices") {
          const data = await projection();
          assert.equal(data.view, "devices");
          assert.match(data.total.label, /^\d+ Geräte?( · \d+ ohne Kaufpreis)?$/);
          assert.match(data.filters, /^Filter: Status: .*Gruppierung:/);
          assert.ok(data.groups.length && /^\d+ Geräte?/.test(data.total.label) && !data.total.label.includes("Gesamtsumme") && data.groups.every(g=>!g.subtotal || !g.subtotal.label.includes("Zwischensumme")) && data.total.amounts.length === 2);
          assert.equal(data.groups[0].rows[0].length, 7);
          const toggle = page.locator(".asset-inventory .inventory-toggle").first();
          await toggle.click({timeout:3000});
          const folded = await projection();
          assert.deepEqual(folded.groups[0], {...data.groups[0], collapsed:true, rows:[]});
          assert.deepEqual(folded.total, data.total);
          await toggle.click();
          assert.deepEqual(await projection(),data);
        }
        const header = page.locator(".asset-scroll th:nth-child(2)").first();
        const grip = header.locator(".asset-grip");
        const before = (await header.boundingBox()).width;
        const box = await grip.boundingBox();
        await page.mouse.move(box.x + 6, box.y + 8);
        await page.mouse.down();
        await page.mouse.move(box.x + 56, box.y + 8, { steps: 5 });
        await page.mouse.up();
        assert.ok(Math.abs((await header.boundingBox()).width - before - 50) < 2);
        if (tab === "batteries") {
          const other = page.locator(".inventory-list th:nth-child(2)").last();
          assert.ok(Math.abs((await other.boundingBox()).width - before - 50) < 2);
          await other.locator(".asset-grip").press("ArrowLeft");
          assert.ok(Math.abs((await other.boundingBox()).width - before - 40) < 2);
        } else await grip.press("ArrowLeft");
        assert.ok(Math.abs((await header.boundingBox()).width - before - 40) < 2);
        if (tab === "batteries") {
          const headers = page.locator(".inventory-list th");
          const start = await header.locator("button").boundingBox();
          const end = await headers.first().boundingBox();
          await page.mouse.move(start.x + 5, start.y + 5);
          await page.mouse.down();
          await page.mouse.move(end.x + 12, end.y + 10, {steps: 6});
          await page.mouse.up();
          assert.deepEqual(await headers.evaluateAll(h => h.map(c => c.dataset.column)), ["1","0","2","1","0","2"]);
          assert.deepEqual((await projection()).order, [1,0,2]);
          assert.ok(Math.abs((await headers.first().boundingBox()).width - before - 40) < 2);
          await headers.first().locator("button").press("Alt+ArrowRight");
          assert.deepEqual((await projection()).order, [0,1,2]);
        }
      }
      if (lang === "de") {
        await page.evaluate(() => {
          const p = document.querySelector("ha-wartung-panel");
          Object.assign(p, {tab:"devices", deviceLayout:"inventory", deviceMode:"all"});
          p.draw();
        });
        const grouping = page.locator("#group-by");
        await grouping.selectOption("none");
        assert.equal(await page.locator(".asset-scroll table").count(), 1);
        assert.equal(await page.locator(".category-title").count(), 0);
        const byColumn = i => page.locator(`th[data-column="${i}"]`).first();
        await byColumn(5).locator("button").click();
        assert.equal(await byColumn(5).getAttribute("aria-sort"), "ascending");
        await byColumn(5).locator("button").click();
        assert.equal(await byColumn(5).getAttribute("aria-sort"), "descending");
        const width = (await byColumn(1).boundingBox()).width;
        await byColumn(1).locator("button").dragTo(byColumn(3));
        assert.equal(await byColumn(1).evaluate(el => el.cellIndex), 3);
        assert.ok(Math.abs((await byColumn(1).boundingBox()).width - width) < 2);
        await grouping.selectOption("manufacturer");
        assert.ok(await page.locator(".category-title").count());
        assert.ok(await page.locator('th[data-column="1"]').evaluateAll(ths => ths.every(el => el.cellIndex === 3)));
        for (const mode of ["manufacturer", "category", "area"]) {
          await grouping.selectOption(mode);
          const groups = page.locator(".asset-inventory .device-category");
          const first = groups.first(), second = groups.nth(1);
          const toggle = first.locator(".inventory-toggle");
          const total = page.locator(".asset-inventory > .asset-total");
          const before = await total.innerText();
          assert.ok(await groups.count() >= 2);
          assert.equal(await toggle.getAttribute("aria-expanded"), "true");
          await toggle.click();
          assert.ok(await first.locator("table").isHidden());
          assert.ok(await first.locator(".asset-total").isVisible());
          assert.ok(await second.locator("table").isVisible());
          const cell = second.locator("th").first();
          const oldWidth = (await cell.boundingBox()).width;
          await cell.locator(".asset-grip").press("ArrowRight");
          assert.ok((await cell.boundingBox()).width > oldWidth);
          await cell.locator("button").click();
          assert.equal(await toggle.getAttribute("aria-expanded"), "false");
          assert.equal(await total.innerText(), before);
          await toggle.press("Enter");
          assert.ok(await first.locator("table").isVisible());
        }
      }
      await page.evaluate(() => {
        const p = document.querySelector("ha-wartung-panel");
        p.tab = "analysis";
        p.openMetric = null;
        p.draw();
      });
      const tiles = page.locator(".settings-metrics > button");
      const ids = () => tiles.evaluateAll(items => items.map(item => item.dataset.id));
      const order = await ids();
      assert.equal(order.length,8);
      await tiles.first().locator(".metric-handle").dragTo(tiles.last(), {timeout:4000});
      assert.deepEqual(await ids(), [...order.slice(1),order[0]]);
      assert.equal(await page.locator("#metric-detail").isVisible(),false);
      await tiles.last().press("Alt+ArrowLeft");
      assert.equal((await ids())[6],order[0]);
      await tiles.nth(6).dragTo(tiles.first(), {timeout:4000});
      assert.deepEqual(await ids(),order);
      const taskYear = page.locator('[data-chart-year="tasks"]');
      const costYear = page.locator('[data-chart-year="costs"]');
      assert.equal(await page.locator(".year-chart").count(), 2);
      const charts=page.locator(".year-chart");
      const chartIds=()=>charts.evaluateAll(items=>items.map(item=>item.dataset.id));
      await charts.last().locator(".metric-handle").dragTo(charts.first(),{timeout:4000});
      assert.deepEqual(await chartIds(),["cost-chart","task-chart"]);
      await charts.first().locator(".metric-handle").press("Alt+ArrowDown");
      assert.deepEqual(await chartIds(),["task-chart","cost-chart"]);
      await taskYear.selectOption("all",{timeout:3000});
      assert.equal(await charts.locator("polyline").count(),1);
      assert.equal(await costYear.inputValue(),"2026");
      await costYear.selectOption("all",{timeout:3000});
      assert.equal(await charts.locator("polyline").count(),3);
      assert.equal(await charts.locator(".annual-scroll").count(),2);
      await costYear.selectOption("2026",{timeout:3000});
      await taskYear.selectOption("2025", {timeout:3000});
      assert.equal(await costYear.inputValue(), "2026");
      await costYear.selectOption("2025", {timeout:3000});
      await taskYear.selectOption("2026", {timeout:3000});
      assert.equal(await costYear.inputValue(), "2025");
      await costYear.selectOption("2026", {timeout:3000});
      for (const id of ["previousCosts", "costs"]) {
        const tile = page.locator(`.settings-metrics [data-id="${id}"]`);
        await tile.click({ timeout: 2500 });
        assert.equal(await tile.getAttribute("aria-expanded"), "true");
        const title = await tile.locator(".metric-label").textContent();
        assert.ok((await page.locator("#metric-detail").textContent()).includes(title));
      }
      await page.evaluate(() => {
        const p = document.querySelector("ha-wartung-panel");
        p.tab="devices"; p.selected="coffee";
        p.data.logs.sample={id:"sample",device_id:"coffee",event_date:"2026-12-01",kind:"installation",note:"   "};
        p.data.logs.costOnly={id:"costOnly",device_id:"coffee",event_date:"2026-12-02",kind:"purchase",cost:30};
        p.draw();
      });
      for (const width of [1280,360]) {
        await page.setViewportSize({width,height:850});
        const offsets = await page.locator(".history-single").evaluateAll(items => items.map(item=>{
          const center = el => {const b=el.getBoundingClientRect();return b.y+b.height/2;};
          return Math.abs(center(item)-center(item.parentNode.querySelector("time")));
        }));
        assert.equal(offsets.length,2);
        assert.ok(offsets.every(delta=>delta<1));
        assert.ok(await page.locator(".history-single .history-cost").count()===1);
        const eventsAboveNotes = await page.locator(".history-row > .tag").evaluateAll(tags =>
          tags.map(tag => tag.getBoundingClientRect().bottom <=
            tag.parentElement.querySelector(".history-text").getBoundingClientRect().top));
        assert.ok(eventsAboveNotes.length && eventsAboveNotes.every(Boolean));
      }
      await page.evaluate(() => document.querySelector("ha-wartung-panel").act("device", "weather"));
      const options = page.locator("dialog .device-options");
      const warning = options.locator('[name="battery_alert_enabled"]');
      const hidden = options.locator('[name="hide_from_inventory"]');
      await page.setViewportSize({ width: 1024, height: 850 });
      const checkAlignment = async () => {
        const offsets = await options.locator('input:visible').evaluateAll(inputs => inputs.map(input => {
          const range = document.createRange();
          range.selectNodeContents(input.parentElement);
          const line = [...range.getClientRects()].find(rect => rect.left >= input.getBoundingClientRect().right);
          const box = input.getBoundingClientRect();
          return Math.abs(box.y + box.height / 2 - line.y - line.height / 2);
        }));
        assert.ok(offsets.length && offsets.every(delta => delta < 2), JSON.stringify(offsets));
      };
      await checkAlignment();
      const left = await warning.boundingBox(), right = await hidden.boundingBox();
      assert.ok(left && right && right.x > left.x && Math.abs(left.y-right.y) < 2);
      await page.setViewportSize({ width: 360, height: 800 });
      assert.ok((await hidden.boundingBox()).y > (await warning.boundingBox()).y);
      assert.ok(await options.evaluate(el => el.scrollWidth <= el.clientWidth));
      await checkAlignment();
      await page.evaluate(() => {
        const p = document.querySelector("ha-wartung-panel");
        p.close();
        return p.act("device","coffee");
      });
      assert.ok(await warning.isHidden());
      await hidden.check();
      await checkAlignment();
      await page.setViewportSize({width:1024,height:850});
      await checkAlignment();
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
      fr: ["Liste", "Galerie", "Analyse"],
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
