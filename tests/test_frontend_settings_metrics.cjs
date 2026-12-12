const assert=require('node:assert/strict');
const {fixture}=require('./test_frontend_cleanup.cjs');
const {p}=fixture(), d=p.data;
const counts=()=>Object.fromEntries(Object.entries(p.metricRows(d)).map(([k,rows])=>[k,rows.length]));
assert.deepEqual(counts(),{devices:1,due:1,soon:0,shopping:0,warnings:0,completed:0,purchases:0,costs:0});
p.taskQuery='unmatched'; p.taskPeriod='without'; p.categoryFilter='other';
d.devices.old={id:'old',archived:true};
d.devices.trash={id:'trash',deleted_at:'2026-11-01'};
d.rules.done={kind:'date',due_date:d.today,completed_due_date:d.today};
const v=d.views[0];
for(const device_id of ['linked','old','trash','missing'])d.views.push({...v,device_id});
for(const due of [null,'2026-11-21','2026-11-23','2026-12-06','2026-12-07'])d.views.push({...v,due});
d.views.push({...v,status:'ok'},{...v,status:'archived'},{...v,rule_id:'done'});
d.shopping={a:{done:true},b:{done:false}};
assert.deepEqual(counts(),{devices:1,due:2,soon:2,shopping:1,warnings:0,completed:0,purchases:0,costs:0});
for(const [lang,label] of [['de','Aktive Geräte'],['fr','Appareils actifs'],['en','Active devices']]){
  d.settings.language=lang;
  assert(p.settingsMetrics(d).includes(label));
}
p._hass={states:{'sensor.battery':{state:'19',attributes:{unit_of_measurement:'%'}}}};
for(const device of Object.values(d.devices))device.battery_entity_id='sensor.battery';
const log={device_id:'d',kind:'maintenance',event_date:d.today,cost:0.1};
Object.assign(d.logs,{
  a:{...log,rule_id:'r'},b:{...log,battery_stock_movement:{},cost:0.2},
  c:{...log,kind:'purchase',cost:25,event_date:'2022-02-01'},
  e:{...log,kind:'purchase',device_id:'linked'},f:{...log,deleted_at:d.today},
  g:{...log,device_id:'trash'},h:{...log,kind:'note'},i:{...log,cost:null}
});
const rows=p.metricRows(d);
assert.deepEqual(counts(),{devices:1,due:2,soon:2,shopping:1,warnings:1,completed:2,purchases:1,costs:2});
d.settings.language='de';
assert.equal(p.metricMoney(rows.costs),'0.30');
assert.equal(p.metricMoney(rows.purchases),'25.00');
p._hass.states['sensor.battery'].state='20';
assert.equal(counts().warnings,0);
assert.equal((p.settingsMetrics(d).match(/data-action="metric"/g)||[]).length,8);
p.openMetric='purchases';
assert.match(p.settingsMetrics(d),/CHF 25.00/);
