import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import {EditableMesh} from '../src/mesh.js';
import {selectionGraph,stepRegion} from '../src/face-selection-regions.js';
import {shortestVertexPath} from '../src/selection-shortest-path.js';
import {matchingSelectedFacegroup} from '../src/selection-facegroup.js';

function fixture(){
 const source=fs.readFileSync(new URL('../src/advanced-selection.js',import.meta.url),'utf8').replace(/^import[^;]+;\s*$/gm,'');
 const nodes=new Map(),handlers=new Map();
 const node=()=>({children:[],style:{},listeners:{},appendChild(child){this.children.push(child)},addEventListener(type,fn){this.listeners[type]=fn}});
 for(const name of ['.selection-context','.selection-grow-actions','#selectionModes'])nodes.set(name,node());
 const status={textContent:''};nodes.set('#selectionStatus',status);
 const document={createElement:node,querySelector:key=>nodes.get(key)||null,addEventListener(){}};
 const mesh=EditableMesh.cube(),object={id:1,mesh:mesh.clone()},other={id:2};
 let current='edge',selected=[0],marks=[[0,1],[2,3],[3,2]];
 const context={document,window:{addEventListener:(type,fn)=>handlers.set(type,fn)},queueMicrotask:fn=>fn(),selectionGraph,stepRegion,shortestVertexPath,matchingSelectedFacegroup,
  __boxlabBridgeState:{mesh},__boxlabObjectManager:{objects:[object,other],activeId:1},__boxlabUVTools:{getMarkedEdges:()=>context.__boxlabObjectManager.activeId===1?marks:[]},
  __boxlabSelectionBridge:{mode:()=>current,indices:()=>selected,set:(_mode,ids)=>{selected=ids}}};
 vm.createContext(context);vm.runInContext(source,context);
 const button=nodes.get('.selection-context').children.at(-1).children[0];
 return {mesh,button,status,handlers,context,object,selected:()=>selected,setMarks:x=>marks=x,setMode:x=>current=x,setObject:x=>context.__boxlabObjectManager.activeId=x};
}
test('1306 Marked Seams selects only existing edge indices from active UV seam owner',()=>{
 const f=fixture();assert.equal(f.button.id,'selectMarkedUVSeamsBtn');assert.equal(f.button.disabled,false);
 const edges=f.mesh.edges(),expected=edges.flatMap((e,i)=>[[0,1],[2,3]].some(([a,b])=>e.a===a&&e.b===b||e.a===b&&e.b===a)?[i]:[]);
 f.button.listeners.click();assert.deepEqual(Array.from(f.selected()),expected);assert.match(f.status.textContent,/Marked UV seams/);
 f.setObject(2);f.handlers.get('boxlab-bridge-state')();assert.equal(f.button.disabled,true);
 f.setObject(1);f.setMarks([]);f.handlers.get('boxlab-bridge-state')();assert.equal(f.button.disabled,true);
 f.setMarks([[0,1]]);f.setMode('face');f.handlers.get('boxlab-bridge-state')();assert.equal(f.button.disabled,true);
});
test('1307 real UV seam owner exposes marks after Mark UV Seams and clears them',()=>{
 const source=fs.readFileSync(new URL('../src/mesh-health.js',import.meta.url),'utf8');
 const marks=source.slice(source.indexOf('const markedUVSeams='),source.indexOf('const seamActions='));
 const owner=source.slice(source.indexOf('const uvNotice=panel.querySelector'),source.indexOf('const facegroupUVFlow='));
 const mesh=EditableMesh.cube(),object={id:1},picked=mesh.edges().findIndex(e=>e.faces.length===2);
 let selected=[picked],mode='edge';const status={textContent:''};
 const context={WeakMap,Map,JSON,document:{createElement:()=>({})},panel:{querySelector:()=>({})},close(){},
  activeObject:()=>object,liveMesh:()=>mesh,currentMode:()=>mode,setStatus:text=>status.textContent=text,
  __boxlabSelectionBridge:{mode:()=>mode,indices:()=>selected}};
 vm.createContext(context);vm.runInContext(marks+'\n'+owner,context);
 assert.equal(context.__boxlabUVTools.getMarkedEdges(object,mesh).length,0);
 assert.equal(vm.runInContext('editSeamMarks(true)',context),true);
 assert.equal(context.__boxlabUVTools.getMarkedEdges(object,mesh).length,1);
 assert.equal(context.__boxlabUVTools.getMarkedEdges().length,1,'selection calls the active-object getter without reading manager.objects');
 const edge=mesh.edges()[picked];assert.deepEqual(Array.from(context.__boxlabUVTools.getMarkedEdges(object,mesh)[0]),[edge.a,edge.b]);
 assert.equal(vm.runInContext('editSeamMarks(false)',context),true);
 assert.equal(context.__boxlabUVTools.getMarkedEdges(object,mesh).length,0);
 selected=[999];assert.equal(vm.runInContext('editSeamMarks(true)',context),false);
});
test('1473 marker owner exports independent object identity, restores matching topology only and drops stale guides',()=>{
 const source=fs.readFileSync(new URL('../src/mesh-health.js',import.meta.url),'utf8');
 const marks=source.slice(source.indexOf('const markedUVSeams='),source.indexOf('const seamActions='));
 const owner=source.slice(source.indexOf('const uvNotice=panel.querySelector'),source.indexOf('const facegroupUVFlow='));
 const mesh=EditableMesh.cube(),object={id:1,mesh},other={id:2,mesh:mesh.clone()};
 const context={WeakMap,Map,Set,JSON,document:{createElement:()=>({})},panel:{querySelector:()=>({})},close(){},
  activeObject:()=>object,liveMesh:()=>mesh,currentMode:()=>'edge',setStatus(){},
  __boxlabSelectionBridge:{mode:()=>'edge',indices:()=>[mesh.edges().findIndex(e=>e.faces.length===2)]}};
 vm.createContext(context);vm.runInContext(marks+'\n'+owner,context);
 const api=context.__boxlabUVTools;
 assert(vm.runInContext('editSeamMarks(true)',context));
 const saved=api.exportSeamGuides([object,other]);assert.equal(saved.length,1);assert.equal(saved[0].objectId,1);
 assert.equal(api.getMarkedEdges(other,other.mesh).length,0);
 const reopened={id:1,mesh:mesh.clone()};api.importSeamGuides(saved,[reopened,other]);
 assert.deepEqual(JSON.stringify(api.getMarkedEdges(reopened,reopened.mesh)),JSON.stringify(saved[0].edges));
 reopened.mesh.faces.reverse();assert.equal(api.exportSeamGuides([reopened]).length,0);
 assert.equal(api.getMarkedEdges(reopened,reopened.mesh).length,0);
 object.sourceId=2;assert.equal(api.exportSeamGuides([object,other]).length,0);
});
