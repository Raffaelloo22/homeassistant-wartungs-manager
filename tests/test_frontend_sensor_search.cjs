const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict'),path=require('node:path');
let Panel;vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../custom_components/ha_wartung/frontend/panel.js'),'utf8'),{HTMLElement:class{},customElements:{get:()=>null,define:(_,value)=>Panel=value}});
const plain=value=>JSON.parse(JSON.stringify(value));
function fixture(selectedId='',haDeviceId='ha-room'){
 const p=Object.create(Panel.prototype);p.data={today:'2026-11-22',devices:{room:{id:'room',ha_device_id:haDeviceId}},rules:{}};
 p.reg={sensors:[
  {id:'humidity',name:'Zoé Luftfeuchte',entity_id:'sensor.zoe_humidity',platform:'zigbee',device_id:'ha-room'},
  {id:'temperature',name:'Zoé Temperatur',entity_id:'sensor.zoe_temperature',platform:'zigbee',device_id:'ha-room'},
  {id:'other',name:'Zoé Luftfeuchte anderer Raum',entity_id:'sensor.other_humidity',device_id:'ha-other'},
  {id:'disabled',name:'Zoé Luftfeuchte deaktiviert',entity_id:'sensor.disabled_humidity',device_id:'ha-room',disabled:true},
  {id:'unsafe"',name:'<img src=x onerror=alert(1)>',entity_id:'sensor.unsafe',platform:'<bad>',device_id:'ha-room'}
 ]};
 const selected={value:'',dataset:{selectedId},innerHTML:'',classList:{toggle(name,value){this[name]=value;}},onchange:null};
 const caption={hidden:false},captionValue={textContent:''},remove={hidden:false,onclick:null},status={textContent:''},output={hidden:true},valueText={textContent:''};
 const nodes={'[data-rule-sensor-select]':selected,'[data-rule-sensor-selected]':caption,'[data-rule-sensor-selected-value]':captionValue,'[data-rule-sensor-remove]':remove,'[data-rule-sensor-status]':status,'[data-rule-sensor-value]':output,'[data-rule-sensor-value-text]':valueText};
 const editor={dataset:{deviceId:'room'},querySelector:selector=>nodes[selector]};
 const dialog={querySelector:selector=>selector==='[data-rule-sensor-editor]'?editor:selector==='[name=sensor_registry_id]'?selected:nodes[selector]||null};
 p.shadowRoot={querySelector:selector=>selector==='dialog'?dialog:null};p._hass={states:{}};
 const bind=()=>p.bindRuleSensorSearch(dialog),choose=id=>{selected.value=id;selected.onchange();},clear=()=>remove.onclick();
 return {p,selected,caption,captionValue,remove,status,output,valueText,dialog,bind,choose,clear};
}
{
 const f=fixture('humidity'),before=plain(f.p.data);f.bind();
 assert.equal(f.selected.value,'humidity','opening an existing assignment preserves its registry ID');assert(f.captionValue.textContent.includes('Zoé Luftfeuchte'));assert.equal(f.caption.hidden,false);assert.equal(f.remove.hidden,false);
 assert(f.selected.innerHTML.includes('value="humidity"')&&f.selected.innerHTML.includes('value="temperature"'),'the dropdown contains this device’s active sensors');
 assert(!f.selected.innerHTML.includes('value="other"')&&!f.selected.innerHTML.includes('value="disabled"'),'other-device and disabled sensors are excluded');
 f.choose('temperature');assert.equal(f.selected.value,'temperature');assert(f.captionValue.textContent.includes('Zoé Temperatur'));
 f.p._hass.states['sensor.zoe_temperature']={state:'21.5',attributes:{unit_of_measurement:'°C'}};f.p.updateRuleSensorValue(f.dialog);assert.equal(f.valueText.textContent,'21.5 °C');assert.equal(f.output.hidden,false);
 f.clear();assert.equal(f.selected.value,'');assert.equal(f.remove.hidden,true);assert.equal(f.caption.hidden,true);assert.equal(f.output.hidden,true);assert.equal(f.valueText.textContent,'');assert.deepEqual(plain(f.p.data),before,'selection changes stay in the form until save');
}
{
 const f=fixture();f.bind();assert.equal(f.selected.value,'');assert.equal(f.status.textContent,'');
 const none=fixture('',null);none.bind();assert.equal(none.selected.innerHTML,'<option value="">Sensor auswählen</option>');assert.equal(none.status.textContent,'Das Gerät ist keinem Home-Assistant-Gerät zugeordnet.');
}
{
 const f=fixture('stale');f.bind();assert.equal(f.selected.value,'');assert.equal(f.status.textContent,'Der bisherige Sensor ist diesem Gerät nicht zugeordnet.','an unrelated HA sensor is flagged rather than silently assigned');
 const f2=fixture('humidity');f2.p.reg.sensors=f2.p.reg.sensors.map(sensor=>sensor.id==='humidity'?{...sensor,disabled:true}:sensor);f2.bind();assert.equal(f2.selected.value,'');assert.equal(f2.status.textContent,'Der bisherige Sensor ist diesem Gerät nicht zugeordnet.','a disabled former assignment is identified');
}
{
 const f=fixture('unsafe"'),html=f.p.ruleSensorFields({sensor_registry_id:'unsafe"'},'room');assert(html.includes('<select name="sensor_registry_id" data-rule-sensor-select'));
 assert(html.includes('data-selected-id="unsafe&quot;"'),'the current selection is safely escaped');assert(!html.includes('data-rule-sensor-search'),'sensor assignment uses the requested device-scoped dropdown');
 assert(html.includes('data-rule-sensor-value-text')&&html.includes('class="sensor-highlight"'),'the assigned sensor and its current value can be highlighted');
 f.bind();assert(f.selected.innerHTML.includes('value="unsafe&quot;"'));assert(!f.selected.innerHTML.includes('<img'));
}
{
 const f=fixture('humidity'),rule={id:'existing',device_id:'room',kind:'measurement',name:'Messwert prüfen',sensor_registry_id:'humidity',threshold:18.5,max_age_hours:24,timestamp_attribute:'legacy_timestamp',freshness_verified:true};f.p.data.rules.existing=rule;
 const html=f.p.ruleFields(rule,'room');assert(html.includes('data-rule-sensor-select'));assert(html.includes('name="threshold"'));assert(html.includes('value="18.5"'));
 for(const field of ['max_age_hours','timestamp_attribute','freshness_verified'])assert(!html.includes('name="'+field+'"'),field+' has no technical form control');
 const saved=f.p.readRule(new Map([['kind','measurement'],['name','Messwert prüfen'],['sensor_registry_id','humidity'],['threshold','18.5'],['max_age_hours','0'],['timestamp_attribute','last_seen'],['freshness_verified','on']]));
 assert.deepEqual(plain(saved),{consumables_by_step:{},consumable:null,name:'Messwert prüfen',kind:'measurement',review_note:'',sensor_registry_id:'humidity',threshold:18.5,target_value:null},'the dropdown submits the registry ID and finite threshold only');
 assert(Number.isFinite(saved.threshold));
}
{
 const f=fixture('humidity');f.p.reg.sensors=f.p.reg.sensors.filter(sensor=>sensor.id==='humidity');f.p._hass={states:{'sensor.zoe_humidity':{state:'80',attributes:{unit_of_measurement:'%'}}}};f.bind();
 assert.equal(f.valueText.textContent,'80 %','an existing assignment shows its value immediately');
 f.p._hass.states['sensor.zoe_humidity']={state:'unknown',attributes:{unit_of_measurement:'%'}};f.p.updateRuleSensorValue(f.dialog);assert.equal(f.valueText.textContent,'unbekannt');
 f.p._hass.states['sensor.zoe_humidity']={state:'<img src=x onerror=alert(1)>',attributes:{unit_of_measurement:'<unit>'}};f.p.updateRuleSensorValue(f.dialog);assert.equal(f.valueText.textContent,'<img src=x onerror=alert(1)> <unit>','sensor state is written as text');
}
console.log('PASS: Gerätebezogenes Sensor-Dropdown, aktive Sensoren, Auswahl/Entfernen, vorhandene Zuordnung, Messwertvorschau und sichere Formularwerte.');
