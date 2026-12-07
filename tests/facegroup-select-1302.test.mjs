import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import {matchingSelectedFacegroup} from '../src/selection-facegroup.js';

test('loaded selection owner selects the matching Facegroup through the original bridge',()=>{
 const source=fs.readFileSync(new URL('../src/advanced-selection.js',import.meta.url),'utf8').replace(/^import[^;]+;\s*$/gm,'');
 const nodes=new Map(),listeners=new Map(),status={textContent:''};
 const node=()=>({children:[],listeners:{},style:{},appendChild(child){this.children.push(child)},addEventListener(type,fn){this.listeners[type]=fn}});
 for(const name of ['.selection-context','.selection-grow-actions','#selectionModes'])nodes.set(name,node());
 nodes.set('#selectionStatus',status);
 const doc={createElement:node,querySelector:key=>nodes.get(key)||null,addEventListener(){}};
 const mesh={faces:[[0,1,2],[2,3,4],[4,5,6],[6,7,8]],faceGroups:['Roof','Wall','Roof',null]};
 let mode='face',selected=[0];
 const context={document:doc,window:{addEventListener:(type,fn)=>{const prior=listeners.get(type);listeners.set(type,prior?()=>{prior();fn()}:fn)}},queueMicrotask:fn=>fn(),matchingSelectedFacegroup,
  __boxlabBridgeState:{mesh},__boxlabSelectionBridge:{mode:()=>mode,indices:()=>selected,set:(_mode,ids)=>{selected=ids}}};
 vm.createContext(context);vm.runInContext(source,context);
 const button=nodes.get('.selection-context').children[0].children[0];
 assert.equal(button.id,'selectMatchingFacegroupBtn');assert.equal(button.disabled,false);
 button.listeners.click();assert.deepEqual(Array.from(selected),[0,2]);assert.match(status.textContent,/Roof.*2 faces/);
 selected=[0,1];listeners.get('boxlab-bridge-state')();assert.equal(button.disabled,true);
 selected=[3];listeners.get('boxlab-bridge-state')();assert.equal(button.disabled,true);
 mode='edge';listeners.get('boxlab-bridge-state')();assert.equal(button.disabled,true);
 assert.equal(nodes.get('.selection-context').children[0].style.display,'none');
});
