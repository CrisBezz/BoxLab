import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const src=fs.readFileSync(new URL('../src/surface-transform.js',import.meta.url),'utf8');
function runtime(){
 const canvas={},c={canvas,active:true,phase:'placed',gesture:null,fingerTap:null,DRAG_THRESHOLD:8,FINGER_TAP_MS:350,sourceValid:()=>true,cycles:0};c.cycleMode=()=>c.cycles++;
 vm.runInContext(src.slice(src.indexOf('function beginFingerTap('),src.indexOf('function beginGesture(')),vm.createContext(c));
 const t=(identifier=1,clientX=10,clientY=20)=>({identifier,clientX,clientY});
 const e=(touches,changedTouches=[],timeStamp=100,target=canvas)=>({touches,changedTouches,timeStamp,target});
 return {c,t,e,canvas};
}
test('1512 one finger tap cycles exactly once only after source and target placement',()=>{
 const {c,t,e}=runtime();
 c.beginFingerTap(e([t()]));c.endFingerTap(e([],[t()],200));assert.equal(c.cycles,1);
 c.endFingerTap(e([],[t()],201));assert.equal(c.cycles,1);
 for(const phase of ['source','target']){c.phase=phase;c.beginFingerTap(e([t()]));c.endFingerTap(e([],[t()],200));}assert.equal(c.cycles,1);
 c.phase='placed';c.active=false;c.beginFingerTap(e([t()]));c.endFingerTap(e([],[t()],200));assert.equal(c.cycles,1);
});
test('1512 orbit, long press, multi-contact, release displacement, Pencil, cancel and stale context do not cycle',()=>{
 const {c,t,e}=runtime();
 c.beginFingerTap(e([t()]));c.moveFingerTap(e([t(1,30,20)]));c.endFingerTap(e([],[t()],200));
 c.beginFingerTap(e([t()]));c.endFingerTap(e([],[t()],500));
 c.beginFingerTap(e([t()]));c.beginFingerTap(e([t(),t(2)]));c.endFingerTap(e([t(2)],[t()],200));c.endFingerTap(e([],[t(2)],220));
 c.beginFingerTap(e([t()]));c.endFingerTap(e([],[t(1,40,20)],200));
 c.gesture={id:7};c.beginFingerTap(e([t()]));c.endFingerTap(e([],[t()],200));c.gesture=null;
 c.beginFingerTap(e([t()]));c.cancelFingerTap();c.endFingerTap(e([],[t()],200));
 c.beginFingerTap(e([t()]));c.sourceValid=()=>false;c.endFingerTap(e([],[t()],200));
 assert.equal(c.cycles,0);
 assert.match(src,/touchstart',beginFingerTap,\{capture:true,passive:true\}/);
 assert.match(src,/touchend',endFingerTap,\{capture:true,passive:true\}/);
});
