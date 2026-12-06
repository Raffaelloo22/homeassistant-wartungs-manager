const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict'),path=require('node:path');
const context=vm.createContext({HTMLElement:class{},customElements:{get:()=>null,define:()=>{}}});
vm.runInContext(fs.readFileSync(path.join(__dirname,'../custom_components/ha_wartung/frontend/panel.js'),'utf8'),context);
const parse=vm.runInContext('dateInputValue',context);
for(const [input,expected] of [
 ['3.12.26','2026-12-03'],['03.12.26','2026-12-03'],['3.12.2026','2026-12-03'],['29.2.24','2024-02-29'],['31.12.99','1999-12-31'],['1.1.0001','0001-01-01']
])assert.equal(parse(input),expected,input);
for(const input of ['31.2.26','29.2.23','3.13.26','3.12.2','3/12/26','3.12.26.','1.1.0000'])assert.throws(()=>parse(input),/ungültig|d\.m\.yy/i,input);
assert.equal(parse('12.26','month'),'2026-12');
assert.throws(()=>parse('3.12','month'),/mm\.yy/i);
console.log('PASS: freie Datumsangaben erlauben optionale führende Nullen; unmögliche Tage, Monate und Jahre bleiben ungültig.');
