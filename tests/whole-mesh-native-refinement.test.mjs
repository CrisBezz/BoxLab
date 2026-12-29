import test from 'node:test';
import assert from 'node:assert/strict';
import {makeNativeRefinePractice} from '../scripts/whole-mesh-native-practice.mjs';
import {EditableMesh} from '../src/mesh.js';
import {encodeBoxlabScene,decodeBoxlabScene} from '../src/boxlab-project-codec.js';
import {meshTopologySignature} from '../src/mesh-topology-signature.js';
import {paintTargetKey,paintTargetDigest} from '../src/paint-target.js';
import {meshRefinementBlock,createRefinementCache,refineMeshForModifiers,nativeRefinementStackBlock} from '../src/whole-mesh-refine.js';
import {resolveExportMesh} from '../src/scene-obj-export-core.js';
import {baseShearBlock} from '../src/base-shear-core.js';
const decode=data=>decodeBoxlabScene(data,(...args)=>new EditableMesh(...args));
const owner={topologySignature:meshTopologySignature};
test('native UV and layered/base colour/roughness/metalness/opacity retain exact bindings after position-only refinement',async()=>{
 const project=await makeNativeRefinePractice(),scene=decode(project),o=scene.objects[0],m=o.mesh;
 assert.equal(meshRefinementBlock(o,m),'');
 const settings={meshRelax:170,meshSmooth:130},cache=createRefinementCache();
 const next=cache(m,o,settings),plain=refineMeshForModifiers(m,{kind:'editable'},settings);
 assert.notEqual(next,m);assert.deepEqual(next.vertices,plain.vertices);assert.deepEqual(next.faces,m.faces);assert.deepEqual(next.faceGroups,m.faceGroups);assert.deepEqual(next.creases,m.creases);
 assert.deepEqual(cache(m,o,{meshSmooth:0}),m);
 assert.equal(paintTargetKey(o,next,owner),paintTargetKey(o,m,owner));
 assert.equal(await paintTargetDigest(paintTargetKey(o,next,owner)),o.colourPaint.binding);
 // Geometry export's existing prepared maps are stripped only from the
 // export-local object, never from the live native project.
 const exported=resolveExportMesh({...o,settings,colourPaint:null,roughnessPaint:null,metalnessPaint:null,opacityPaint:null});
 assert.deepEqual(exported.vertices,next.vertices);assert.deepEqual(exported.faces,next.faces);
 const baked=encodeBoxlabScene({...scene,objects:[{...o,mesh:next}]});
 assert.deepEqual({...baked,objects:[{...baked.objects[0],mesh:project.objects[0].mesh}]},project);
 assert.deepEqual(encodeBoxlabScene(scene),project);
 assert.ok(baseShearBlock(o,m),'unrelated mapped deformation guards retain existing scope');
});
test('native UV alone works; stale/incomplete/out-of-range paint, imported and live topology modifiers refuse',async()=>{
 const o=decode(await makeNativeRefinePractice({paint:false})).objects[0],m=o.mesh,p=o.glbPassthrough;
 assert.equal(meshRefinementBlock(o,m),'');assert.notEqual(refineMeshForModifiers(m,o,{meshSmooth:80}),m);
 for(const payload of [{...p,uvTopologySignature:'stale'},{...p,uvCorners:p.uvCorners.slice(1)},{...p,source:'glb'},{...p,images:[]}]){
  assert.ok(meshRefinementBlock({...o,glbPassthrough:payload},m));
 }
 for(const settings of [{meshSmooth:80,subd:true},{meshSmooth:80,mirror:{x:true}}]){
  assert.match(meshRefinementBlock(o,m,{settings}),/Turn off Mirror/);assert.equal(refineMeshForModifiers(m,o,settings),m);assert.ok(nativeRefinementStackBlock(o,settings));
 }
 assert.ok(meshRefinementBlock({...o,normalPaint:{}},m));
 assert.ok(meshRefinementBlock({...o,colourPaint:{}},m));
});
