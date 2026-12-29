import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {EditableMesh} from '../src/mesh.js';
import {applyMirror,applyMirrorWithCornerUVs} from '../src/mirror.js';
import {subdivide,subdivideWithCornerUVs} from '../src/subdivision.js';
import {mirrorBaseForUV} from '../src/uv-mirror-preparation.js';
import {subdBaseForUV} from '../src/uv-subd-preparation.js';
import {meshTopologySignature as signature} from '../src/mesh-topology-signature.js';
import {inspectImportedUV} from '../src/imported-uv-inspection.js';
import {encodeBoxlabScene,decodeBoxlabScene} from '../src/boxlab-project-codec.js';
import {buildNomadProject,readNomadProject} from '../src/nomad-export-core.js';
import {glbOwnerRuntime,decodeGLB} from './helpers/glb-owner-runtime.mjs';

const keep={retainNativeUVs:true},share={...keep,shareMirroredUVs:true};
function panel(settings){
 const mesh=new EditableMesh([[0,0,0],[1,0,0],[1,1,0],[0,1,0],[2,0,0],[2,1,0]],[[0,1,2,3],[1,4,5,2]],null,['Panel','Trim']);
 const uvCorners=[[[.05,.05],[.45,.05],[.45,.45],[.05,.45]],[[.55,.55],[.95,.55],[.95,.95],[.55,.95]]];
 return {id:1,name:'Mapped panel',kind:'editable',mesh,settings,glbPassthrough:{version:1,source:'boxlab',uvTopologySignature:signature(mesh),uvCorners}};
}
const geometry=mesh=>({vertices:mesh.vertices.map(v=>v.toArray()),faces:mesh.faces,creases:[...mesh.creases],groups:mesh.faceGroups});
const frozen=o=>JSON.stringify({geometry:geometry(o.mesh),settings:o.settings,payload:o.glbPassthrough});
test('native UV Mirror uses the exact geometry evaluator, winding, seam weld and intentional sharing',()=>{
 const object=panel({mirror:{x:true},subd:false}),before=frozen(object),uv=object.glbPassthrough.uvCorners;
 assert.equal(mirrorBaseForUV(object,object.mesh,signature,keep).ok,false);
 const result=mirrorBaseForUV(object,object.mesh,signature,share);
 assert(result.ok,result.reason);assert.deepEqual(geometry(result.mesh),geometry(applyMirror(object.mesh,object.settings.mirror)));
 assert.equal(result.mesh.faces.length,4);assert.equal(result.mesh.vertices.length,10);
 assert.deepEqual(result.payload.uvCorners,[...uv,[...uv[0]].reverse(),[...uv[1]].reverse()]);
 assert.equal(result.payload.uvTopologySignature,signature(result.mesh));
 assert.equal(inspectImportedUV(result.mesh,result.payload,signature).mappedFaces,4);
 assert.equal(frozen(object),before);
 result.payload.uvCorners[0][0][0]=123;assert.equal(frozen(object),before,'bake candidate must own its corners');
 for(const axes of [{x:true,y:true},{x:true,y:true,z:true}]){
  const o=panel({mirror:axes,subd:false});o.mesh.vertices.forEach(v=>{v.x+=3;v.y+=3;v.z+=3;});
  const m=mirrorBaseForUV(o,o.mesh,signature,share);assert(m.ok,m.reason);
  assert.deepEqual(geometry(m.mesh),geometry(applyMirror(o.mesh,axes)));
  assert.equal(m.payload.uvCorners.length,2*2**Object.values(axes).filter(Boolean).length);
 }
});

test('native UV SubD reuses smooth, Keep Shape and directional corner evaluator without bridging a seam',()=>{
 for(const settings of [{subd:true,subdLevel:2},{subd:true,subdLevel:1,subdFlat:true},{subd:true,subdLevel:1,subdFlat:true,subdAxes:[2,1,0]}]){
  const object=panel(settings),mesh=object.mesh;mesh.creases.set(mesh.edgeKey(0,1),1);
  const before=frozen(object),expected=subdivideWithCornerUVs(mesh,object.glbPassthrough.uvCorners,settings.subdLevel,!!settings.subdFlat,settings.subdAxes);
  const result=subdBaseForUV(object,mesh,signature,keep);assert(result.ok,result.reason);
  assert.deepEqual(geometry(result.mesh),geometry(subdivide(mesh,settings.subdLevel,!!settings.subdFlat,settings.subdAxes)));
  assert.deepEqual(result.payload.uvCorners,expected.cornerUVs);
  assert(result.mesh.creases.size>0);
  const report=inspectImportedUV(result.mesh,result.payload,signature);
  assert.equal(report.islandCount,2);
  assert.equal(report.missingFaces,0);
  assert.equal(frozen(object),before);
 }
 const combined=panel({subd:true,subdLevel:1,mirror:{x:true}}),before=frozen(combined);
 assert.equal(subdBaseForUV(combined,combined.mesh,signature,keep).ok,false);
 const result=subdBaseForUV(combined,combined.mesh,signature,share);assert(result.ok,result.reason);
 assert.deepEqual(geometry(result.mesh),geometry(applyMirror(subdivide(combined.mesh,1),combined.settings.mirror)));
 const split=subdivideWithCornerUVs(combined.mesh,combined.glbPassthrough.uvCorners);
 assert.deepEqual(result.payload.uvCorners,[...split.cornerUVs,...split.cornerUVs.map(face=>[...face].reverse())]);
 assert.equal(frozen(combined),before);
});

test('native UV Mirror dedup refuses conflicting coincident UVs or facegroups and preserves an actual fixed-plane face',()=>{
 const mesh=new EditableMesh([[0,0,0],[0,1,0],[0,1,1],[0,0,1]],[[0,1,2,3]]);
 const uv=[[[0,0],[1,0],[1,1],[0,1]]];
 const fixed=applyMirrorWithCornerUVs(mesh,{x:true},uv);
 assert.equal(fixed.mesh.faces.length,1);assert.deepEqual(fixed.cornerUVs,uv);
 const object=panel({mirror:{y:true}});object.mesh.vertices.forEach(v=>{v.y-=.5;});
 const before=frozen(object),result=mirrorBaseForUV(object,object.mesh,signature,share);
 assert.equal(result.ok,false);assert.match(result.reason,/coincident/);assert.equal(frozen(object),before);
});

test('native UV modifier guards stale, incomplete, extra resources, paint, linked, loose and oversized payloads without mutation',()=>{
 for(const change of [o=>o.glbPassthrough.uvTopologySignature='bad',o=>o.glbPassthrough.uvCorners[1]=null,o=>o.glbPassthrough.uvCorners[1][0][0]=Infinity,o=>o.glbPassthrough.images=[],o=>o.colourPaint={},o=>o.opacityPaint={},o=>o.normalPaint={},o=>{o.mesh.looseVertices=new Set([0])},o=>o.sourceId='linked',o=>o.settings.subdLevel=8]){
  const object=panel({subd:true,subdLevel:1});change(object);const before=frozen(object);
  assert.equal(subdBaseForUV(object,object.mesh,signature,keep).ok,false);
  assert.equal(frozen(object),before);
 }
 const creased=panel({mirror:{x:true}});creased.mesh.creases.set(creased.mesh.edgeKey(0,1),1);
 assert.match(mirrorBaseForUV(creased,creased.mesh,signature,share).reason,/crease/);
});

test('baked native UVs survive the project codec and real NOM/GLB exporters',async()=>{
 const object=panel({subd:true,subdLevel:1,mirror:{x:true}}),result=subdBaseForUV(object,object.mesh,signature,share);assert(result.ok,result.reason);
 const baked={...object,mesh:result.mesh,settings:{subd:false,mirror:{}},glbPassthrough:result.payload};
 const reopened=decodeBoxlabScene(encodeBoxlabScene({objects:[baked],activeId:baked.id}),(...args)=>new EditableMesh(...args)).objects[0];
 assert.deepEqual(reopened.glbPassthrough,result.payload);
 const runtime=glbOwnerRuntime(),glb=await runtime.build([reopened]);assert(glb.verification.pass);
 const decoded=decodeGLB(glb.buffer),{json,bin}=decoded;
 const accessor=id=>{
  const a=json.accessors[id],b=json.bufferViews[a.bufferView],n={SCALAR:1,VEC2:2,VEC3:3}[a.type],types={5126:[4,'getFloat32'],5125:[4,'getUint32'],5123:[2,'getUint16'],5121:[1,'getUint8']},[size,read]=types[a.componentType],view=new DataView(bin.buffer,bin.byteOffset,bin.byteLength);
  return Array.from({length:a.count},(_,i)=>Array.from({length:n},(_,j)=>view[read]((b.byteOffset||0)+(a.byteOffset||0)+i*(b.byteStride||n*size)+j*size,true)));
 };
 let triangles=0;
 for(const prim of json.meshes[0].primitives){
  const pos=accessor(prim.attributes.POSITION),uv=accessor(prim.attributes.TEXCOORD_0),ids=accessor(prim.indices).flat();
  for(let i=0;i<ids.length;i+=3){
   assert(result.mesh.faces.some((face,fi)=>ids.slice(i,i+3).every(at=>face.some((vi,local)=>result.mesh.vertices[vi].toArray().every((v,k)=>Math.fround(v)===pos[at][k])&&result.payload.uvCorners[fi][local].every((v,k)=>Math.fround(v)===uv[at][k])))));
   triangles++;
  }
 }
 assert.equal(triangles,result.mesh.faces.length*2);
 const template=fs.readFileSync(new URL('../src/templates/nomad-tube.nom',import.meta.url));
 const nom=buildNomadProject([reopened],template,{topologySignature:signature});
 const parsed=readNomadProject(nom.bytes);
 assert.equal(parsed.json.meshes.length,1);assert.equal(nom.uvObjects,1);
 const m=parsed.json.meshes[0],field=key=>new DataView(parsed.bin.buffer,parsed.bin.byteOffset+m[key].offset,m[key].length);
 const ids=field('faces_uv'),uv=field('uvs');
 result.payload.uvCorners.forEach((face,fi)=>face.forEach((p,i)=>{
  const ui=ids.getInt32(fi*16+i*4,true);
  p.forEach((v,k)=>assert.equal(uv.getFloat32(ui*8+k*4,true),Math.fround(v)));
 }));
});
