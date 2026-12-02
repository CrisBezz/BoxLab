import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const source=fs.readFileSync(new URL('../src/main.js',import.meta.url),'utf8');
const code=source.slice(source.indexOf('function firstComponentHit('),source.indexOf('var firstComponentHover='));
function runtime(){
 const canvas={},calls=[];
 const c={canvas,selectionMode:'face',selectionIndices:()=>[],manuallyLockedMode:null,inferredModeClick:false,directTool:null,drag:null,subdEnabled:false,activeMirrorAxes:()=>[],selectionAppearance:()=>({hoverSelection:true,hoverColor:'#50efc6'}),camera:{},root:{children:[]},vertex:null,edge:null,body:true,
 mesh:{faces:[[0,1,2,3]]},pointer:{},setPointer(){},raycaster:{ray:{direction:{}},setFromCamera(){},intersectObjects:()=>c.body?[{faceIndex:0}]:[]},pickScreenEdges:()=>c.edge?[{type:"edge",...c.edge}]:[],
 document:{querySelector:q=>({click(){const mode=q.match(/data-mode="(.*?)"/)[1];calls.push(mode);c.selectionMode=mode;}})},
 __boxlabVertexPickAssist:{nearestVertexAt:()=>c.vertex}};
 vm.createContext(c);vm.runInContext(code,c);
 return {c,calls,down:()=>c.chooseFirstComponentMode({target:canvas,isPrimary:true,pointerType:'pen',clientX:20,clientY:30})};
}
test('first visible corner chooses Vertex before an overlapping edge',()=>{const r=runtime();r.c.vertex={i:1,d:21};r.c.edge={index:2};r.down();assert.deepEqual(r.calls,['vertex']);});
test('first visible edge chooses Edge; a face interior chooses Face',()=>{const r=runtime();r.c.vertex=null;r.c.edge={index:2};r.down();assert.deepEqual(r.calls,['edge']);r.c.edge=null;r.down();assert.deepEqual(r.calls,['edge','face']);});
test('component selection holds its mode, and clearing permits a fresh choice even after a gizmo move',()=>{const r=runtime();r.c.edge={index:2};r.c.selectionIndices=()=>[7];r.down();assert.deepEqual(r.calls,[]);r.c.selectionIndices=()=>[];r.c.__boxlabTransformArming={active:()=>true};r.down();assert.deepEqual(r.calls,['edge']);});
test('explicit mode lock picks only its component type until selection clears',()=>{const r=runtime();r.c.manuallyLockedMode='face';r.c.edge={index:2};r.c.pickKind=(_,kind)=>kind==='face'?{type:'face',index:0}:null;r.down();assert.deepEqual(r.calls,[]);r.c.manuallyLockedMode=null;r.down();assert.deepEqual(r.calls,['edge']);});
test('manual mode indicator stays blue through selection and returns to white on clear',()=>{
 const buttons=['vertex','edge','face'].map(mode=>({dataset:{mode},classes:new Set(),classList:{toggle(name,on){on?this.owner.classes.add(name):this.owner.classes.delete(name);}}}));buttons.forEach(b=>b.classList.owner=b);
 const c={selectionMode:'edge',selection:null,selectedEdgeCutT:.5,selectionIndices:()=>[],document:{querySelectorAll:()=>buttons}};vm.createContext(c);
 const start=source.indexOf('let manuallyLockedMode='),end=source.indexOf('function toggleSelection(',start);
 vm.runInContext(source.slice(start,end)+'\n'+source.split('\n').find(line=>line.startsWith('function syncSelectionModeButtons(')),c);
 vm.runInContext("manuallyLockedMode='edge';syncSelectionModeButtons()",c);assert(buttons[1].classes.has('mode-locked'));
 c.selectionIndices=()=>[2];vm.runInContext('syncSelectionModeButtons()',c);c.selectionIndices=()=>[];vm.runInContext('syncSelectionModeButtons()',c);assert(!buttons[1].classes.has('mode-locked'));assert(buttons[1].classes.has('active'));
 vm.runInContext("manuallyLockedMode='edge';clearSelection()",c);assert(!buttons[1].classes.has('mode-locked'));
});
test('background, Object mode, tools and dedicated workspaces do not switch modes',()=>{
 for(const block of [c=>c.body=false,c=>c.selectionMode='object',c=>c.directTool='extrude',c=>c.drag={},c=>c.__boxlabRetopo={active:true},c=>c.__boxlabViewportPaint={active:true},c=>c.__boxlabUVWorkspace={active:true},c=>c.__boxlabToolSession={isActive:()=>true},c=>c.__boxlabLasso={isArmed:()=>true},c=>c.__boxlabSelectionInput={dragFaces:()=>true},c=>c.subdEnabled=true,c=>c.activeMirrorAxes=()=>['x']]){const r=runtime();block(r.c);if(r.c.body)r.c.edge={index:2};r.down();assert.deepEqual(r.calls,[]);}
});
test('touch orbit and secondary contacts keep native navigation ownership',()=>{const r=runtime();r.c.edge={index:2};for(const event of [{pointerType:'touch',isPrimary:true},{pointerType:'pen',isPrimary:false},{pointerType:'mouse',isPrimary:true,button:2}])r.c.chooseFirstComponentMode({target:r.c.canvas,...event});assert.deepEqual(r.calls,[]);});
test('hover selection switch disables preview and inferred mode',()=>{const r=runtime();r.c.edge={index:2};r.c.selectionAppearance=()=>({hoverSelection:false,hoverColor:'#aabbcc'});r.down();assert.deepEqual(r.calls,[]);});
test('armed Knife owns contact and suppresses inferred selection, hover and native background picking',()=>{
 const r=runtime();r.c.edge={index:2};r.c.__boxlabKnifeTool={armed:()=>true};r.down();assert.deepEqual(r.calls,[]);
 r.c.canvas.getBoundingClientRect=()=>({left:0,top:0});r.c.firstComponentHover={innerHTML:''};
 const start=source.indexOf('function clearFirstComponentHover('),end=source.indexOf('// Observe hover before canvas',start);
 r.c.worldToScreen=v=>v;vm.runInContext(source.slice(start,end),r.c);
 r.c.previewFirstComponent({target:r.c.canvas,pointerType:'pen',clientX:5,clientY:5,buttons:0,pressure:0});assert.equal(r.c.firstComponentHover.innerHTML,'');
 assert.match(source,/function beginBackgroundTap\(event\)\{\s*if\(globalThis\.__boxlabVertexTweak\?\.active\|\|globalThis\.__boxlabKnifeTool\?\.armed\?\.\(\)\)return;/);
 assert.match(source,/canvas\.addEventListener\('pointerdown',event=>\{if\(event\.pointerType==='mouse'&&event\.button!==0\)return;if\(globalThis\.__boxlabKnifeTool\?\.armed\?\.\(\)\)return;/);
});
test('hover previews the same corner/edge/face without selecting or switching, and contact clears it',()=>{
 const r=runtime(),c=r.c;c.canvas.getBoundingClientRect=()=>({left:0,top:0});c.firstComponentHover={innerHTML:''};c.worldToScreen=v=>v;c.mesh.vertices=[{x:0,y:0},{x:100,y:0},{x:100,y:100},{x:0,y:100}];c.mesh.edges=()=>[{a:0,b:1}];c.clearFirstComponentHover=()=>c.firstComponentHover.innerHTML='';
 const a=source.indexOf('function clearFirstComponentHover('),b=source.indexOf("// Observe hover before canvas",a);vm.runInContext(source.slice(a,b),c);
 for(const [kind,svg]of [['vertex','circle'],['edge','polyline'],['face','polygon']]){
  c.vertex=kind==='vertex'?{i:0,d:21}:null;c.edge=kind==='edge'?{index:0}:null;
  c.__boxlabTransformArming={active:()=>true};
  c.previewFirstComponent({target:c.canvas,pointerType:'pen',clientX:5,clientY:5,buttons:0,pressure:0});assert.match(c.firstComponentHover.innerHTML,new RegExp('<'+svg));assert.equal(c.selectionMode,'face');assert.deepEqual(r.calls,[]);const before=c.firstComponentHover.innerHTML;c.refreshFirstComponentHover();assert.equal(c.firstComponentHover.innerHTML,before,'camera/render refresh retains the candidate');
 }
 c.previewFirstComponent({target:c.canvas,pointerType:'pen',buttons:1,pressure:.5});assert.equal(c.firstComponentHover.innerHTML,'');c.refreshFirstComponentHover();assert.equal(c.firstComponentHover.innerHTML,'','contact clears the retained hover point');
});
