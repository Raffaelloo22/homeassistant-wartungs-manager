{
  const tag = "wm-geraeteakte";
  const esc = (v) =>
    String(v ?? "").replace(/[&<>"']/g, (c) => "&#" + c.charCodeAt(0) + ";");
  const norm = (s) =>
    String(s || "")
      .toLowerCase()
      .normalize("NFD")
      .replace(/\p{M}/gu, "");
  const date = (s) =>
    s
      ? esc(
          s
            .split("-")
            .reverse()
            .join(".")
            .replace(/\.\d{2}(\d{2})$/, ".$1"),
        )
      : "–";
  const svg = (d) =>
    '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="' + d + '"/></svg>';
  const icon = svg("M3 11a9 9 0 1 1 2 7M3 5v6h6m3-4v5l4 2");
  const translations = {
    Geräteakte: ["Device record", "Fiche de l’appareil"],
    "Geräteübersicht öffnen": [
      "Open device list",
      "Ouvrir la liste des appareils",
    ],
    "Gerät suchen": ["Search devices", "Rechercher un appareil"],
    "Gerät, Hersteller oder Bereich suchen": [
      "Search by device, manufacturer or area",
      "Rechercher par appareil, fabricant ou zone",
    ],
    "Laden …": ["Loading…", "Chargement…"],
    "Für die Geräteakte sind Administratorrechte erforderlich.": [
      "Administrator access is required.",
      "Accès administrateur requis.",
    ],
    "Geräte konnten nicht geladen werden.": [
      "Unable to load devices.",
      "Impossible de charger les appareils.",
    ],
    "Erneut laden": ["Retry", "Réessayer"],
    "Kein Gerät gefunden.": ["No matching devices.", "Aucun appareil trouvé."],
    "Wähle ein Gerät über die Suche aus.": [
      "Search for a device to open its record.",
      "Recherchez un appareil pour ouvrir sa fiche.",
    ],
    Kauf: ["Purchase", "Achat"],
    Installation: ["Installation", "Installation"],
    Wartung: ["Maintenance", "Entretien"],
    Reparatur: ["Repair", "Réparation"],
    Prüfung: ["Inspection", "Contrôle"],
    Ersatz: ["Replacement", "Remplacement"],
    Notiz: ["Note", "Note"],
    Hersteller: ["Manufacturer", "Fabricant"],
    Typ: ["Type", "Type"],
    Kaufdatum: ["Purchase date", "Date d’achat"],
    Kaufpreis: ["Purchase price", "Prix d’achat"],
    Seriennummer: ["Serial number", "Numéro de série"],
    Batterie: ["Battery", "Pile"],
    Batteriestand: ["Battery level", "Niveau de pile"],
    Verbrauchsmaterial: ["Consumables", "Consommables"],
    Papierkorb: ["Trash", "Corbeille"],
    Archiv: ["Archive", "Archives"],
    Lager: ["Storage", "En stock"],
    "Bereich: ": ["Area: ", "Zone : "],
    "Kategorie: ": ["Category: ", "Catégorie : "],
    Notizen: ["Notes", "Notes"],
    "Wartungslog anzeigen": ["Show maintenance log", "Afficher le journal"],
    "Wartungslog ausblenden": ["Hide maintenance log", "Masquer le journal"],
    Batteriewechsel: ["Battery replacement", "Remplacement des piles"],
    "Keine Einträge.": ["No entries.", "Aucune entrée."],
    "Gerät suchen und Wartungslog anzeigen.": [
      "Find a device and view its maintenance log.",
      "Rechercher un appareil et consulter son journal.",
    ],
  };
  function translator(language) {
    const index = ["en", "fr"].indexOf(language.split("-")[0]);
    return (key) => translations[key]?.[index] ?? key;
  }
  class DeviceFile extends HTMLElement {
    static getStubConfig() {
      return {};
    }
    getCardSize() {
      return 11;
    }
    getGridOptions() {
      return { columns: 12, rows: "auto" };
    }
    setConfig(c) {
      this.cfg = c;
      this.idValue = c.device_id;
      this.expanded = false;
      if (this.data) this.display();
    }
    constructor() {
      super();
      const root = this.attachShadow({ mode: "open" });
      root.innerHTML = `<style>
*{box-sizing:border-box}:host{display:block;container-type:inline-size;color-scheme:inherit;margin:0;background:transparent;color:var(--primary-text-color,#f1f4f4);font:15px/1.42 -apple-system,BlinkMacSystemFont,Arial,sans-serif;--a:var(--primary-color,#83d6d0);--line:#393e41;--muted:var(--secondary-text-color,#adb5b9)}main{margin:0;width:100%;background:var(--ha-card-background,var(--card-background-color,#1d2023));border:1px solid #3c4246;border-radius:21px;padding:22px 23px 21px}header,button,.row,.search,footer,a{display:flex;align-items:center;gap:10px}header{margin-bottom:19px;font-size:20px;font-weight:650;letter-spacing:-.45px}header img{width:28px}small{color:var(--muted);font-size:13px;font-weight:400;letter-spacing:0}header small{margin-left:auto}.search{background:var(--secondary-background-color,#141719);border:1px solid #454c50;color:var(--muted);border-radius:11px;padding:0 13px}.search:focus-within{border-color:var(--a)}input,button{color:inherit;font:inherit;background:none;border:none;padding:0}input{width:100%;height:44px;outline:none;min-width:0}input::placeholder{color:#acb3b7}button,a{cursor:pointer}svg{width:19px;height:19px;flex:none;fill:none;stroke:currentColor;stroke-width:1.8;stroke-linejoin:round;stroke-linecap:round}.row{gap:19px;margin:22px 0}.photo{background:#f7f8f8;width:122px;height:127px;object-fit:contain;padding:7px;border-radius:13px}.state{display:inline-block;color:var(--muted);font-size:12px;border:1px solid var(--line);border-radius:6px;padding:2px 7px}h1{color:var(--primary-color,#03a9f4);font-size:24px;line-height:1.18;margin:6px 0 3px;letter-spacing:-.6px}strong{font-weight:550;color:var(--wm-model-text,#fff)}.place{font-size:14px;color:var(--muted);margin-top:10px;display:grid;gap:2px}.place:empty{display:none}dd .shop{display:block;font-size:12px;margin-top:2px}dl .materials{grid-column:1/-1}dl{margin:0;display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:18px 10px;padding:18px 0;border-block:1px solid var(--line)}.label{font-size:13px;color:var(--muted);margin-bottom:3px}dt{font-size:12px;color:var(--muted);margin-bottom:3px}dd{margin:0;font-weight:400;overflow-wrap:anywhere;font-variant-numeric:tabular-nums}p{margin:15px 0;color:inherit}a{color:var(--a);font-size:14px;gap:5px;text-decoration:none}a:hover{text-decoration:underline}#toggle{width:100%;min-height:44px;font-size:14px;border-radius:10px;padding:8px 12px;background:#273b3d;color:#a4e4df;font-weight:600}#toggle:hover{background:#2f4849}#toggle svg:last-child{margin-left:auto}#toggle[aria-expanded=true] svg:last-child{transform:rotate(180deg)}dd{font-size:14px;line-height:1.42}#results button{width:100%;padding:12px 5px;border-bottom:1px solid var(--line);text-align:left}#results button:hover{color:var(--a)}#results img{width:38px;height:38px;background:white;border-radius:5px;object-fit:contain}#results small{margin-left:auto}button:focus-visible,a:focus-visible{outline:2px solid var(--a)}[hidden]{display:none} @container(max-width:485px){main{padding:16px;margin:0}dl{grid-template-columns:1fr 1fr}.photo{width:88px;height:108px}.row{gap:12px}h1{font-size:20px}header small{font-size:11px}.place{font-size:12px}input{font-size:14px}}
ha-card{border:0}main{overflow-wrap:anywhere}.row>div{min-width:0}p,dd{white-space:pre-line}#results{max-height:320px;overflow:auto}#toggle{margin-top:15px}#toggle svg{color:inherit}input{color:var(--primary-text-color)}.photo{flex-shrink:0}@container(max-width:390px){header small{display:none}.photo{width:75px}.row h1{font-size:18px}}
    header{flex-wrap:wrap}
    #log{margin-top:4px;font-size:13px;line-height:1.4;font-variant-numeric:tabular-nums}
    .entry{display:grid;grid-template-columns:8ch minmax(0,1fr) auto;align-items:baseline;column-gap:6px;padding:8px 0}
    .entry+.entry{border-top:1px solid var(--divider-color,var(--line))}
    .entry:last-child{padding-bottom:0}
    .entry time,.entry small{color:var(--muted)}
    .entry b{font-weight:600}
    .entry .cost{grid-column:3;text-align:right}
    .entry small{grid-column:2/-1;white-space:pre-line;font-size:12px;margin-top:2px}
    @container(max-width:390px){
      .entry{grid-template-columns:minmax(0,1fr) auto}
      .entry .cost{grid-area:1/2}
      .entry b,.entry small{grid-column:1/-1}
    }
    .brand{margin-left:auto;min-height:34px;gap:7px;font-size:13px;color:var(--primary-text-color);font-weight:500;letter-spacing:0}
    .brand img{order:1;flex:none;width:30px;height:30px}
    @container(max-width:340px){header{font-size:17px;gap:4px}.brand{font-size:12px}.brand img{width:26px;height:26px}}
    </style><ha-card><main><header><span class="title"></span><a class="brand" href="/wartung" ><img alt="" src="data:image/png;base64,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">Wartungs-Manager</a></header>
    <div class="search">${svg("M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0M15 15l6 6")}<input type="search"  autocomplete="off"></div>
    <div id="results"></div><article></article></main></ha-card>`;
      // The panel restores the active tab per HA user on navigation.
      root.querySelector(".brand").onclick = () => {
        const id = this.h?.user?.id;
        if (id)
          try {
            localStorage.setItem("ha_wartung.active_tab:" + id, "devices");
          } catch {}
      };
      this.q = root.querySelector("input");
      this.out = root.querySelector("article");
      this.res = root.querySelector("#results");
      this.translate();
      this.q.oninput = () => this.search();
      this.q.onkeydown = (e) => {
        e.stopPropagation();
        if (e.key === "Enter") this.res.querySelector("button")?.click();
        if (e.key === "Escape") {
          this.q.value = "";
          this.search();
        }
      };
      this.res.onclick = (e) => {
        const b = e.target.closest("button");
        if (b) this.select(b.dataset.id);
      };
      this.out.onclick = (e) => {
        const b = e.target.closest("button");
        if (!b) return;
        if (b.dataset.id) return this.select(b.dataset.id);
        if (b.id === "retry") return this.load();
        if (b.id === "toggle") {
          this.expanded = !this.expanded;
          this.display();
          this.out.querySelector("#toggle").focus({ preventScroll: true });
        }
      };
    }
    translate() {
      const saved = this.data?.settings?.language;
      const language = ["de", "en", "fr"].includes(saved)
        ? saved
        : this.h?.language || navigator.language;
      this.t = translator(language);
      const brand = this.shadowRoot.querySelector(".brand");
      this.shadowRoot.querySelector(".title").textContent =
        this.t("Geräteakte");
      brand.title = this.t("Geräteübersicht öffnen");
      brand.setAttribute("aria-label", "Wartungs-Manager – " + brand.title);
      this.q.placeholder = this.t("Gerät, Hersteller oder Bereich suchen");
      this.q.setAttribute("aria-label", this.t("Gerät suchen"));
    }
    select(id) {
      this.idValue = id;
      this.expanded = false;
      this.q.value = "";
      this.search();
    }
    set hass(h) {
      const prev = this.h;
      this.h = h;
      const dark =
        h.themes?.darkMode ??
        matchMedia("(prefers-color-scheme: dark)").matches;
      this.style.setProperty("--wm-model-text", dark ? "#fff" : "#000");
      if (
        prev?.user?.id !== h.user?.id ||
        prev?.user?.is_admin !== h.user?.is_admin ||
        prev?.connection !== h.connection
      ) {
        this.stop();
        this.translate();
        this.start();
        return;
      }
      if (prev.language !== h.language) {
        this.translate();
        if (this.data) this.search();
      }
      const k = this.data?.devices[this.idValue]?.battery_entity_id;
      if (k && prev.states[k] !== h.states[k]) this.display();
    }
    connectedCallback() {
      this.start();
    }
    disconnectedCallback() {
      this.stop();
    }
    stop() {
      this.token = null;
      this.data = null;
      this.unsubscribe?.();
      this.unsubscribe = null;
      this.res.replaceChildren();
      this.q.value = "";
      this.out.textContent = "";
    }
    start() {
      if (!this.isConnected || !this.h || this.token) return;
      if (!this.h.user?.is_admin) {
        this.out.textContent = this.t(
          "Für die Geräteakte sind Administratorrechte erforderlich.",
        );
        this.q.disabled = true;
        return;
      }
      this.q.disabled = false;
      this.out.textContent = this.t("Laden …");
      const token = (this.token = {});
      this.load();
      this.h.connection
        .subscribeEvents(() => {
          if (this.token === token) this.load();
        }, "ha_wartung_changed")
        .then((un) => {
          if (token === this.token) this.unsubscribe = un;
          else un();
        })
        .catch(() => {});
    }
    async load() {
      const token = this.token;
      if (!token) return;
      if (token.busy) {
        token.again = true;
        return;
      }
      token.busy = true;
      try {
        const data = await this.h.callWS({
          type: "ha_wartung/request",
          action: "get",
          payload: {
            fields: [
              "devices",
              "device_types",
              "logs",
              "settings",
              "currency",
              "photos",
              "rules",
            ],
          },
        });
        if (this.token !== token) return;
        this.data = data;
        this.translate();
        this.devices = Object.values(data.devices)
          .filter((d) => !d.deleted_at)
          .sort(
            (a, b) =>
              Number(!!(a.archived || a.archived_at)) -
                Number(!!(b.archived || b.archived_at)) ||
              a.name.localeCompare(b.name, "de", { numeric: true }),
          );
        if (!this.idValue) this.idValue = this.devices[0]?.id;
        this.search();
      } catch {
        if (this.token === token) {
          this.data = null;
          this.res.replaceChildren();
          this.out.hidden = false;
          this.out.innerHTML =
            "<p>" +
            this.t("Geräte konnten nicht geladen werden.") +
            '</p><button id="retry">' +
            this.t("Erneut laden") +
            "</button>";
        }
      } finally {
        token.busy = false;
        if (token.again) {
          token.again = false;
          this.load();
        }
      }
    }
    photo(d) {
      const src =
        this.data.photos[
          this.data.device_types[d.device_type_id]?.photo_id || d.photo_id
        ]?.src || d.photo_thumbnail;
      return /^data:image\/(?:jpeg|png|webp);base64,[a-z0-9+/]+=*$/i.test(
        src || "",
      )
        ? '<img class="photo" alt="" src="' + esc(src) + '">'
        : "";
    }
    search() {
      if (!this.data) return;
      const v = norm(this.q.value.trim());
      this.res.replaceChildren();
      this.out.hidden = !!v;
      if (!v) return this.display();
      const rows = this.devices.filter((d) => {
        const s = norm(
          [
            d.name,
            d.manufacturer,
            d.model,
            d.area,
            d.serial,
            d.category,
            this.data.device_types[d.device_type_id]?.name,
          ].join(" "),
        );
        return v.split(/\s+/).every((x) => s.includes(x));
      });
      this.res.innerHTML =
        rows
          .map(
            (d) =>
              '<button data-id="' +
              esc(d.id) +
              '">' +
              this.photo(d) +
              esc(d.name) +
              "<small>" +
              esc(d.area) +
              "</small></button>",
          )
          .join("") || "<p>" + this.t("Kein Gerät gefunden.") + "</p>";
    }
    display() {
      const data = this.data,
        d = data?.devices[this.idValue];
      if (!d) {
        this.out.textContent = this.t("Wähle ein Gerät über die Suche aus.");
        return;
      }
      const m = data.device_types[d.device_type_id] || d,
        s = data.settings || {};
      const logs = Object.values(data.logs)
        .filter((l) => l.device_id === d.id && !l.deleted_at)
        .sort((a, b) =>
          String(b.event_date || b.event_period || "").localeCompare(
            a.event_date || a.event_period || "",
          ),
        );
      const buy = logs.find((l) => l.kind === "purchase");
      const money = (x) =>
        x == null || x === ""
          ? ""
          : esc(s.currency || data.currency || "CHF") +
            " " +
            Number(x).toLocaleString(this.h.language || "de-CH", {
              maximumFractionDigits: 0,
            });
      const types = {
        purchase: this.t("Kauf"),
        installation: this.t("Installation"),
        maintenance: this.t("Wartung"),
        repair: this.t("Reparatur"),
        inspection: this.t("Prüfung"),
        replacement: this.t("Ersatz"),
        note: this.t("Notiz"),
        ...s.event_types,
      };
      const shop = buy?.note?.replace(/^bei +/i, "").trim();
      const fields = [
        [this.t("Hersteller"), m.manufacturer],
        [this.t("Typ"), m.model],
        [
          this.t("Kaufdatum"),
          date(buy?.event_date || buy?.event_period),
          "",
          shop,
        ],
        [this.t("Kaufpreis"), money(buy?.cost)],
        [this.t("Seriennummer"), d.serial],
      ];
      if (m.battery_type)
        fields.push([
          this.t("Batterie"),
          (m.battery_quantity || 1) + " × " + m.battery_type,
        ]);
      const state = this.h.states[d.battery_entity_id]?.state;
      if (d.battery_entity_id)
        fields.push([
          this.t("Batteriestand"),
          state && Number.isFinite(+state) ? state + " %" : "–",
        ]);
      const material = new Set(
        Object.values(s.consumables || {})
          .filter((a) => a.device_ids?.includes(d.id))
          .map((a) => a.name),
      );
      for (const r of Object.values(data.rules))
        if (r.device_id === d.id && !r.deleted_at)
          for (const l of [
            r.consumable,
            ...Object.values(r.consumables_by_step || {}),
          ])
            if (l?.kind === "material" && s.consumables?.[l.id])
              material.add(s.consumables[l.id].name);
      if (material.size)
        fields.push([
          this.t("Verbrauchsmaterial"),
          [...material].join(", "),
          "materials",
        ]);
      const status = d.deleted_at
        ? this.t("Papierkorb")
        : d.archived || d.archived_at
          ? this.t("Archiv")
          : d.in_storage
            ? this.t("Lager")
            : "";
      this.out.innerHTML = `<div class="row">${this.photo(d)}<div>${status ? '<div class="state">' + status + "</div>" : ""}
    <h1>${esc(d.name)}</h1><strong>${esc(m.name || [m.manufacturer, m.model].filter(Boolean).join(" "))}</strong>
    <div class="place">${[
      d.area && this.t("Bereich: ") + d.area,
      m.category && this.t("Kategorie: ") + m.category,
    ]
      .filter(Boolean)
      .map((line) => "<span>" + esc(line) + "</span>")
      .join("")}</div></div></div>
    <dl>${fields.map(([x, y, cls, shopName]) => "<div" + (cls ? ' class="' + cls + '"' : "") + "><dt>" + x + "</dt><dd>" + esc(y || "–") + (shopName ? '<small class="shop">' + esc(shopName) + "</small>" : "") + "</dd></div>").join("")}</dl>
    ${d.notes ? '<p><span class="label" style="display:block">' + this.t("Notizen") + "</span>" + esc(d.notes) + "</p>" : ""}
    <button id="toggle" aria-expanded="${!!this.expanded}" aria-controls="log">${icon}${this.t(this.expanded ? "Wartungslog ausblenden" : "Wartungslog anzeigen")}${svg("m6 9 6 6 6-6")}</button>
    <div id="log" ${this.expanded ? "" : "hidden"}>${
      this.expanded
        ? logs
            .map((l) => {
              const cost = money(l.cost),
                note = String(l.note ?? "").trim();
              const event = l.battery_stock_movement
                ? this.t("Batteriewechsel")
                : types[l.kind] || l.kind || this.t("Wartung");
              return (
                '<div class="entry"><time>' +
                date(l.event_date || l.event_period) +
                "</time><b>" +
                esc(event) +
                "</b>" +
                (cost ? '<span class="cost">' + cost + "</span>" : "") +
                (note ? "<small>" + esc(note) + "</small>" : "") +
                "</div>"
              );
            })
            .join("") || "<p>" + this.t("Keine Einträge.") + "</p>"
        : ""
    }</div>`;
    }
  }
  if (!customElements.get(tag)) {
    customElements.define(tag, DeviceFile);
    const label = translator(navigator.language);
    (window.customCards ??= []).push({
      type: tag,
      name: "Wartungs-Manager · " + label("Geräteakte"),
      description: label("Gerät suchen und Wartungslog anzeigen."),
    });
  }
}
