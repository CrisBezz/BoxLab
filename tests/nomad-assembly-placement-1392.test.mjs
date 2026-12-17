import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {EditableMesh} from '../src/mesh.js';
import {meshTopologySignature} from '../src/mesh-topology-signature.js';
import {buildNomadProject} from '../src/nomad-export-core.js';
import {buildNomadProjectWithMaps} from '../src/nomad-packed-maps.js';
import {parseNomadMeshes} from '../src/nomad-import-core.js';

const template=fs.readFileSync(new URL('../src/templates/nomad-tube.nom',import.meta.url));
const fit={center:[8,-3,2],scale:.25};
function part(name,x,nomadFit,settings={}){
 const mesh=EditableMesh.cube(.5);
 mesh.vertices.forEach(v=>v.x+=x);
 return {name,mesh,settings,...(nomadFit&&{glbPassthrough:{version:1,source:'nomad',uvTopologySignature:meshTopologySignature(mesh),uvCorners:mesh.faces.map(()=>null),nomadMaterial:{color:[.9,.2,.1],textures:{}},images:[],nomadImportFit:structuredClone(nomadFit)}})};
}
function check(result,objects,fit){
 const decoded=parseNomadMeshes(result.bytes).meshes;
 assert.deepEqual(decoded.map(o=>o.name),objects.map(o=>o.name));
 for(let i=0;i<objects.length;i++){
  assert.deepEqual(decoded[i].mesh.faces,objects[i].mesh.faces);
  for(let j=0;j<objects[i].mesh.vertices.length;j++){
   const expected=objects[i].mesh.vertices[j].toArray().map((v,k)=>Math.fround(fit?v/fit.scale+fit.center[k]:v));
   assert.deepEqual(decoded[i].mesh.vertices[j].toArray(),expected,objects[i].name+' vertex '+j);
  }
 }
 return decoded;
}
test('1392 native and material-less parts share the source fit of the NOM assembly',()=>{
 const red=part('Housing',0,fit),bracket=part('Bracket',1),plate=part('Mounting plate',-1),hidden={...part('Hidden',3,{center:[100,0,0],scale:.5}),visible:false};
 const objects=[plate,red,bracket],before=JSON.stringify(objects);
 const decoded=check(buildNomadProject([...objects,hidden],template),objects,fit);
 assert.deepEqual(decoded[1].glbPassthrough.nomadMaterial.color,[.9,.2,.1]);
 assert.equal(JSON.stringify(objects),before);
});
test('1392 two different NOM imports retain current BoxLab spacing instead of independently recentering',()=>{
 const objects=[part('Housing',-1,fit),part('Bracket',1,{center:[-9,0,0],scale:.5}),part('Plate',2)];
 const r=buildNomadProject(objects,template);
 check(r,objects);
 assert.equal(r.mixedSourcePlacement,true);
});
test('1392 export-only UV fallback cannot discard or change the common origin',async()=>{
 const red=part('Housing',0,fit),bracket=part('Bracket',1);
 red.glbPassthrough.uvCorners[0]=[[0,0],[1,0],[1,1],[0,1]];
 red.glbPassthrough.uvTopologySignature='stale';
 const pending=buildNomadProjectWithMaps([red,bracket],template,{allowGeometryFallback:true,topologySignature:meshTopologySignature});
 red.glbPassthrough.nomadImportFit.scale=.5;
 const r=await pending;
 assert.equal(r.warnings.length,1);assert.equal(r.uvObjects,0);
 check(r,[red,bracket],fit);
 assert.equal(red.glbPassthrough.uvTopologySignature,'stale');
});
