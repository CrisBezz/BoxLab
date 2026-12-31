import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as THREE from 'three';
import {EditableMesh} from '../src/mesh.js';
import {collectTubeEdges,tubeNetworkRecipe,parseNativePreset,recipeMesh,nativePrimitiveRecipe,nativePlacement,TUBE_PRESETS,PRIMITIVE_PRESETS,validateNativeNomadRecipe} from '../src/native-nomad-primitive.js';
import {readNomadProject,buildNomadProject} from '../src/nomad-export-core.js';
import {parseNomadMeshes} from '../src/nomad-import-core.js';
import {encodeBoxlabScene,decodeBoxlabScene} from '../src/boxlab-project-codec.js';
const donor=p=>parseNativePreset(fs.readFileSync(new URL('../src/templates/live-nomad/'+p+'.nom',import.meta.url)),p);
const template=fs.readFileSync(new URL('../src/templates/nomad-tube.nom',import.meta.url));
const cube=EditableMesh.cube();
const object=(mesh,recipe)=>({id:1,name:'Network',mesh,nativeNomadRecipe:recipe,visible:true,settings:{mirror:{x:false,y:false,z:false}}});
test('native cube edge scopes and exact endpoints, cap-preserving cached geometry across all seven donor presets',()=>{
 const edges=collectTubeEdges(cube);assert.equal(edges.length,12);
 assert.equal(collectTubeEdges(cube,{scope:'sharp',sharp:60}).length,12);
 assert.equal(collectTubeEdges(cube,{scope:'selected',selected:[1,3,3]}).length,2);
 assert.throws(()=>collectTubeEdges(cube,{scope:'boundary'}),/No eligible/);
 assert.throws(()=>collectTubeEdges(cube,{minLength:100}),/No eligible/);
 for(const preset of TUBE_PRESETS){
  const d=donor(preset),r=tubeNetworkRecipe(edges,{preset,diameter:.2}),m=recipeMesh(r,d);
  assert.equal(m.vertices.length,12*d.mesh.count_vertex);assert.equal(m.faces.length,12*d.mesh.count_face);assert.ok(d.mesh.config_tube.cap_start&&d.mesh.config_tube.cap_end);
  for(let i=0;i<edges.length;i++){const mat=new THREE.Matrix4().fromArray(r.matrices[i]);for(const [j,y] of [-.5,.5].entries())assert.ok(new THREE.Vector3(0,y,0).applyMatrix4(mat).distanceTo(edges[i][j])<1e-9);}
  assert.equal(nativePlacement(object(m,r),d).length,12);
 }
});
test('mixed ordinary polygon plus shared native Tube master and three native primitive caches, independently imported exact',()=>{
 const presets=new Map([...['tube',...PRIMITIVE_PRESETS]].map(p=>[p,donor(p)]));
 const r=tubeNetworkRecipe(collectTubeEdges(cube),{diameter:.12}),network=object(recipeMesh(r,presets.get('tube')),r);
 const others=PRIMITIVE_PRESETS.map((p,i)=>{const r=nativePrimitiveRecipe(p,.5,[3+i*3,0,0]);return {...object(recipeMesh(r,presets.get(p)),r),id:i+2,name:p};});
 const result=buildNomadProject([{mesh:cube,name:'Base'},network,...others],template,{nativePresets:presets}),parsed=readNomadProject(result.bytes);
 assert.equal(result.livePrimitiveNodes,15);assert.equal(result.count,5);assert.deepEqual(parsed.json.meshes.map(m=>m.mesh_type),[undefined,'tube','box','cylinder','torus']);
 assert.equal(parsed.json.scene[0].children.filter(n=>n.mesh===1).length,12);assert.deepEqual(parsed.json.meshes[1].config_tube,presets.get('tube').mesh.config_tube);
 const imported=parseNomadMeshes(result.bytes).meshes;assert.equal(imported.length,16);
 const expected=[network,...others].flatMap(o=>o.mesh.vertices),actual=imported.slice(1).flatMap(o=>o.mesh.vertices);assert.equal(actual.length,expected.length);
 assert.ok(actual.every((v,i)=>v.distanceTo(expected[i])<1e-6));
 if(process.env.NATIVE_NOMAD_FIXTURE)fs.writeFileSync(process.env.NATIVE_NOMAD_FIXTURE,result.bytes);
});
test('native recipe survives Save/Open; rigid placement retained; edited polygon and painted/modifier fallbacks explicit',()=>{
 const d=donor('tube'),r=tubeNetworkRecipe(collectTubeEdges(cube,{scope:'selected',selected:[0,3]})),o=object(recipeMesh(r,d),r);
 const saved=encodeBoxlabScene({objects:[o],activeId:1,selected:[1],groups:{names:[],collapsed:[]}});
 const restored=decodeBoxlabScene(saved,(vs,fs,cs,gs)=>new EditableMesh(vs.map(v=>new THREE.Vector3(...v)),fs,cs,gs)).objects[0];assert.deepEqual(restored.nativeNomadRecipe,r);
 const move=new THREE.Matrix4().makeRotationY(.8).setPosition(1,2,3);restored.mesh.vertices.forEach(v=>v.applyMatrix4(move));const placements=nativePlacement(restored,d);assert.equal(placements.length,2);
 const exports=()=>buildNomadProject([restored],template,{nativePresets:new Map([['tube',d]])});
 assert.equal(exports().livePrimitiveNodes,2);
 restored.mesh.vertices[0].x+=.1;assert.equal(nativePlacement(restored,d),null);const b=exports();assert.deepEqual(b.bakedPrimitiveObjects,['Network']);assert.equal(readNomadProject(b.bytes).json.meshes[0].mesh_type,undefined);
 assert.throws(()=>validateNativeNomadRecipe({...r,matrices:[[1,0,0,0]]}),/Invalid/);
});
test('facegroup boundaries and loose edges use authored edge graph; open region and selected edges non destructive',()=>{
 const m=new EditableMesh([[-1,0,0],[0,0,0],[1,0,0],[-1,1,0],[0,1,0],[1,1,0]].map(v=>new THREE.Vector3(...v)),[[0,1,4,3],[1,2,5,4]],null,['A','B']);
 assert.equal(collectTubeEdges(m,{scope:'facegroup'}).length,1);assert.equal(collectTubeEdges(m,{scope:'boundary'}).length,6);
 const before=m.vertices.map(v=>v.toArray());tubeNetworkRecipe(collectTubeEdges(m));assert.deepEqual(m.vertices.map(v=>v.toArray()),before);
});

test('continuous open Tube derives real cached curved quads and independent cap choice; native config and UVs round-trip',async()=>{
 const {collectTubePath,continuousTubeRecipe,nativeRecipeDonor,recogniseNativeImport}=await import('../src/native-nomad-primitive.js');
 const input=new EditableMesh([[0,0,0],[0,1,0],[1,2,.4],[1,0,0]].map(p=>new THREE.Vector3(...p)),[[0,1,2,3]]);
 const ids=input.edges().map((e,i)=>[e,i]).filter(([e])=>[0,1].includes(Math.min(e.a,e.b))&&Math.abs(e.a-e.b)===1).map(([,i])=>i);
 const points=collectTubePath(input,{scope:'selected',selected:ids}),d=donor('tube-6x12'),r=continuousTubeRecipe(points,{diameter:.12,capStart:false,capEnd:true});
 const m=recipeMesh(r,d),cache=nativeRecipeDonor(r,d);
 assert.equal(cache.mesh.config_tube.curve.points.length,3);assert.deepEqual(cache.mesh.config_tube.curve.points,r.path);
 assert.equal(cache.mesh.config_tube.cap_start,false);assert.equal(cache.mesh.config_tube.cap_end,true);assert.ok(!m.faceGroups.includes('Bottom'));assert.ok(m.faceGroups.includes('Top'));
 assert.equal(m.faces.length,81);assert.equal(m.vertices.length,85);assert.equal(m.faces.filter(f=>f.length===4).length,81);
 assert.equal(cache.cornerUVs.length,m.faces.length);
 const edgeCount=new Map();m.faces.forEach(f=>f.forEach((a,i)=>{const k=m.edgeKey(a,f[(i+1)%f.length]);edgeCount.set(k,(edgeCount.get(k)||0)+1);}));
 assert.equal([...edgeCount.values()].filter(n=>n===1).length,6,'one open six-sided rim');assert([...edgeCount.values()].every(n=>n<=2));
 const mat=new THREE.Matrix4().fromArray(r.matrices[0]);assert(m.vertices.some(v=>v.distanceTo(points.at(-1))<.07));
 const built=buildNomadProject([object(m,r)],template,{nativePresets:new Map([[r.preset,d]])});assert.equal(built.livePrimitiveNodes,1);
 const parsed=readNomadProject(built.bytes);assert.equal(parsed.json.meshes[0].mesh_type,'tube');assert.deepEqual(parsed.json.meshes[0].config_tube,cache.mesh.config_tube);
 const imported=parseNomadMeshes(built.bytes,{nativeCandidates:true}).meshes[0];assert.deepEqual(imported.cornerUVs,cache.cornerUVs);
 const recovered=await recogniseNativeImport(imported,async()=>d);assert.equal(recovered.version,2);assert.deepEqual(recovered.path,r.path);assert(recovered.matrices[0].every((v,i)=>Math.abs(v-r.matrices[0][i])<1e-12));
 imported.nativeNomadRecipe=recovered;assert.equal(nativePlacement(imported,d).length,1);
 const save=encodeBoxlabScene({objects:[{...imported,id:1,settings:{mirror:{x:false,y:false,z:false}}}],activeId:1,selected:[1],groups:{names:[],collapsed:[]}});assert.deepEqual(decodeBoxlabScene(save,(vs,fs,cs,gs)=>new EditableMesh(vs.map(v=>new THREE.Vector3(...v)),fs,cs,gs)).objects[0].nativeNomadRecipe,recovered);
 imported.glbPassthrough.uvCorners[0][0][0]+=.025;assert.equal(nativePlacement(imported,d),null,'edited UVs force polygon fallback');
 assert.throws(()=>recipeMesh(continuousTubeRecipe(points,{diameter:2}),d),/radius/);
 assert.throws(()=>collectTubePath(input),/open/);
 if(process.env.NATIVE_CURVE_NOM)fs.writeFileSync(process.env.NATIVE_CURVE_NOM,built.bytes);
});
test('exact default-material native Box/Cylinder/Torus import reconstitutes recipe; arbitrary material, geometry and config retain polygons',async()=>{
 const {recogniseNativeImport}=await import('../src/native-nomad-primitive.js');
 for(const preset of PRIMITIVE_PRESETS){
  const d=donor(preset),r=nativePrimitiveRecipe(preset,.5,[2,3,4]),o=object(recipeMesh(r,d),r),built=buildNomadProject([o],template,{nativePresets:new Map([[preset,d]])});
  const entry=parseNomadMeshes(built.bytes,{nativeCandidates:true}).meshes[0];const decoded=await recogniseNativeImport(entry,async()=>d);assert.equal(decoded.preset,r.preset);assert(decoded.matrices[0].every((v,i)=>Math.abs(v-r.matrices[0][i])<1e-12));entry.nativeNomadRecipe=decoded;assert(nativePlacement(entry,d));
  entry.mesh.vertices[0].x+=.01;assert.equal(await recogniseNativeImport(entry,async()=>d),null);assert.equal(nativePlacement(entry,d),null);
  entry.mesh.vertices[0].x-=.01;entry.glbPassthrough.nomadMaterial.roughness=.9;assert.equal(await recogniseNativeImport(entry,async()=>d),null);assert.equal(nativePlacement(entry,d),null);
 }
});
