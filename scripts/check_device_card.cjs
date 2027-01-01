const assert = require("node:assert/strict");
const fs = require("node:fs");

module.exports = async function checkDeviceCard(browser) {
  const capture = process.env.WM_DEMO_PHOTO;
  const page = await browser.newPage({
    offline: true,
    viewport: { width: 560, height: 980 },
    deviceScaleFactor: 2,
  });
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.setContent(
    "<style>body{margin:0;background:#111;--primary-color:#65d5d2;--primary-text-color:#f6f8fa;--secondary-text-color:#b8c1c7;--ha-card-background:#1c2023}</style><wm-geraeteakte></wm-geraeteakte>",
  );
  await page.addScriptTag({
    path: "custom_components/ha_wartung/frontend/device-card.js",
  });
  const card = page.locator("wm-geraeteakte");
  await card.evaluate(
    (el, photo) => {
      el.setConfig({ device_id: "coffee" });
      const data = {
        devices: {
          coffee: {
            id: "coffee",
            name: "Kaffeemaschine",
            area: "Küche",
            device_type_id: "model",
            serial: "DEMO-042",
            notes: "Filter nach dem Wechsel im Gerätemenü zurücksetzen.",
          },
          grinder: { id: "grinder", name: "Kaffeemühle", area: "Küche" },
          other: { id: "other", name: "Altgerät", deleted_at: "2026-01-01" },
        },
        device_types: {
          model: {
            name: "WMF Perfection 640",
            model: "Perfection 640",
            manufacturer: "WMF",
            category: "Haushalt",
            photo_id: "photo",
          },
        },
        photos: { photo: { src: photo } },
        rules: {},
        settings: {
          currency: "CHF",
          consumables: {
            filter: { name: "Wasserfilter", device_ids: ["coffee"] },
            cleaner: { name: "Entkalkungstabletten", device_ids: ["coffee"] },
          },
        },
        logs: [
          {
            kind: "purchase",
            note: "bei Musterhandel",
            event_date: "2025-03-14",
            cost: 549.95,
          },
          {
            kind: "maintenance",
            note: "Wasserfilter gewechselt",
            event_date: "2026-10-09",
            cost: 18,
          },
          {
            kind: "maintenance",
            note: "Maschine entkalkt",
            event_date: "2026-08-20",
          },
        ].map((l) => ({ ...l, device_id: "coffee" })),
      };
      el.hass = {
        language: "de",
        themes: { darkMode: true },
        states: {},
        user: { id: "demo", is_admin: true },
        connection: { subscribeEvents: async () => () => {} },
        callWS: async (msg) => {
          if (msg.action !== "get") throw Error("Unexpected write");
          return data;
        },
      };
    },
    capture
      ? "data:image/png;base64," + fs.readFileSync(capture).toString("base64")
      : "",
  );
  const shot = async (name) => {
    if (capture)
      await card.screenshot({ path: "docs/images/dashboard/" + name + ".png" });
  };
  const toggle = card.locator("#toggle"),
    search = card.locator("input");
  await toggle.waitFor({ timeout: 5000 });
  assert.equal(await card.locator(".brand").getAttribute("href"), "/wartung");
  await shot("geraeteakte");
  await search.fill("Kaffee");
  assert.equal(await card.locator("#results button").count(), 2);
  await shot("geraetesuche");
  await card.locator("#results button").first().click();
  await toggle.click();
  await shot("wartungslog");
  for (const [lang, title, label, log] of [
    ["de", "Geräteakte", "Kaufpreis", "Wartungslog ausblenden"],
    ["en", "Device record", "Purchase price", "Hide maintenance log"],
    ["fr", "Fiche de l’appareil", "Prix d’achat", "Masquer le journal"],
  ]) {
    await card.evaluate((el, language) => {
      el.hass = { ...el.h, language };
    }, lang);
    assert.equal(await card.locator(".title").textContent(), title);
    assert.ok((await card.locator("dt").allTextContents()).includes(label));
    assert.equal(await toggle.textContent(), log);
    assert.equal(
      await card.locator(".entry time").last().textContent(),
      "14.03.25",
    );
    assert.equal(
      await card.locator(".entry .cost").last().textContent(),
      "CHF 550",
    );
    for (const width of [300, 400, 560]) {
      await page.setViewportSize({ width, height: 980 });
      assert.ok(
        await card.evaluate((el) => {
          const root = el.shadowRoot,
            main = root.querySelector("main");
          return (
            main.scrollWidth <= main.clientWidth &&
            root.querySelector(".materials").offsetWidth ===
              root.querySelector("dl").offsetWidth
          );
        }),
      );
    }
  }
  await toggle.click();
  assert.equal(await card.locator("#log").isVisible(), false);
  await card.evaluate((el) => {
    el.hass = { ...el.h, user: { is_admin: false } };
  });
  assert.equal(await card.locator("h1").count(), 0);
  assert.equal(await search.isDisabled(), true);
  assert.deepEqual(errors, []);
  await page.close();
  console.log(
    "Device card passed: DE/EN/FR, search, log, responsive layout and restricted access",
  );
};
