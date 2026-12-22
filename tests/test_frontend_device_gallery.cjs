const assert=require('node:assert/strict');
const {fixture}=require('./test_frontend_cleanup.cjs');
(async()=>{
  const {p,body}=fixture();
  p.data.photos={a:{name:'Modell <1>',src:'data:image/jpeg;base64,/9j/2Q=='}};
  p.data.devices.d.photo_id='a';
  p.data.devices.z={id:'z',name:'AAA',category:'Licht',photo_thumbnail:'https://invalid.example/image'};
  p.data.settings.device_categories=['Garten','Licht'];
  p.data.devices.g={id:'g',name:'Zeder',category:'Garten'};
  p.data.devices.old={id:'old',name:'Altgerät',archived:true};
  p.body();
  assert.match(body.innerHTML,/data-id="cards" aria-pressed="true">Liste/);
  await p.act('devicelayout','gallery');
  const html=body.innerHTML;
  assert.match(html,/data-id="gallery" aria-pressed="true">Galerie/);
  assert.match(html,/data-action="record" data-id="d"/);
  assert.match(html,/Modell &lt;1&gt;/);
  assert.match(html,/class="gallery-image" data-action="previewphoto" data-id="a"[^>]*><img class="record-photo"/);
  assert.match(p.deviceGallery([{...p.data.devices.d,photo_id:null,photo_thumbnail:p.data.photos.a.src}]),/data-action="previewthumbnail" data-id="d"/);
  p.data.device_types={lamp:{name:'Lampe',photo_id:'a'}};
  p.data.devices.d.device_type_id='lamp';
  assert.doesNotMatch(html,/class="device-symbol"/);
  assert.equal(html.split('<span class="gallery-image"></span>').length-1,2);
  assert.equal(html.match(/class="device-gallery"/g).length,2);
  assert.match(html,/Garten <span class="tag count-tag">1<\/span>/);
  assert.match(html,/Licht <span class="tag count-tag">2<\/span>/);
  assert(html.indexOf('Zeder')<html.indexOf('AAA'));
  assert.doesNotMatch(html,/Ohne Kategorie/);
  assert.doesNotMatch(html,/invalid.example|Altgerät|Verknüpft/);
  assert(html.indexOf('AAA')<html.indexOf('Testlampe &amp; Gerät'));
  await p.act('devicemode','storage');
  assert.match(body.innerHTML,/Verknüpft/);
  assert.doesNotMatch(body.innerHTML,/Testlampe/);
  await p.act('devicemode','archive');
  assert.match(body.innerHTML,/Altgerät/);
  assert.match(body.innerHTML,/Ohne Kategorie/);
  await p.act('devicemode','trash');
  assert.doesNotMatch(body.innerHTML,/devicelayout/);
  await p.act('devicemode','active');
  Object.assign(p,{query:'testlampe',area:'Wohnzimmer',categoryFilter:'Licht'});
  for(const mode of ['cards','gallery']){
    await p.act('devicelayout',mode);
    assert.match(body.innerHTML,/Testlampe/);
    assert.match(body.innerHTML,/data-action="previewtype" data-id="lamp"[^>]*><img [^>]+><\/button>[^]*data-action="record" data-id="d"[^>]*>Testlampe/);
    assert.doesNotMatch(body.innerHTML,/AAA|Zeder|Garten/);
  }
  p.area='Küche';
  assert.match(p.deviceList(false),/Keine Geräte/);
  for(const [lang,label] of [['en','Gallery'],['fr','Galerie']]){
    p.data.settings.language=lang;
    assert(p.deviceLayoutSwitch().includes('>'+label+'</button>'));
  }
})().catch(e=>{console.error(e);process.exitCode=1;});
