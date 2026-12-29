import {sceneLength,lengthUnitLabel} from '../src/project-units.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import * as THREE from 'three';
import {EditableMesh} from '../src/mesh.js';
import {History} from '../src/history.js';
import {parseTransformExpression} from '../src/transform-expression.js';
import {measureBaseSelection,factorForAxisSize} from '../src/gizmo-dimensions.js';

test('base dimensions distinguish axis spans from diagonal distance, with no source changes',()=>{
 const points=[{x:2,y:-1,z:9},{x:-1,y:3,z:9},{x:10,y:-15,z:1}];
 assert.deepEqual(measureBaseSelection(points,[0,1],true),{spans:[3,4,0],length:5});
 assert.deepEqual(measureBaseSelection(points,[2,0,1]),{spans:[11,18,8],length:null});
 assert.equal(measureBaseSelection(points,[]),null);
 assert.equal(measureBaseSelection(points,[0,7]),null);
 assert.deepEqual(points,[{x:2,y:-1,z:9},{x:-1,y:3,z:9},{x:10,y:-15,z:1}]);
 assert.equal(factorForAxisSize({spans:[3,4,0]},'x',6),2);
 for(const value of [0,-2,Infinity,1e30])assert.equal(factorForAxisSize({spans:[3,4,0]},'x',value),null);
 assert.equal(factorForAxisSize({spans:[3,4,0]},'z',6),null);
});

const src=name=>fs.readFileSync(new URL('../src/'+name,import.meta.url),'utf8');
const extract=(text,a,b)=>text.slice(text.indexOf(a),text.indexOf(b,text.indexOf(a)));
test('actual exact owners resize one world dimension, protect invalid/unchanged targets, and Undo once',()=>{
 const main=src('total-gizmo.js'),upgrade=src('transform-upgrade.js');
 const mesh=EditableMesh.cube(2),before=mesh.clone(),history=new History(),controls={};
 const input={value:'2-2',setAttribute(k,v){this[k]=v;},removeAttribute(k){delete this[k];}};
 const o={id:4,kind:'editable'};let mode='object',local=null,multi=false,hidden=false;
 const probe=vm.createContext({THREE,parseTransformExpression,sceneLength,lengthUnitLabel,measureBaseSelection,factorForAxisSize,
 state:()=>({mesh}),mode:()=>mode,currentMode:()=>mode,componentVertexIndices:()=>mesh.vertices.map((_,i)=>i),
 multiObjectTransformActive:()=>multi,selected:()=>[],tool:()=>'scale',explicitAxis:()=>null,directFaceToolActive:()=>false,
 render(){},status:{},valueInput:{value:''},lastSpec:{tool:'scale',constraint:'x'},floatInput:input,floatTitle:()=>'Scale X',
 __boxlabHistory:history,__boxlabObjectManager:{activeObject:()=>o},__boxlabLocalPivot:{frame:()=>local},
 sizeMode:true,sizeObjectId:4,document:{querySelector:q=>controls[q]||null},hideFloatInput:()=>hidden=true});
 vm.runInContext(extract(main,'function canMeasure(){','function measureNumber(')+
 extract(main,'function commitFloatInput(){','for(const el of [floatPalette')+
 extract(upgrade,'function axisVector(','function explicitAxis(')+extract(upgrade,'function selectionVertices(','function screenPoint(')+
 extract(upgrade,'function applyExactTransform(','function applyNumeric('),probe);
 probe.__boxlabTransformUpgrade={applyExact:probe.applyExactTransform};
 for(const v of ['1/0','-2','2-2']){
  input.value=v;probe.commitFloatInput();assert.equal(input['aria-invalid'],'true');assert(!hidden);assert.deepEqual(mesh,before);
 }
 input.value='2';probe.commitFloatInput();assert.equal(history.undoStack.length,0);assert(hidden);hidden=false;
 input.value='3*2';
 for(const reject of [
  ()=>{o.sourceId=7;return()=>delete o.sourceId;},
  ()=>{controls['#subdToggle:checked,[data-mirror-axis]:checked']={};return()=>delete controls['#subdToggle:checked,[data-mirror-axis]:checked'];},
  ()=>{local={};return()=>{local=null;};},
  ()=>{multi=true;return()=>{multi=false;};},
  ()=>{o.id=5;return()=>{o.id=4;};},
  ()=>{mode='edge';return()=>{mode='object';};}
 ]){
  const reset=reject();probe.commitFloatInput();assert(!hidden);assert.equal(history.undoStack.length,0);reset();
 }
 probe.commitFloatInput();
 assert(hidden);assert.equal(history.undoStack.length,1);
 assert.deepEqual(probe.baseMeasure().spans,[6,2,2]);assert.deepEqual(history.undo(mesh),before);
});
