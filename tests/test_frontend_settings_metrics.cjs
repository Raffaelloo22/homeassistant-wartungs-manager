const assert=require('node:assert/strict');
const {fixture}=require('./test_frontend_cleanup.cjs');
const {p}=fixture(), d=p.data;
const counts=()=>Object.fromEntries(Object.entries(p.metricRows(d)).map(([k,rows])=>[k,rows.length]));
assert.deepEqual(counts(),{devices:1,due:1,shopping:0,warnings:0,completed:0,purchases:0,previousCosts:0,costs:0});
p.taskQuery='unmatched'; p.taskPeriod='without'; p.categoryFilter='other';
d.devices.old={id:'old',archived:true};
d.devices.trash={id:'trash',deleted_at:'2026-11-01'};
d.rules.done={kind:'date',due_date:d.today,completed_due_date:d.today};
const v=d.views[0];
for(const device_id of ['linked','old','trash','missing'])d.views.push({...v,device_id});
for(const due of [null,'2026-11-21','2026-11-23','2026-12-06','2026-12-07'])d.views.push({...v,due});
d.views.push({...v,status:'ok'},{...v,status:'archived'},{...v,rule_id:'done'});
d.shopping={a:{done:true},b:{done:false}};
assert.deepEqual(counts(),{devices:1,due:2,shopping:1,warnings:0,completed:0,purchases:0,previousCosts:0,costs:0});
for(const [lang,label] of [['de','Aktive Geräte'],['fr','Appareils actifs'],['en','Active devices']]){
  d.settings.language=lang;
  assert(p.settingsMetrics(d).includes(label));
}
p._hass={states:{'sensor.battery':{state:'19',attributes:{unit_of_measurement:'%'}}}};
for(const device of Object.values(d.devices))device.battery_entity_id='sensor.battery';
const log={device_id:'d',kind:'maintenance',event_date:d.today,cost:0.1};
Object.assign(d.logs,{
  past:{...log,event_date:'2025-12-31',cost:35.25},
  older:{...log,event_date:'2024-12-31',cost:500},
  reversed:{...log,event_date:'2025-10-01',cost:123,undone_at:d.today},
  a:{...log,rule_id:'r'},b:{...log,battery_stock_movement:{},cost:0.2},
  c:{...log,kind:'purchase',cost:25,event_date:'2022-02-01'},
  e:{...log,kind:'purchase',device_id:'linked'},f:{...log,deleted_at:d.today},
  g:{...log,device_id:'trash'},h:{...log,kind:'note'},i:{...log,cost:null}
});
const rows=p.metricRows(d);
assert.deepEqual(counts(),{devices:1,due:2,shopping:1,warnings:1,completed:2,purchases:1,previousCosts:1,costs:3});
d.settings.language='de';
assert.equal(p.metricMoney(rows.costs),'0.40');
assert.equal(p.metricMoney(rows.purchases),'25.00');
p._hass.states['sensor.battery'].state='20';
assert.equal(counts().warnings,0);
assert.equal((p.settingsMetrics(d).match(/data-action="metric"/g)||[]).length,8);
p.openMetric='purchases';
assert.match(p.settingsMetrics(d),/CHF 25</);

assert.equal(p.metricMoney(rows.previousCosts),'35.25');
p.openMetric='previousCosts';
const html=p.settingsMetrics(d);
assert.doesNotMatch(html,/Nächste 14 Tage/);
assert.match(html,/Weitere Kosten 2025.*35.*Weitere Kosten 2026.*0/s);
assert.match(html,/31\.12\.25.*CHF 35</s);
d.today='2027-01-01';
assert.equal(p.metricMoney(p.metricRows(d).previousCosts),'0.40');
assert.equal(p.metricRows(d).costs.length,0);
p.chartYears={tasks:'2026',costs:'2025'};
const charts=p.monthlyCharts(d);
assert.match(charts,/data-chart-year="tasks"[^>]*>.*value="2026" selected/);
assert.match(charts,/Weitere Kosten · CHF 35</);
assert.doesNotMatch(charts,/123\.00/);
assert.equal((charts.match(/class="cost-bars"/g)||[]).length,12);
p.chartYears.costs='2022';
assert.match(p.monthlyCharts(d),/Anschaffungskosten · CHF 25</);
assert.match(p.settingsView(d),/^<section class="settings-card"><h2>Erste Schritte/);
assert.doesNotMatch(p.settingsView(d),/year-chart|settings-metrics/);

assert.doesNotMatch(html,/Wartungskosten|Anschaffungswert|CHF 35\.25/);
d.logs.repair={...log,kind:'repair',cost:14.10};
assert.equal(p.metricMoney(p.metricRows(d).previousCosts,0),'15');
assert.equal(p.metricMoney(p.metricRows(d).previousCosts),'14.50');
p.chartYears.costs='2026';
assert.match(p.monthlyCharts(d),/Anschaffungskosten · CHF 0<.*Weitere Kosten · CHF 15</s);
p.metricOrder=['gone','costs','costs','warnings'];
const ordered=p.orderedMetrics([['warnings'],['due'],['costs']]);
assert.equal(ordered.map(row=>row[0]).join(','),'costs,warnings,due');

p.chartYears={tasks:'all',costs:'all'};
const trend=p.monthlyCharts(d);
assert.equal((trend.match(/<polyline/g)||[]).length,3);
assert.equal((trend.match(/value="all" selected/g)||[]).length,2);
assert.match(trend,/<strong>2022<\/strong><b[^>]*>25<\/b>/);
assert.match(trend,/<strong>2026<\/strong><b[^>]*>0<\/b><b[^>]*>15<\/b>/);
assert.doesNotMatch(trend,/NaN|Infinity|Erledigte Aufgaben pro Monat/);

const costSection=()=>p.monthlyCharts(d).split('data-id="cost-chart">')[1].split('</section>')[0];
const visibleTrend=costSection();
p.chartYears.costs='2026';
const visibleMonth=costSection();
d.devices.hidden={id:'hidden',hide_from_inventory:true};
d.logs.hiddenPurchase={...log,device_id:'hidden',kind:'purchase',cost:800};
d.logs.hiddenRepair={...log,device_id:'hidden',kind:'repair',cost:400,rule_id:'r'};
d.logs.hiddenCurrent={...log,device_id:'hidden',event_date:d.today,cost:200,rule_id:'r'};
assert.equal(costSection(),visibleMonth);
assert.match(visibleMonth,/Im Inventar ausblenden/);
p.chartYears.costs='all';
assert.equal(costSection(),visibleTrend);
assert.match(visibleTrend,/Im Inventar ausblenden/);
assert.equal(p.metricRows(d).costs.length,0);
assert.equal(p.metricMoney(p.metricRows(d).previousCosts),'14.50');
assert.ok(p.metricRows(d).completed.includes(d.logs.hiddenCurrent));
d.devices.hidden.hide_from_inventory=false;
assert.notEqual(costSection(),visibleTrend);
