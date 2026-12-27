const assert=require('node:assert/strict');
const {fixture}=require('./test_frontend_cleanup.cjs');
const {p}=fixture();
const render=info_url=>p.deviceNotes({info_url});
const full='https://example.org/abcdefghijk?one=1&two=2&three=3';
assert.match(render(full),/Link: <a .*?>example\.org\/abcdefgh\.\.\.<\/a>/);
assert(render(full).includes('href="https://example.org/abcdefghijk?one=1&amp;two=2&amp;three=3"'));
assert.match(render('http://example.org'),/>example\.org<\/a>/);
assert.match(render('HTTPS://example.org/abcdefgh'),/>example\.org\/abcdefgh<\/a>/);
assert.equal(render('javascript:void(0)'),'');
assert.equal(render(''),'');
p.language=()=> 'fr';
assert.match(render(full),/Lien: <a /);

{
  const {p}=fixture();
  p.data.device_types={empty:{name:'Basis',manufacturer:'  ',info_url:'javascript:void(0)'}};
  const device={id:'empty',name:'Gerät',device_type_id:'empty',notes:'  ',serial:'  '};
  const html=p.deviceSummary(device);
  for(const label of ['Bereich','Seriennummer','Batteriestand','Hersteller','Typ','Kategorie','Batterie','Verbrauchsmaterial']){
    assert(html.includes(`<dt>${label}</dt><dd>-</dd>`),label);
  }
  assert.match(html,/Gerät in Home Assistant: -/);
  assert.match(html,/Notizen<\/h3><p>-<\/p>/);
  assert.match(html,/Verknüpfte Geräte<\/h3><div class="device-link-tags">-<\/div>/);
  assert.match(html,/Link: -<\/p>/);
  assert.doesNotMatch(html,/javascript:|href=/);
  device.battery_entity_id='sensor.test';
  assert.match(p.deviceSummary(device),/>Unbekannt<\/span>/);
  p._hass={states:{'sensor.test':{state:'0',attributes:{unit_of_measurement:'%'}}}};
  assert.match(p.deviceSummary(device),/ 0 %<\/span>/);
}

{
  const {p}=fixture();
  const model='https://example.org/model',url='http://example.org/unit';
  p.data.device_types={one:{name:'Lamp',info_url:model}};
  const device={id:'d',name:'Desk',device_type_id:'one',device_info_url:url};
  assert.match(p.deviceFields(),/Mein Gerät[^]*name="device_info_url"/);
  assert.match(p.deviceFields(device),/name="device_info_url"[^>]+value="http:\/\/example.org\/unit"/);
  const [unit,shared]=p.deviceSummary(device).split('class="record-model"');
  const targets=html=>Array.from(html.matchAll(/href="([^"]+)"/g),match=>match[1]);
  assert.deepEqual(targets(unit),[url]);
  assert.deepEqual(targets(shared),[model]);
  assert.deepEqual(targets(p.linkedDetails(device,'')),[url]);
  assert.deepEqual(targets(p.linkedDetails({...device,device_info_url:''},'')),[model]);
  const f=new Map([['device_info_url',' '+url+' '],['info_url',model],['type_name','Lamp']]);
  f.getAll=()=>[];
  assert.equal(p.readDevice(f).device_info_url,url);
  assert.equal(p.readDevice(f).info_url,model);
  f.set('device_type_id','one');
  assert(!('info_url' in p.readDevice(f)));
  f.set('device_info_url','javascript:alert(1)');
  assert.throws(()=>p.readDevice(f),/HTTP/);
  f.set('device_info_url','');
  assert.equal(p.readDevice(f).device_info_url,'');
}
