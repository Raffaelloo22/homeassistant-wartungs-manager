const assert = require('node:assert/strict');
const {fixture} = require('./test_frontend_cleanup.cjs');

const {p} = fixture();
const device = p.data.devices.d;
device.device_type_id = 'type';
const type = {name:'Sensor & Test', manufacturer:'Aeotec', model:'Range extender Zigbee', category:'Smart Home'};
p.data.device_types = {type};
const views = () => [p.typeGallery(), p.deviceList(false)];
for (const layout of ['cards', 'gallery']) {
  p.typeLayout = p.deviceLayout = layout;
  for (const url of ['', 'javascript:alert(1)', 'https://name:secret@example.org/']) {
    type.info_url = url;
    for (const html of views()) assert.doesNotMatch(html, /device-info-link/);
  }
  type.info_url = 'http://notes.example.org:8080/#note-example';
  for (const language of ['de', 'en', 'fr']) {
    p.data.settings.language = language;
    for (const html of views()) {
      assert.equal(html.match(/class="device-info-link"/g)?.length, 1);
      assert(html.includes('href="'+type.info_url+'" target="_blank" rel="noopener noreferrer"'));
      assert(html.includes('>'+(language==='fr'?'Lien':'Link')+'</a>'));
      assert.doesNotMatch(html, /<button\b(?:(?!<\/button>)[\s\S])*<a /);
    }
    assert.match(p.typeGallery(), /Aeotec · Range extender Zigbee · Smart Home ·&nbsp;<a /);
  }
}
assert.match(p.linkedDetails({info_url:'https://example.org/?a=1&b=2',name:'A & B'},''), /^<a .*a=1&amp;b=2.*A &amp; B/);
console.log('PASS: Info links for device and type lists and galleries');
