import test from 'node:test';
import assert from 'node:assert/strict';
import {EditableMesh} from '../src/mesh.js';
import {createFacegroupStroke} from '../src/facegroup-stroke.js';
import {applyFaceGroupColours} from '../src/facegroup-colours-core.js';

test('live paint and erase use the exact final palette without touching source mesh or history before lift',()=>{
 const mesh=EditableMesh.cube(1);mesh.faceGroups[2]='Glass';mesh.faceGroups[4]='Brick';
 const object={id:'cube',mesh};const saved=[];let previews=0;
 const ctx={mesh,controls:{enabled:true},look:'facegroups',selection:{mode:()=> 'face'},
  manager:{activeId:object.id,objects:[object],replaceActiveMesh(next){object.mesh=next;ctx.mesh=next;return true;}},
  history:{capture:()=>object.mesh.clone(),checkpointSnapshot(s){saved.push(s);}}};
 const colours=m=>{
  const geometry=m.triangulatedGeometry();assert.equal(applyFaceGroupColours(geometry,m).ok,true);
  return [...geometry.getAttribute('color').array];
 };
 const brush=createFacegroupStroke({context:()=>ctx,onPreview:()=>previews++});
 brush.arm('Glass');assert.equal(brush.begin(3,0),true);brush.add(3,1);brush.add(3,1);
 const view=brush.previewMesh(mesh,object.id);
 assert.equal(brush.previewMesh(mesh,'stale'),mesh);
 assert.deepEqual(view.faceGroups,['Glass','Glass','Glass',null,'Brick',null]);
 assert.notDeepEqual(colours(view),colours(mesh));assert.deepEqual(mesh.faceGroups,[null,null,'Glass',null,'Brick',null]);
 assert.equal(previews,2);assert.equal(saved.length,0);
 brush.finish(3);assert.deepEqual(colours(object.mesh),colours(view));assert.equal(saved.length,1);
 brush.arm(null);brush.begin(4,0);
 assert.equal(brush.previewMesh(object.mesh,object.id).faceGroups[0],null);
 brush.cancel();assert.equal(brush.previewMesh(object.mesh,object.id),object.mesh);assert.equal(object.mesh.faceGroups[0],'Glass');
 assert.equal(saved.length,1);assert.equal(ctx.controls.enabled,true);
});
