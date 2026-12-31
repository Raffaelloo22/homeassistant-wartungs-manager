// Interactive local dashboard card. Only the server determines whether a task is due.
const labels = {
  de: ['Fällige Wartungen', 'Überfällig', 'Heute', 'Messwert', 'Keine Wartungen fällig', 'Wartungs-Manager öffnen', 'Aufgaben nicht verfügbar', 'Wird geladen …', 'Adminrechte erforderlich'],
  en: ['Maintenance due', 'Overdue', 'Today', 'Reading', 'No maintenance due', 'Open Maintenance Manager', 'Tasks unavailable', 'Loading …', 'Administrator access required'],
  fr: ['Entretiens à faire', 'En retard', 'Aujourd’hui', 'Mesure', 'Aucun entretien dû', 'Ouvrir le gestionnaire de maintenance', 'Tâches indisponibles', 'Chargement…', 'Accès administrateur requis'],
};

const controls = {
  de: ['Filter','Gerät','Bereich','Kategorie','Alle','Zurücksetzen','Erledigt','Speichern fehlgeschlagen. Bitte die Aufgabe erneut prüfen.','Keine passenden Wartungen'],
  en: ['Filters','Device','Area','Category','All','Reset','Complete','Could not save. Please check the task again.','No matching tasks'],
  fr: ['Filtres','Appareil','Zone','Catégorie','Tous','Réinitialiser','Terminé','Échec de l’enregistrement. Vérifiez la tâche.','Aucune tâche correspondante'],
};
const singleLabels = {
  de:['Wartung','Nachkaufen','Nicht fällig','Kein offener Nachkauf','Nachkäufe nicht verfügbar'],
  en:['Maintenance','Shopping','Not due','No outstanding purchase','Shopping list unavailable'],
  fr:['Entretien','Achats','Non exigible','Aucun achat en attente','Liste des achats indisponible'],
};
const dimensions = ['device_id','area','category'];

const editorLabels = {
  de: ['Titel (optional)', 'Gerät', 'Aufgabe', 'Alle Geräte', 'Alle fälligen Aufgaben', 'Gerät auswählen, dann eine Aufgabe wählen. Auch geplante Aufgaben sind verfügbar.', 'Auswahl nicht mehr verfügbar', 'Erneut laden', 'Den einzelnen Nachkauf kannst du im YAML-Editor ändern.', 'Archiv oder Lager'],
  en: ['Title (optional)', 'Device', 'Task', 'All devices', 'All due tasks', 'Choose a device, then a task. Scheduled tasks are also available.', 'Selection no longer available', 'Retry', 'Edit the individual shopping item in YAML.', 'Archive or storage'],
  fr: ['Titre (facultatif)', 'Appareil', 'Tâche', 'Tous les appareils', 'Toutes les tâches à échéance', 'Choisissez un appareil, puis une tâche. Les tâches planifiées sont aussi disponibles.', 'Sélection indisponible', 'Réessayer', 'Modifiez l’achat individuel dans l’éditeur YAML.', 'Archives ou stock'],
};

class WartungTasksEditor extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({mode:'open'});
  }

  setConfig(config) {
    this.config = {...config};
    this.update();
  }

  set hass(value) {
    const prev = this._hass;
    this._hass = value;
    if (prev?.connection !== value.connection || prev?.user?.id !== value.user?.id ||
        prev?.user?.is_admin !== value.user?.is_admin) {
      this.rows = undefined;
      this.loading = null;
    } else if (prev?.language === value.language) return;
    this.update();
  }

  connectedCallback() { this.update(); }
  disconnectedCallback() { this.loading = null; this.rows = undefined; }

  update() {
    if (!this.isConnected || !this.config || !this._hass?.user) return;
    this.render();
    if (this.config.shopping_id || !this._hass.user.is_admin || this.loading || this.rows !== undefined) return;
    const request = this.loading = {};
    this._hass.callWS({type:'ha_wartung/request', action:'get', payload:{fields:['views']}})
      .then(result => {
        if (this.loading === request) this.rows = result.views.filter(v => v.rule_id && v.device_id);
      }).catch(() => {
        if (this.loading === request) this.rows = null;
      }).finally(() => {
        if (this.loading !== request) return;
        this.loading = null;
        this.render();
      });
  }

  change(fields) {
    const config = {...this.config, ...fields};
    for (const key of Object.keys(fields)) if (!config[key]) delete config[key];
    this.config = config;
    this.render();
    this.dispatchEvent(new CustomEvent('config-changed', {
      bubbles:true, composed:true, detail:{config:{...config}},
    }));
  }

  render() {
    const lang = this._hass.language?.split('-')[0];
    const t = editorLabels[lang] || editorLabels.en;
    const l = labels[lang] || labels.en;
    const root = this.shadowRoot;
    const config = this.config;
    const rows = this.rows || [];
    const selected = rows.find(v => v.rule_id === config.task_id);
    const active = rows.filter(v => v.status !== 'archived' || v.device_id === selected?.device_id || v.device_id === config.device_id);
    const device = selected?.device_id || config.device_id || '';
    root.innerHTML = `<style>
      :host{display:grid;gap:16px;padding:10px 0;color:var(--primary-text-color)}
      label{display:grid;gap:6px;min-width:0;font-size:14px}
      input,select,button{box-sizing:border-box;width:100%;min-width:0;padding:12px;font:inherit;color:inherit;
        background:var(--secondary-background-color);border:1px solid var(--divider-color);border-radius:8px}
      button{cursor:pointer}p{margin:0;font-size:14px;line-height:1.45;color:var(--secondary-text-color)}
    </style><label>${t[0]}<input name="title"></label><p role="status"></p>`;
    const title = root.querySelector('input');
    title.value = config.title || '';
    title.onchange = () => this.change({title:title.value.trim()});
    const status = root.querySelector('p');
    if (config.shopping_id) { status.textContent = t[8]; return; }
    if (!this._hass.user.is_admin) { status.textContent = l[8]; return; }
    if (!this.rows) {
      status.textContent = this.rows === null ? l[6] : l[7];
      if (this.rows === null) {
        const retry = document.createElement('button');
        retry.textContent = t[7];
        retry.onclick = () => { this.rows = undefined; this.update(); };
        root.append(retry);
      }
      return;
    }
    const field = (name,caption,empty,options,value) => {
      const label = document.createElement('label');
      const select = document.createElement('select');
      select.name = name;
      select.add(new Option(empty,''));
      const sorted = [...options].sort((a,b) => a[1].localeCompare(b[1],lang,{numeric:true}));
      for (const [id,text] of sorted) select.add(new Option(text,id));
      if (value && !options.has(value)) select.add(new Option(t[6],value));
      select.value = value;
      label.append(caption,select);
      root.insertBefore(label,status);
      return select;
    };
    const devices = new Map(active.map(v => [v.device_id, [v.device_name,v.area].filter(Boolean).join(' · ')]));
    const tasks = new Map(active.filter(v => v.device_id === device).map(v => [
      v.rule_id, [v.name, v.status === 'archived' ? t[9] : v.due?.split('-').reverse().join('.')].filter(Boolean).join(' · '),
    ]));
    const deviceInput = field('device_id',t[1],t[3],devices,device);
    const taskInput = field('task_id',t[2],t[4],tasks,config.task_id);
    taskInput.disabled = !device && !config.task_id;
    status.textContent = (config.task_id && !selected) || (device && !devices.has(device)) ? t[6] : t[5];
    deviceInput.onchange = () => this.change({device_id:deviceInput.value, task_id:null});
    taskInput.onchange = () => this.change({device_id:taskInput.value ? null : device, task_id:taskInput.value});
  }
}

if (!customElements.get('ha-wartung-tasks-editor')) customElements.define('ha-wartung-tasks-editor', WartungTasksEditor);
window.customCards = window.customCards || [];
if (!window.customCards.some(card => card.type === 'ha-wartung-tasks')) {
  window.customCards.push({type:'ha-wartung-tasks',name:'Wartungs-Manager',preview:true});
}

class WartungTasksCard extends HTMLElement {
  static getConfigElement() { return document.createElement('ha-wartung-tasks-editor'); }
  static getStubConfig() { return {type:'custom:ha-wartung-tasks'}; }

  constructor() {
    super();
    this.attachShadow({mode: 'open'});
  }

  setConfig(config) {
    if (config.task_ids !== undefined && (!Array.isArray(config.task_ids) ||
        !config.task_ids.every(id => typeof id === 'string'))) throw Error('task_ids: [ID, …]');
    for (const key of ['task_id','shopping_id']) {
      if (config[key] !== undefined && (typeof config[key] !== 'string' || !config[key].trim()))
        throw Error(key + ': ID');
    }
    if (config.shopping_id && (!config.entity?.startsWith('todo.') || config.task_id)) throw Error('entity: todo.…');
    const reload = ['task_id','shopping_id','entity'].some(k => this.config?.[k] !== config[k]);
    this.config = config;
    this.filters = {};
    this.titleText = config.title;
    if (reload && this.session) { this.start(); return; }
    this.render();
  }

  set hass(hass) {
    const prev = this._hass;
    this._hass = hass;
    if (prev?.connection !== hass.connection || prev?.user !== hass.user) this.start();
    else if (prev?.language !== hass.language) this.render();
  }

  connectedCallback() { this.start(); }
  disconnectedCallback() {
    this.editor?.remove();
    this.editor = null;
    this.session = null;
    clearInterval(this.timer);
    this.unsubscribe?.();
    this.unsubscribe = null;
  }

  start() {
    this.disconnectedCallback();
    if (!this.isConnected || !this._hass?.user) return;
    this.filters = {};
    this.tasks = undefined;
    this.render();
    if (!this._hass.user.is_admin) return;
    const session = this.session = {};
    const refresh = async () => {
      if (session !== this.session) return;
      if (session.busy) { session.again = true; return; }
      session.busy = true;
      try {
        const {shopping_id, task_id, entity} = this.config;
        const request = {type:'call_service', return_response:true};
        let rows;
        if (shopping_id) {
          const result = await this._hass.callWS({...request, domain:'todo', service:'get_items',
            target:{entity_id:entity}, service_data:{status:['needs_action']}});
          rows = result.response[entity].items.filter(item => item.uid === shopping_id);
        } else {
          const result = await this._hass.callWS({...request, domain:'ha_wartung',
            service:task_id ? 'get_task' : 'list_due_tasks', service_data:task_id ? {task_id} : {}});
          rows = task_id ? [result.response.task] : result.response.tasks;
        }
        if (this.session === session) this.tasks = rows;
      } catch {
        if (this.session === session) this.tasks = null;
      } finally {
        session.busy = false;
        if (session === this.session) {
          this.render();
          if (session.again) { session.again = false; refresh(); }
        }
      }
    };
    session.refresh = refresh;
    this.timer = setInterval(refresh, 60000);
    this._hass.connection.subscribeEvents(refresh, 'ha_wartung_changed').then(unsubscribe => {
      if (session === this.session) this.unsubscribe = unsubscribe;
      else unsubscribe();
    }).catch(() => {}); // Polling also covers date changes and sensor updates.
    refresh();
  }

  getCardSize() { return Math.min(9, 2 + (this.tasks?.length || 1)); }


  async confirmTask(task, c) {
    const session = this.session;
    if (!session || session.opening || this.editor) return;
    session.opening = true;
    try {
      if (!customElements.get('ha-wartung-completion')) await import('/ha_wartung/panel.js?v=1.5.0-3');
      if (session !== this.session) return;
      const data = await this._hass.callWS({type:'ha_wartung/request', action:'completion_context',
        payload:{rule_id:task.task_id, occurrence_id:task.occurrence_id}});
      if (session !== this.session) return;
      const editor = this.editor = document.createElement('ha-wartung-completion');
      editor.addEventListener('finished', () => {
        if (editor !== this.editor) return;
        editor.remove();
        this.editor = null;
        this.render();
        session.refresh();
      }, {once:true});
      this.shadowRoot.append(editor);
      await editor.openTask(this._hass, task, data);
    } catch (error) {
      if (session !== this.session) return;
      this.editor?.remove();
      this.editor = null;
      this.shadowRoot.querySelector('[role=alert]').textContent = error?.message || c[7];
    } finally {
      session.opening = false;
    }
  }

  filteredTasks(root, c) {
    const rows = this.tasks.filter(row => (!this.config.task_ids || this.config.task_ids.includes(row.task_id))
      && dimensions.every(k => !this.config[k] || row[k] === this.config[k]));
    const box = root.querySelector('details');
    box.hidden = false;
    box.open = !!this.expanded;
    box.ontoggle = () => { if (box.isConnected) this.expanded = box.open; };
    const fields = box.querySelector('section');
    dimensions.forEach((key, index) => {
      const label = document.createElement('label');
      const select = document.createElement('select');
      select.name = key;
      const options = new Map(rows.filter(r => r[key]).map(r => [r[key],index ? r[key] : r.device_name]));
      const value = this.filters[key];
      if (value && !options.has(value)) options.set(value,this.filters[key+'Label']);
      select.add(new Option(c[4], ''));
      for (const [id,name] of [...options].sort((a,b) => a[1].localeCompare(b[1]))) select.add(new Option(name,id));
      select.value = value || '';
      select.onchange = () => {
        this.filters[key] = select.value;
        this.filters[key+'Label'] = select.selectedOptions[0].text;
        this.expanded = true;
        this.render();
      };
      label.append(c[index+1],select);
      fields.append(label);
    });
    const reset = document.createElement('button');
    reset.textContent = c[5];
    reset.onclick = () => { this.filters = {}; this.render(); };
    fields.append(reset);
    return rows.filter(row => dimensions.every(k => !this.filters[k] || row[k] === this.filters[k]));
  }

  render() {
    const hass = this._hass;
    if (!hass?.user) return;
    const lang = hass.language?.split('-')[0];
    const t = labels[lang] || labels.en;
    const root = this.shadowRoot;
    if (this.editor) return;
    const c = controls[lang] || controls.en;
    const single = singleLabels[lang] || singleLabels.en;
    const shopping = !!this.config?.shopping_id;
    const individual = !!this.config?.task_id;
    const expandedHints = new Set([...root.querySelectorAll('.hint[open]')].map(el => el.dataset.task));
    const scroll = root.querySelector('ul')?.scrollTop || 0;
    root.innerHTML = `<style>
      ha-card{display:block;overflow:hidden}
      header,li,a{display:flex;align-items:center;gap:12px;padding:14px 18px}
      header{font-size:18px;font-weight:600}
      ha-icon,a{color:var(--primary-color)}
      strong{margin-left:auto;border-radius:16px;background:var(--secondary-background-color);padding:3px 10px;font-size:14px}
      ul{margin:0;padding:0;max-height:380px;overflow:auto}
      li,a{border-top:1px solid var(--divider-color);font-size:14px}
      li{padding-block:10px}
      li>div{min-width:0;flex:1;overflow-wrap:anywhere}
      small{display:block;font-size:13px;margin-top:3px;color:var(--secondary-text-color)}
      time{font-size:12px;text-align:right;font-variant-numeric:tabular-nums;color:var(--primary-color)}
      time.late{color:var(--error-color)}
      a{text-decoration:none;font-weight:500;justify-content:space-between}
      a:hover{text-decoration:underline}
      button,select{font:inherit;color:inherit;background:var(--secondary-background-color);border:0;border-radius:9px;padding:9px;box-sizing:border-box}
      button,summary{cursor:pointer}
      button:hover{outline:1px solid var(--primary-color)}
      button:disabled{opacity:.55}
      button.task-primary{font-size:13px;font-weight:600;min-height:36px;white-space:nowrap;padding:6px 10px;
        background:color-mix(in srgb,#009995 13%,var(--card-background-color,#fff));
        color:color-mix(in srgb,#009995 51%,var(--primary-text-color,#203646))}
      ha-card{container-type:inline-size}
      @container(max-width:360px){li{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:5px 10px;padding-inline:12px}li>div{grid-row:span 2}time{text-align:center}}
      details{padding:0 18px 12px;font-size:14px}
      summary{color:var(--primary-color)}
      section{display:grid;gap:12px}
      section{margin-top:10px;grid-template-columns:repeat(auto-fit,minmax(min(135px,100%),1fr));align-items:end}
      label{display:grid;gap:5px;min-width:0}
      select{width:100%;min-width:0}
      .hint{margin:4px 0 0;padding:0;white-space:pre-wrap;font-size:13px}
      .hint summary{display:flex;gap:5px;align-items:baseline;color:var(--secondary-text-color)}
      .hint summary::before{content:'▸';color:var(--primary-color)}
      .hint[open] summary::before{content:'▾'}
      .hint:not([open]) span{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
      [role=alert]{color:var(--error-color)}
    </style><ha-card><header><ha-icon icon="mdi:clipboard-check-outline"></ha-icon><span></span><strong></strong></header>
      <details hidden><summary>${c[0]}</summary><section></section></details>
      <div role="alert"></div><ul></ul><a href="/wartung"><span></span><ha-icon icon="mdi:arrow-right"></ha-icon></a></ha-card>`;
    root.querySelector('header span').textContent = this.titleText || (shopping ? single[1] : individual ? single[0] : t[0]);
    if (shopping) root.querySelector('header ha-icon').setAttribute('icon','mdi:cart-outline');
    root.querySelector('a span').textContent = t[5];
    const list = root.querySelector('ul');
    const tasks = hass.user.is_admin ? (this.tasks && !shopping && !individual ? this.filteredTasks(root,c) : this.tasks) : undefined;
    root.querySelector('strong').textContent = tasks?.length ?? '–';
    if (!tasks?.length) {
      const li = document.createElement('li');
      li.textContent = !hass.user.is_admin ? t[8] : tasks === undefined ? t[7] : tasks === null ? (shopping ? single[4] : t[6]) : shopping ? single[3] : this.tasks.length ? c[8] : t[4];
      list.append(li);
      return;
    }
    const sorted = [...tasks].sort((a,b) => (a.due || '9999').localeCompare(b.due || '9999'));
    for (const task of sorted) {
      const li = document.createElement('li');
      const description = document.createElement('div');
      if (shopping) {
        description.textContent = task.summary;
        li.append(description);
        list.append(li);
        continue;
      }
      description.textContent = task.name;
      const device = document.createElement('small');
      device.textContent = task.device_name;
      description.append(device);
      const note = task.review_note?.trim();
      if (note) {
        const hint = document.createElement('details');
        hint.className = 'hint';
        const summary = document.createElement('summary');
        const content = document.createElement('span');
        content.textContent = note;
        summary.append(content);
        hint.append(summary);
        hint.open = expandedHints.has(task.task_id);
        hint.dataset.task = task.task_id;
        description.append(hint);
      }
      const date = document.createElement('time');
      const late = task.status === 'overdue';
      date.className = late ? 'late' : '';
      const month = task.due?.length === 7;
      const formatted = task.due && new Intl.DateTimeFormat(hass.language, {
        timeZone:'UTC', year:'numeric', month:'2-digit', day:month ? undefined : '2-digit',
      }).format(new Date(task.due));
      date.textContent = !task.due ? t[3] : late ? t[1] : month ? formatted : t[2];
      if (late) date.append(document.createElement('br'), formatted);
      if (task.is_due === false) {
        date.className = '';
        date.textContent = formatted || single[2];
        li.append(description, date);
        list.append(li);
        continue;
      }
      const check = document.createElement('button');
      check.className = 'task-primary';
      check.textContent = c[6];
      check.setAttribute('aria-label', c[6] + ': ' + task.name + ' · ' + task.device_name);
      check.onclick = () => this.confirmTask(task,c);
      li.append(description, date, check);
      list.append(li);
    }
    list.scrollTop = scroll;
  }
}
if (!customElements.get('ha-wartung-tasks')) customElements.define('ha-wartung-tasks', WartungTasksCard);
