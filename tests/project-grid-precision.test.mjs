import test from 'node:test';
import assert from 'node:assert/strict';
import {projectGrid,setProjectGrid,validateProjectGrid,snappedGridDelta,sceneLength,setProjectUnit} from '../src/project-units.js';
import {createViewportGrid,setViewportGridSpacing,fitViewportGrid} from '../src/viewport-grid.js';
import {encodeBoxlabScene,decodeBoxlabScene} from '../src/boxlab-project-codec.js';
import {EditableMesh} from '../src/mesh.js';
import {Mesh,PlaneGeometry,MeshBasicMaterial,Vector3} from 'three';
test('grid preferences opt-in, symmetrical negative increments, exact physical unit presentation',()=>{
 assert.deepEqual(projectGrid(),{step:.1,snap:false});
 assert.equal(snappedGridDelta(.13),null);
 setProjectUnit('mm');setProjectGrid({step:sceneLength(125),snap:true});
 assert.deepEqual(projectGrid(),{step:.125,snap:true});
 for(const [raw,expected] of [[.18,.125],[.2,.25],[-.18,-.125],[-.2,-.25],[.0625,.125],[-.0625,-.125],[.01,0]])assert.equal(snappedGridDelta(raw),expected);
 assert.equal(snappedGridDelta(NaN),null);
 for(const invalid of [null,{}, {step:0,snap:true},{step:NaN,snap:false},{step:.00001,snap:false},{step:1,snap:1},{step:2,snap:true,unknown:1}])assert.throws(()=>validateProjectGrid(invalid),/Invalid project grid precision/);
 setProjectUnit('model');setProjectGrid();
});
test('grid geometry retains exact world alignment, visual-only line budget and deterministic spacing',()=>{
 const grid=createViewportGrid();setViewportGridSpacing(grid,.25);
 const positions=grid.geometry.getAttribute('position');
 assert.equal(positions.count,49*4);assert.equal(grid.geometry.userData.minor,.25);
 const floor=new Mesh(new PlaneGeometry(1,1),new MeshBasicMaterial());floor.rotation.x=-Math.PI/2;floor.position.set(2.35,-.5,-1.27);floor.scale.set(45,34,1);
 fitViewportGrid(grid,floor,.25);
 const p=grid.geometry.getAttribute('position');for(let i=0;i<p.count;i+=2){const a=new Vector3().fromBufferAttribute(p,i).add(grid.position),b=new Vector3().fromBufferAttribute(p,i+1).add(grid.position),fixed=Math.abs(a.x-b.x)<1e-5?a.x:a.z;assert(Math.abs(fixed/.25-Math.round(fixed/.25))<1e-4);}
 fitViewportGrid(grid,floor,.001);assert(grid.geometry.getAttribute('position').count<=4804);
 assert.equal(grid.geometry.userData.minor,.1);assert.equal(grid.geometry.userData.major,1);
 const same=grid.geometry;fitViewportGrid(grid,floor,.001);assert.equal(grid.geometry,same);
 grid.geometry.dispose();grid.material.dispose();floor.geometry.dispose();floor.material.dispose();
});
test('grid precision native files opt in; legacy and original geometry unchanged',()=>{
 const original={objects:[{id:1,name:'Cube',kind:'editable',mesh:EditableMesh.cube(1),settings:{}}],activeId:1,selected:[1]};
 const codec=data=>decodeBoxlabScene(data,(v,f,c,g)=>new EditableMesh(v,f,c,g));
 const legacy=encodeBoxlabScene(original);
 assert(!Object.hasOwn(legacy,'gridPrecision'));assert.deepEqual(encodeBoxlabScene(codec(legacy)),legacy);
 const changed=encodeBoxlabScene({...original,lengthUnit:'mm',gridPrecision:{step:.125,snap:true}});
 assert.deepEqual(changed.objects,legacy.objects);assert.deepEqual(encodeBoxlabScene(codec(changed)),changed);
 assert.throws(()=>codec({...legacy,gridPrecision:{step:0,snap:true}}),/Invalid project grid precision/);
});
