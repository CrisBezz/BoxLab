import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {EditableMesh} from '../src/mesh.js';
import {readNomadProject} from '../src/nomad-export-core.js';
import {buildNomadProjectWithMaps} from '../src/nomad-packed-maps.js';
const template=fs.readFileSync(new URL('../src/templates/nomad-tube.nom',import.meta.url));
const common=(mesh)=>({version:1,uvCorners:mesh.faces.map(f=>f.map((_,i)=>[i%2,Math.floor(i/2)])),uvTopologySignature:'stale'});
test('1394 stale-UV fallback retains independently supported GLB and NOM solid materials; plain fallback unchanged',async()=>{
 const a=EditableMesh.cube(1),b=EditableMesh.cube(1),c=EditableMesh.cube(1);
 const p=[{name:'GLB bracket',mesh:a,settings:{},glbPassthrough:{...common(a),source:'glb',materialIndices:[0],materials:[{pbrMetallicRoughness:{baseColorFactor:[.3,.52,.22,1]}}]}},
 {name:'NOM bolt',mesh:b,settings:{},glbPassthrough:{...common(b),source:'nomad',images:[],nomadMaterial:{color:[.7,.2,.1],roughness:.21,textures:{}}}},
 {name:'Plain',mesh:c,settings:{},glbPassthrough:common(c)}];
 const before=JSON.stringify(p),o=await buildNomadProjectWithMaps(p,template,{allowGeometryFallback:true,topologySignature:()=> 'updated'}),{json}=readNomadProject(o.bytes);
 assert.equal(o.warnings.length,3);assert.equal(o.uvObjects,0);assert.equal(o.colourTextureObjects,0);
 assert.deepEqual(json.materials[json.meshes[0].material].color,[.3,.52,.22]);
 const nom=json.materials[json.meshes[1].material];assert.deepEqual(nom.color,[.7,.2,.1]);assert.equal(nom.roughness,.21);
 assert.equal(JSON.stringify(p),before);
});
