const assert = require('node:assert/strict');
const {fixture} = require('./test_frontend_cleanup.cjs');
const {p} = fixture();
const white = [244,244,244,255], black = [21,22,23,255];
assert.equal(p.photoTone(white),'dark');
assert.equal(p.photoTone(black),'light');
assert.equal(p.photoTone([...black,...white,...white]),'dark');
assert.equal(p.photoTone([...white,...black,...black]),'light');
assert.equal(p.photoTone([...Array(80).fill(0),...white]),'dark');
assert.equal(p.photoTone([255,255,255,0,255,255,255,45,...black]),'light');
function thumbnail(container,src,complete=true){
  const parentElement={classList:{contains:name=>name===container},dataset:{}};
  return {naturalWidth:96,isConnected:true,complete,getAttribute:()=>src,parentElement,dataset:{}};
}
const gallery=thumbnail('gallery-image','white');
const modelList=thumbnail('gallery-image','black');
const record=thumbnail('record-image','white');
const preview=thumbnail('photo-preview','black');
const deviceList=thumbnail('device-card-title','black',false);
let onLoad;
deviceList.addEventListener=(name,fn)=>{assert.equal(name,'load');onLoad=fn;};
p.photoTones=new Map([['white','dark'],['black','light']]);
p.applyPhotoBackgrounds({querySelectorAll(selector){
  assert.deepEqual(selector.split(', '),[
    '.gallery-image > .record-photo',
    '.record-image > .record-photo',
    '.photo-preview > .record-photo',
    '.device-card-title > .record-photo'
  ]);
  return [gallery,modelList,record,preview,deviceList];
}});
assert.equal(preview.parentElement.dataset.tone,'light');
assert.equal(gallery.parentElement.dataset.tone,'dark');
assert.equal(modelList.parentElement.dataset.tone,'light');
assert.equal(record.parentElement.dataset.tone,'dark');
assert.equal(deviceList.dataset.tone,undefined);
onLoad();
assert.equal(deviceList.dataset.tone,'light');
assert.equal(deviceList.parentElement.dataset.tone,undefined);
