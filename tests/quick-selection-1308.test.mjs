import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';import vm from 'node:vm';
import {EditableMesh} from '../src/mesh.js';
function fixture(){
 const source=fs.readFileSync(new URL('../src/selection-set-polish.js',import.meta.url),'utf8');
 const listeners=new Map(),nodes=new Map();
 function node(tag){let value='';return {children:[],listeners:{},get value(){return value},set value(next){value=tag==='select'&&!this.children.some(x=>x.value===next)?'':next},append(...xs){for(const x of xs){x.parent=this;this.children.push(x)}},appendChild(x){x.parent=this;this.children.push(x)},remove(){if(this.parent){this.parent.children=this.parent.children.filter(x=>x!==this);if(this.parent.value===this.value)this.parent.value='A'}},insertAdjacentElement(){},dispatchEvent(){},setAttribute(){},addEventListener(type,fn){this.listeners[type]=fn},click(){this.listeners.click?.({preventDefault(){},stopImmediatePropagation(){}})}};}
 for(const key of ['.selection-dock','#selectAllBtn','#deselectAllBtn','#multiSelectToggle','#selectionModes','.selection-context','#cageToggle'])nodes.set(key,node());
 nodes.set('#selectionStatus',{textContent:''});
 const mesh=EditableMesh.cube(),object={id:7,mesh},manager={objects:[object],activeId:7};
 let mode='edge',ids=[0,2];
 const context={document:{querySelector:k=>nodes.get(k)||null,createElement:node,addEventListener(){}},window:{addEventListener:(type,fn)=>listeners.set(type,fn)},queueMicrotask:fn=>fn(),Event:class{},
  __boxlabObjectManager:manager,__boxlabBridgeState:{mesh},__boxlabSelectionBridge:{mode:()=>mode,indices:()=>ids,set:(_,next)=>{ids=[...next]}}};
 vm.createContext(context);vm.runInContext(source,context);
 const [slot,save,recall,clear]=nodes.get('.selection-context').children[0].children;
 const [namedInput,namedSave]=nodes.get('.selection-context').children[1].children;
 return {mesh,manager,nodes,slot,save,recall,clear,namedInput,namedSave,api:context.__boxlabSelectionSetPolish,ids:()=>ids,setIds:x=>ids=x,setMode:x=>mode=x};
}
test('1308 Quick Sets remember and recall a component selection on the active object',()=>{
 const f=fixture();f.save.click();f.setIds([4]);f.recall.click();assert.deepEqual(f.ids(),[0,2]);
 f.slot.value='B';f.setIds([4]);f.save.click();f.setIds([]);f.recall.click();assert.deepEqual(f.ids(),[4]);
 f.clear.click();f.setIds([3]);f.recall.click();assert.deepEqual(f.ids(),[3]);
});
test('1311 Quick Sets export only valid object selections and rebind after project Open',()=>{
 const f=fixture();f.save.click();const saved=f.api.exportQuick();assert.equal(saved.length,1);
 assert.equal(saved[0].objectId,7);assert.equal(saved[0].slot,'A');assert.deepEqual([...saved[0].indices],[0,2]);
 f.manager.objects[0]={id:7,mesh:f.mesh};f.setIds([4]);assert.equal(f.api.exportQuick().length,0);
 assert.equal(f.api.importQuick(saved),true);f.recall.click();assert.deepEqual(f.ids(),[0,2]);
 assert.equal(f.api.importQuick([]),true);f.setIds([4]);f.recall.click();assert.deepEqual(f.ids(),[4]);
});
test('1308 Quick Sets refuse another object, mode, reopened ID, or changed topology',()=>{
 const f=fixture();f.save.click();f.setIds([5]);assert.deepEqual(f.ids(),[5]);
 f.setMode('face');f.recall.click();assert.deepEqual(f.ids(),[5]);
 f.setMode('edge');f.manager.activeId=8;f.manager.objects.push({id:8});f.recall.click();assert.deepEqual(f.ids(),[5]);
 f.manager.activeId=7;f.manager.objects[0]={id:7,mesh:f.mesh};f.recall.click();assert.deepEqual(f.ids(),[5]);
 f.manager.objects[0]={id:7,mesh:f.mesh};f.save.click();f.mesh.faces[0].reverse();f.setIds([4]);f.recall.click();assert.deepEqual(f.ids(),[4]);
});
test('1313 native select only accepts saved names after their options exist',()=>{
 const f=fixture();f.namedInput.value='Roof Rim';f.namedSave.click();
 assert.equal(f.slot.value,'Roof Rim');assert.deepEqual([...f.api.exportQuick()].map(s=>s.slot),['Roof Rim']);
 f.setIds([4]);f.recall.click();assert.deepEqual(f.ids(),[0,2]);
 f.manager.activeId=8;f.manager.objects.push({id:8,mesh:f.mesh});f.api.importQuick(f.api.exportQuick());
 assert.equal(f.slot.value,'A');f.slot.value='Roof Rim';assert.equal(f.slot.value,'');f.setIds([5]);f.recall.click();assert.deepEqual(f.ids(),[5]);
 f.manager.activeId=7;f.api.importQuick(f.api.exportQuick());f.slot.value='Roof Rim';f.recall.click();assert.deepEqual(f.ids(),[0,2]);
 f.clear.click();assert.equal(f.slot.value,'A');assert.equal(f.api.exportQuick().length,0);
});
