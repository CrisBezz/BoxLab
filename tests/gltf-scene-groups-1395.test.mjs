import test from 'node:test';
import assert from 'node:assert/strict';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {glbOwnerRuntime} from './helpers/glb-owner-runtime.mjs';
import {fixture,container} from './helpers/gltf-assembly-fixture.mjs';
test('1395 actual GLTFLoader: a nested assembly is not one mesh; true sibling primitives still form one object',async()=>{
 const data=fixture();
 data.nodes.push({name:'Hardware assembly',children:[0,1]});data.scenes[0].nodes=[2];
 // Give the bracket two actual primitives but leave the other node independent.
 data.meshes[0].primitives.push({...data.meshes[0].primitives[0],material:1});
 const gltf=await new GLTFLoader().parseAsync(container(data),''),{c}=glbOwnerRuntime();
 const scoped=c.importedMeshes(gltf.scene,{associations:gltf.parser.associations});
 assert.equal(scoped.length,2);
 assert.equal(scoped[0].mesh.faces.length,24);
 assert.equal(scoped[1].mesh.faces.length,12);
 assert.equal(c.importedMeshes(gltf.scene,{associations:gltf.parser.associations,splitByGroups:true}).length,3);
 // An assembler with only single-primitive children used to collapse.
 data.meshes[0].primitives.pop();
 const bare=await new GLTFLoader().parseAsync(container(data),'');
 const entries=c.importedMeshes(bare.scene,{associations:bare.parser.associations});
 assert.equal(entries.length,2);
 assert.deepEqual(Array.from(entries,e=>e.mesh.faces.length),[12,12]);
});
