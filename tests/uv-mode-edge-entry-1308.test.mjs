import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import {EditableMesh} from '../src/mesh.js';

function fixture(){
 const source=fs.readFileSync(new URL('../src/uv-mode.js',import.meta.url),'utf8');
 const listeners=new Map(),mesh=EditableMesh.cube(),object={id:1,mesh};
 let mode='edge',selected=[0,2],tool=null,closeCount=0;
 const make=()=>({classList:{toggle(){}},attrs:{},setAttribute(k,v){this.attrs[k]=v},addEventListener(k,f){this.events??={};this.events[k]=f},click(){this.events?.click?.()},style:{}});
 const bar={classList:{toggle(){}},append(button){this.uv=button}};
 const buttons={object:make(),edge:make(),vertex:make(),face:make()};
 for(const [name,button] of Object.entries(buttons)){button.dataset={mode:name};button.click=()=>{mode=name;for(const listener of button.listeners||[])listener()};button.addEventListener=(k,f)=>{(button.listeners??=[]).push(f)}}
 const uvTools=make();uvTools.click=()=>{tool='uv-tools'};
 const document={createElement:make,head:{append(){}},querySelector:q=>q==='#selectionModes'?bar:q==='#uvToolsBtn'?uvTools:q==='#selectionModes button[data-mode].active'?buttons[mode]:q.startsWith('#selectionModes button[data-mode="')?buttons[q.match(/data-mode="([^"]+)/)[1]]:null,querySelectorAll:q=>q==='#selectionModes button[data-mode]'?Object.values(buttons):[]};
 const context={document,window:{addEventListener:(k,f)=>listeners.set(k,f)},__boxlabObjectManager:{objects:[object],activeId:1},__boxlabBridgeState:{mesh},
  __boxlabSelectionBridge:{mode:()=>mode,indices:()=>selected,set:(m,ids)=>{if(m===mode)selected=[...ids]}},
  __boxlabMeshHealth:{close:()=>{closeCount++;tool=null}},__boxlabToolSession:{current:()=>tool?{id:tool}:null}};
 vm.createContext(context);vm.runInContext(source,context);
 return {mesh,bar,context,buttons,listeners,enter:()=>bar.uv.click(),mode:()=>mode,selected:()=>selected,setSelected:x=>selected=x,setMode:x=>mode=x,closeCount:()=>closeCount};
}
test('1308 UV mode opens from selected Edges and restores the selection on exit',()=>{
 const f=fixture();f.enter();assert.equal(f.mode(),'object');assert.equal(f.bar.uv.attrs['aria-pressed'],'true');
 f.enter();assert.equal(f.mode(),'edge');assert.deepEqual(f.selected(),[0,2]);assert.equal(f.closeCount(),1);
});
test('1308 changed topology never restores stale selected Edge indices',()=>{
 const f=fixture();f.enter();f.mesh.faces[0]=[...f.mesh.faces[0]].reverse();f.setSelected([]);f.enter();
 assert.equal(f.mode(),'edge');assert.deepEqual(f.selected(),[]);
});
test('1308 closing UV tool externally restores prior Edge mode',()=>{
 const f=fixture();f.enter();f.context.__boxlabToolSession.current=()=>null;
 f.listeners.get('boxlab-tool-session-change')({detail:{id:'uv-tools',active:false}});
 assert.equal(f.mode(),'edge');assert.deepEqual(f.selected(),[0,2]);
});
