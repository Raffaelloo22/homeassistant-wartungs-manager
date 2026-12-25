const assert=require('node:assert/strict');
const {fixture}=require('./test_frontend_cleanup.cjs');
const {p,body}=fixture();
p.data.today='2026-03-28';
assert.equal(p.relativeDue('2026-03-27'),'1 Tag überfällig');
assert.equal(p.relativeDue('2026-03-28'),'Heute');
assert.equal(p.relativeDue('2026-03-30'),new Intl.RelativeTimeFormat('de-CH',{numeric:'auto'}).format(2,'day').replace(/^./,c=>c.toUpperCase())+' · 30.03.26');
assert.equal(p.relativeDue('2026-04-12'),'12.04.26');
assert.equal(p.relativeDue('2026-04'),'');
assert(!p.devicePhoto({photo_thumbnail:'https://example.org/test'}));
assert(p.devicePhoto({photo_thumbnail:'data:image/jpeg;base64,/9j/2Q=='}).includes('<img'));
assert.match(p.stockSymbol({kind:'battery',id:'CR2032'}),/<circle/);
for(const [kind,id] of [['battery','CR2032'],['material','Salz']]){
  const card=p.inventoryCard({kind,id,name:id,quantity:1,threshold:1,unit:'Stück',devices:[]});
  assert.doesNotMatch(card,/stock-bar/);
  assert.match(card,/class="stock-badge"[^>]*>Knapp</);
}
const chart=p.yearlyChart([{event_date:'2026-01-02'},{event_period:'2026-01'},{event_period:'2026'}],'2026');
assert.equal(chart.match(/<li>/g).length,12);
assert.match(chart,/<b>2<\/b>/);
assert.match(chart,/Monat unbekannt · 1/);
p.tab='log';
p.data.logs.buy={device_id:'d',kind:'purchase',cost:42,event_date:'2026-02-12'};
p.body();assert(!body.innerHTML.includes('CHF 42.00'));
p.act('logpurchases').then(()=>{
  assert.match(body.innerHTML,/Februar 2026/);
  assert.match(body.innerHTML,/CHF 42.00/);
  assert.match(body.innerHTML,/event-symbol/);
}).catch(e=>{console.error(e);process.exitCode=1});

// HA icons are shared by device and task cards without changing stored records.
{
  const {p,body}=fixture(),device=p.data.devices.d;
  const fallback=p.deviceSymbol(device);
  const hass=p._hass={devices:{'ha-d':{icon:'mdi:desk-lamp'}},entities:{
    'light.main':{device_id:'ha-d',icon:'mdi:floor-lamp'},
    'sensor.charge':{device_id:'ha-d',icon:'mdi:battery'},
    'sensor.info':{device_id:'ha-d',entity_category:'diagnostic',icon:'mdi:information'},
    'switch.other':{device_id:'other',icon:'mdi:power'}
  },states:{'sensor.charge':{attributes:{device_class:'battery'}}}};
  assert.match(p.deviceSymbol(device),/mdi:desk-lamp/);
  delete hass.devices['ha-d'].icon;
  p.body();assert.match(body.innerHTML,/mdi:floor-lamp/);
  p.data.shopping={};p.taskPeriod='all';p.tab='tasks';p.body();assert.match(body.innerHTML,/mdi:floor-lamp/);
  delete hass.entities['light.main'].icon;
  hass.states['light.main']={attributes:{icon:'mdi:ceiling-light'}};
  assert.match(p.deviceSymbol(device),/mdi:ceiling-light/);
  hass.entities={...hass.entities,'switch.second':{device_id:'ha-d',icon:'mdi:fan'}};
  assert.equal(p.deviceSymbol(device),fallback);
  hass.entities={};
  hass.devices['ha-d'].icon='mdi:x" onload="alert(1)';
  assert.equal(p.deviceSymbol(device),fallback);
  assert.equal(p.deviceSymbol({...device,ha_device_id:null}),fallback);
}

{
  const {p}=fixture();
  p.data.photos={one:{name:'A & B',src:'data:image/webp;base64,UklGRabc'}};
  const d=p.data.devices.d;
  Object.assign(d,{manufacturer:'A',model:'X',photo_id:'one'});
  assert.match(p.devicePhoto(d),/webp/);
  assert.ok(p.deviceList(false).includes(p.devicePhoto(d)));
  assert.ok(!p.deviceList(false).includes(p.deviceSymbol(d)));
  d.photo_id='missing';
  assert.ok(p.deviceList(false).includes(p.deviceSymbol(d)));
  d.photo_thumbnail='data:image/jpeg;base64,/9j/2Q==';
  assert.match(p.deviceList(false),/<img class="record-photo"[^>]*image\/jpeg/);
  delete d.photo_thumbnail;
  d.photo_id='one';
  assert.match(p.photoField(d),/A &amp; B/);
  assert.equal(p.matchingPhoto(' a ','X'),'one');
  p.data.devices.other={...d,photo_id:'two'};
  assert.equal(p.matchingPhoto('A','X'),'');
  assert.equal(p.validPhoto('data:image/svg+xml;base64,UklGRabc'),false);
}
