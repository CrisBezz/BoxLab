import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {EditableMesh} from '../src/mesh.js';
import {readNomadProject} from '../src/nomad-export-core.js';
import {buildNomadProjectWithMaps} from '../src/nomad-packed-maps.js';
const template=fs.readFileSync(new URL('../src/templates/nomad-tube.nom',import.meta.url));
const gltf=JSON.parse(fs.readFileSync(new URL('./fixtures/patterned-pane-1404.gltf',import.meta.url)));
const image=new Uint8Array(Buffer.from(gltf.images[0].uri.split(',')[1],'base64'));
function fixture(){
 const mesh=EditableMesh.cube(1);
 return {name:'Patterned pane',mesh,settings:{},glbPassthrough:{source:'glb',version:1,materialIndices:[0],faceMaterialIndices:mesh.faces.map(()=>0),materials:structuredClone(gltf.materials),textures:[{source:0}],images:[{definition:{name:'Window stripes.png',mimeType:'image/png'},data:image}],uvTopologySignature:'match',uvCorners:mesh.faces.map(()=>[[0,0],[1,0],[1,1],[0,1]])}};
}
const options={allowGeometryFallback:true,topologySignature:()=> 'match'};
test('1403 PNG BLEND keeps independent alpha texels, constant opacity, tint and valid UVs in native NOM',async()=>{
 const o=fixture(),before=JSON.stringify(o),out=await buildNomadProjectWithMaps([o],template,options),{json,bin}=readNomadProject(out.bytes);
 assert.equal(out.blendedColourObjects,1);assert.equal(out.blendedSolidObjects,0);assert.equal(out.colourTextureObjects,1);
 assert.equal(out.uvObjects,1);assert.deepEqual(out.warnings,[]);
 const m=json.materials[json.meshes[0].material],img=json.images[m.textures.color.index];
 assert.deepEqual([m.material_type,m.opacity,m.use_color_opacity,m.factorOpacity,m.two_sided],['blending',.75,1,1,1]);
 assert.deepEqual(m.factorColor,[.82,.95,1]);assert.equal(m.roughness,.27);assert.equal(m.metalness,.05);
 assert.deepEqual(Object.keys(m.textures),['color']);assert.deepEqual(bin.subarray(img.offset,img.offset+img.length),image);
 assert.equal(JSON.stringify(o),before);
});
test('1404 GLB textured transparency guard refuses stale or missing UVs and unsupported variants without scene edits',async()=>{
 for(const [patch,message] of [
  [p=>p.uvTopologySignature='stale',/Patterned pane.*UVs no longer match.*GLB/],
  [p=>p.uvCorners=null,/Patterned pane.*texture maps have no matching UV.*GLB/],
  [p=>p.uvCorners[0]=null,/Patterned pane.*UV channel is incomplete.*GLB/],
  [p=>{p.materials[0].alphaMode='MASK';},/opaque embedded.*GLB/],
  [p=>{p.materials[0].extensions={KHR_materials_transmission:{transmissionFactor:1}};},/GLB/],
  [p=>{p.materials[0].pbrMetallicRoughness.baseColorTexture.texCoord=1;},/GLB/],
  [p=>{p.faceMaterialIndices[0]=-1;},/GLB/],
  [p=>{p.materials[0].normalTexture={index:0};},/GLB/],
  [p=>{p.vertexColorCorners=[[[1,1,1,.2]]];},/GLB/],
 ]){
  const o=fixture();patch(o.glbPassthrough);const before=JSON.stringify(o);
  await assert.rejects(buildNomadProjectWithMaps([o],template,options),message);assert.equal(JSON.stringify(o),before);
 }
});
test('1404 re-imported native untextured blending retains its finish when UVs have to be omitted',async()=>{
 const o=fixture(),p=o.glbPassthrough;
 o.glbPassthrough={source:'nomad',version:1,uvTopologySignature:'stale',uvCorners:p.uvCorners,images:[],nomadMaterial:{material_type:'blending',opacity:.33,factorOpacity:1,use_color_opacity:0,color:[.1,.3,.8],roughness:.4,metalness:.05,two_sided:1,textures:{}}};
 const before=JSON.stringify(o),out=await buildNomadProjectWithMaps([o],template,options),{json}=readNomadProject(out.bytes);
 assert.equal(out.uvObjects,0);assert.equal(out.blendedSolidObjects,1);assert.match(out.warnings[0],/UVs no longer match/);
 assert.deepEqual(json.materials[json.meshes[0].material],o.glbPassthrough.nomadMaterial);
 assert.equal(JSON.stringify(o),before);
});
test('1404 native re-export refuses to drop an imported alpha PNG when the UVs no longer match',async()=>{
 const o=fixture(),p=o.glbPassthrough;
 o.glbPassthrough={source:'nomad',version:1,uvTopologySignature:'stale',uvCorners:p.uvCorners,images:p.images,nomadMaterial:{material_type:'blending',opacity:.75,factorOpacity:1,use_color_opacity:1,textures:{color:{index:0}}}};
 const before=JSON.stringify(o);
 await assert.rejects(buildNomadProjectWithMaps([o],template,options),/restore matching Base UVs/);
 assert.equal(JSON.stringify(o),before);
});

test('1443/1444 uniform blend returns opaque JPEG or RGB PNG with tint and original bytes',async()=>{
 const {encodeNomadColourPNG}=await import('../src/nomad-scalar-png.js');
 const jpeg=new Uint8Array(Buffer.from(JSON.parse(fs.readFileSync(new URL('./fixtures/studio-jpeg-finish-panels-1426.gltf',import.meta.url))).images[2].uri.split(',')[1],'base64'));
 const rgb=await encodeNomadColourPNG(new Uint8Array(16*16*4).fill(255),16,16);
 for(const [data,mime] of [[jpeg,'image/jpeg'],[rgb,'image/png']]){
  const o=fixture();o.glbPassthrough.images[0]={definition:{mimeType:mime},data};
  const before=JSON.stringify(o),out=await buildNomadProjectWithMaps([o],template,options),{json,bin}=readNomadProject(out.bytes),m=json.materials[json.meshes[0].material],img=json.images[m.textures.color.index];
  assert.deepEqual([m.material_type,m.opacity,m.use_color_opacity,m.factorOpacity,m.two_sided],['blending',.75,0,1,1]);assert.equal(out.blendedSolidObjects,1);
  assert.deepEqual(m.factorColor,[.82,.95,1]);assert.deepEqual(bin.subarray(img.offset,img.offset+img.length),data);assert.equal(JSON.stringify(o),before);
 }
});
test('1445 textured blend retains independent normal, emissive and packed G/B maps and factors',async()=>{
 const {encodeNomadDataPNG,encodeNomadScalarPNG}=await import('../src/nomad-scalar-png.js');
 const o=fixture(),p=o.glbPassthrough,m=p.materials[0],rgba=new Uint8Array(16*16*4).fill(255);
 for(let i=0;i<rgba.length;i+=4){rgba[i+1]=40;rgba[i+2]=230;}
 const map=await encodeNomadDataPNG(rgba,16,16);p.images.push({definition:{mimeType:'image/png'},data:map});p.textures.push({source:1});m.normalTexture={index:1,scale:.6};m.emissiveTexture={index:1};m.emissiveFactor=[.1,.3,.7];m.pbrMetallicRoughness.metallicRoughnessTexture={index:1};
 const before=JSON.stringify(o),r=await buildNomadProjectWithMaps([o],template,options,async()=>({roughness:{choice:{mime:'image/png',data:await encodeNomadScalarPNG(rgba,16,16,1)}},metalness:{choice:{mime:'image/png',data:await encodeNomadScalarPNG(rgba,16,16,2)}}})),{json}=readNomadProject(r.bytes),n=json.materials[json.meshes[0].material];
 assert.equal(n.material_type,'blending');assert.equal(n.opacity,.75);assert.equal(n.use_color_opacity,1);assert.equal(n.factorNormal,.6);assert.deepEqual(n.factorEmissive,[.1,.3,.7]);assert.equal(n.factorRoughness,.27);assert.equal(n.factorMetalness,.05);assert.deepEqual(Object.keys(n.textures).sort(),['color','emissive','metalness','normal','roughness']);assert.equal(JSON.stringify(o),before);
 m.normalTexture.texCoord=1;await assert.rejects(buildNomadProjectWithMaps([o],template,options),/UV0/);
});
test('1446 native uniform mapped glass with stale UVs refuses instead of exporting opaque fallback',async()=>{
 const o=fixture(),p=o.glbPassthrough;o.glbPassthrough={source:'nomad',version:1,uvTopologySignature:'stale',uvCorners:p.uvCorners,images:p.images,nomadMaterial:{material_type:'blending',opacity:.65,factorOpacity:1,use_color_opacity:0,textures:{color:{index:0}}}};
 const before=JSON.stringify(o);await assert.rejects(buildNomadProjectWithMaps([o],template,options),/restore matching Base UVs/);assert.equal(JSON.stringify(o),before);
});
test('1444 RGB PNG with tRNS refuses rather than treating authored alpha as uniform',async()=>{
 const {encodeNomadColourPNG}=await import('../src/nomad-scalar-png.js');const {crc}=await import('./helpers/png-inspect.mjs');
 const rgb=await encodeNomadColourPNG(new Uint8Array(16*16*4).fill(255),16,16),chunk=Buffer.alloc(18);chunk.writeUInt32BE(6);chunk.write('tRNS',4);chunk.writeUInt32BE(crc(chunk.subarray(4,14)),14);
 const data=new Uint8Array(Buffer.concat([rgb.subarray(0,33),chunk,rgb.subarray(33)])),o=fixture();o.glbPassthrough.images[0].data=data;
 await assert.rejects(buildNomadProjectWithMaps([o],template,options),/GLB/);
});
