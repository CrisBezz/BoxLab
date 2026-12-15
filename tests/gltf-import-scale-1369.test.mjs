import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as THREE from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {glbOwnerRuntime} from './helpers/glb-owner-runtime.mjs';
globalThis.ProgressEvent??=class ProgressEvent{};
const sample=fs.readFileSync(new URL('./fixtures/twin-pads-1369.gltf',import.meta.url),'utf8');
const near=(have,want)=>assert.ok(Math.abs(have-want)<1e-6,`expected ${want}, got ${have}`);
function bounds(meshes){return new THREE.Box3().setFromPoints(meshes.flatMap(m=>m.mesh.vertices));}
async function load(keep,{split=false,reference=false,multiplier=1}={}){
 const r=glbOwnerRuntime(),{scene}=await new GLTFLoader().parseAsync(sample,'');
 scene.scale.setScalar(multiplier);
 const entries=r.c.importedMeshes(scene,{splitByGroups:split});
 r.c.importKind=reference?'reference':'editable';
 return {r,entries,add:()=>r.c.addImported(entries,'Twin pads',{reconstructQuads:true,format:'GLTF',keepSourceScale:keep})};
}
test('GLTF keeps assembly scale, shared centre, spacing and prepared topology',async()=>{
 const a=await load(false),b=await load(true);
 a.add();b.add();
 assert.equal(a.r.added.length,2);assert.equal(b.r.added.length,2);
 const kept=bounds(b.r.added),size=kept.getSize(new THREE.Vector3());
 near(size.x,.12);near(size.y,.008);near(size.z,.08);
 near(kept.getCenter(new THREE.Vector3()).length(),0);
 near(bounds(a.r.added).getSize(new THREE.Vector3()).x,2);
 near(bounds(b.r.added.slice(1)).getCenter(new THREE.Vector3()).x-bounds(b.r.added.slice(0,1)).getCenter(new THREE.Vector3()).x,.08);
 for(let i=0;i<2;i++)assert.equal(JSON.stringify(b.r.added[i].mesh.faces),JSON.stringify(a.r.added[i].mesh.faces));
 assert.match(b.r.status(),/120 × 8 × 80 mm → BoxLab 0.12 × 0.008 × 0.08 units/);
 const exported=await b.r.build(b.r.added);
 const scene=await b.r.decode(exported.buffer);
 const after=new THREE.Box3().setFromObject(scene);
 near(after.getSize(new THREE.Vector3()).x,.12);
 near(after.getCenter(new THREE.Vector3()).length(),0);
});
test('Keep source scale uses the same shared bounds for locked references and Split groups',async()=>{
 for(const options of [{reference:true},{split:true}]){
  const {r,add}=await load(true,options);add();
  near(bounds(r.added).getSize(new THREE.Vector3()).x,.12);
  near(bounds(r.added).getCenter(new THREE.Vector3()).length(),0);
  assert(r.added.every(o=>o.locked===!!options.reference&&o.kind===(options.reference?'reference':'editable')));
 }
});
test('Keep mode rejects out-of-range geometry before adding objects; Fit remains available',async()=>{
 for(const multiplier of [1e-3,1e4]){
  const a=await load(true,{multiplier});
  assert.throws(a.add,/1 mm to 100 m/);assert.equal(a.r.added.length,0);
  const b=await load(false,{multiplier});b.add();near(bounds(b.r.added).getSize(new THREE.Vector3()).x,2);
 }
});
test('restoring GLTF scale also restores normalized positional morph deltas',async()=>{
 const {r,entries,add}=await load(true);
 entries[0].morphTargets=[{position:entries[0].mesh.faces.map(f=>f.map(()=>[.005,0,0]))}];
 entries[0].glbPassthrough={};
 add();
 const result=r.added[0].glbPassthrough;
 assert.equal(result.boxlabImportFit.scale,1);
 assert(result.morphTargets[0].position.flat().every(d=>Math.abs(d[0]-.005)<1e-9));
});
