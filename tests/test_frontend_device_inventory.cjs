const assert=require('node:assert/strict');
const {fixture}=require('./test_frontend_cleanup.cjs');
(async()=>{
 const {p,body}=fixture();
 p.data.device_types={a:{name:'Test <A>',manufacturer:'A & B',model:'Test-1'}};
 p.data.devices={
   a:{id:'a',name:'Nord',device_type_id:'a',category:'Licht'},
   b:{id:'b',name:'Süd',device_type_id:'a',category:'Licht',in_storage:true},
   c:{id:'c',name:'Radio',archived:true},
   d:{id:'d',name:'Papier',deleted_at:'2026-01-01'}
 };
 p.data.logs=Object.fromEntries([['a',10.12],['b',20.23],['c',45.67],['d',80],['a',90,'maintenance'],['a',100,'purchase',true]].map(([device_id,cost,kind='purchase',deleted_at],i)=>[i,{device_id,cost,kind,deleted_at,event_date:'2025-02-03'}]));
 Object.assign(p.data.logs,{
   custom:{kind:'repair',device_id:'b',cost:11.75},
   ignored:{kind:'repair',device_id:'b',cost:444,undone_at:'2026-01-01'},
   deleted:{kind:'repair',device_id:'b',cost:555,deleted_at:'2026-01-01'},
   trash:{kind:'repair',device_id:'d',cost:666},
   archived:{kind:'installation',device_id:'c',cost:7.32}
 });
 await p.act('devicelayout','inventory');
 const html=body.innerHTML;
 const history=id=>p.historyHeading(Object.values(p.data.logs).filter(l=>l.device_id===id));
 assert.match(history('a'),/Anschaffungskosten <strong>CHF 10\.12.*Weitere Kosten <strong>CHF 90\.00/);
 assert.match(history('b'),/CHF 20\.23.*CHF 11\.75/);
 const a=p.data.devices.a;
 a.hide_from_inventory=true;
 assert.match(p.deviceFields(a),/name="hide_from_inventory" checked/);
 assert.equal(p.metricRows(p.data).purchases.length,0);
 assert.doesNotMatch(p.deviceInventory(),/Nord|10\.12|90\.00/);
 assert.match(p.deviceInventory(),/Gesamtsumme · 1 Gerät.*20\.23.*11\.75/s);
 assert.match(history('a'),/CHF 10\.12/);
 a.hide_from_inventory=false;
 assert.equal(p.metricRows(p.data).purchases.length,1);
 assert.match(html,/data-id="inventory" aria-pressed="true">Inventar/);
 assert.match(html,/2<\/td><td><details><summary>Test &lt;A&gt;/);
 assert.match(html,/A &amp; B/);
 assert.match(html,/30\.35<\/td><td class="asset-money">101\.75/);
 assert.match(html,/Gesamtsumme.*Weitere Kosten · CHF 101\.75/s);
 assert.doesNotMatch(html,/444\.00|555\.00|666\.00/);
 assert.equal((html.match(/role="separator"/g)||[]).length,7);
 assert.match(html,/03\.02\.25/);
 assert.match(html,/Zwischensumme · 2 Geräte.*?30\.35/s);
 assert.match(html,/Gesamtsumme · 2 Geräte.*30\.35/s);
 assert.doesNotMatch(html,/Radio|45\.67|7\.32|Ohne Kaufpreis|>Papier<|110\.35/);
 assert.doesNotMatch(p.deviceLayoutSwitch(true),/Inventar/);
 await p.act('devicemode','archive');
 assert.match(body.innerHTML,/Radio.*Gesamtsumme · 1 Gerät.*45\.67.*7\.32/s);
 assert.doesNotMatch(body.innerHTML,/Nord|Süd/);
 await p.act('devicemode','storage');
 assert.match(body.innerHTML,/20\.23<\/td><td class="asset-money">11\.75/);
 assert.doesNotMatch(body.innerHTML,/Nord|Radio/);
 await p.act('devicemode','all');
 p.query='Nord';p.body();
 assert.match(body.innerHTML,/10\.12/);
 assert.doesNotMatch(body.innerHTML,/20\.23/);
 await p.act('devicelayout','cards');
 assert.equal(p.deviceMode,'active');
})().catch(e=>{console.error(e);process.exitCode=1;});

{
 const {p}=fixture();
 p.deviceMode='all';
 p.groupBy='none';
 p.data.devices={a:{id:'a',name:'Beta',manufacturer:'Z'},b:{id:'b',name:'Alpha',manufacturer:'A'},c:{id:'c',name:'Gamma'}};
 p.data.logs={a:{device_id:'a',kind:'purchase',cost:9,event_date:'2025-12-31'},b:{device_id:'b',kind:'purchase',cost:100,event_date:'2024-01-01'}};
 for(const [index,dir,first] of [[5,1,'Beta'],[5,-1,'Alpha'],[4,1,'Alpha'],[4,-1,'Beta'],[2,1,'Alpha']]){
   p.assetSort={index,dir};
   const html=p.deviceInventory();
   assert.doesNotMatch(html,/Zwischensumme/);
   assert.equal(html.match(/<summary>(.*?)<\/summary>/)[1],first);
   assert.ok(html.indexOf('Gamma')>html.indexOf('Beta')&&html.indexOf('Gamma')>html.indexOf('Alpha'));
 }
 p.groupBy='manufacturer';
 assert.match(p.deviceInventory(),/Ohne Hersteller/);
 p.tab='devices';p.groupBy='area';
 p.data.devices.a.area=' Room 10 ';p.data.devices.b.area='Room 2';
 const areas=p.deviceInventory();
 assert.match(p.groupSelector(),/value="area" selected/);
 assert.match(areas,/data-group="area:Ohne Bereich"/);
 assert.ok(areas.indexOf('Room 2')<areas.indexOf('Room 10'));
 assert.equal(areas.match(/Zwischensumme/g).length,3);
 p.tab='types';
 assert.doesNotMatch(p.groupSelector(),/value="area"/);
 assert.equal(p.currentGrouping(),'category');
}
