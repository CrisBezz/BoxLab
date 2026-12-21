import test from 'node:test';import assert from 'node:assert/strict';
import {EditableMesh} from '../src/mesh.js';
import {meshTopologySignature} from '../src/mesh-topology-signature.js';
import {glbOwnerRuntime,decodeGLB} from './helpers/glb-owner-runtime.mjs';
import {createNativeUVCandidate} from '../src/imported-uv-edit.js';
import {prepareAutoUnwrapMesh} from '../src/auto-unwrap-core.js';
import {encodeNomadColourPNG} from '../src/nomad-scalar-png.js';
import {inspectPNG} from './helpers/png-inspect.mjs';
import {embeddedMigrationError,commitEmbeddedAutoUV} from '../src/uv-embedded-migration.js';
import {encodeBoxlabScene,decodeBoxlabScene} from '../src/boxlab-project-codec.js';

const old=[[[.1,.1],[.9,.1],[.9,.9],[.1,.9]]],next={uvCorners:[[[.9,.1],[.9,.9],[.1,.9],[.1,.1]]]};
const rgba=new Uint8Array(16*16*4);for(let y=0;y<16;y++)for(let x=0;x<16;x++){const i=(y*16+x)*4;rgba.set([x*12,y*12,30,255],i);}
const decoded=async bytes=>inspectPNG(bytes).rgba;
async function fixture(source){
 const mesh=new EditableMesh([[0,0,0],[1,0,0],[1,1,0],[0,1,0]],[[0,1,2,3]]),bytes=await encodeNomadColourPNG(rgba,16,16);
 let object;
 if(source==='glb'){
  const runtime=glbOwnerRuntime(),seed={id:1,name:'Textured plane',mesh,settings:{},glbPassthrough:createNativeUVCandidate(mesh,'box')};
  await runtime.import((await runtime.build([seed])).buffer);
  object={...runtime.added[0],id:1,kind:'editable',settings:{}};
  const p=object.glbPassthrough;
  object.glbPassthrough={...p,uvCorners:old,materials:[{name:'Colour',pbrMetallicRoughness:{baseColorTexture:{index:0,texCoord:0},baseColorFactor:[.8,1,1,1]}}],materialIndices:[0],textures:[{source:0}],images:[{definition:{mimeType:'image/png'},data:bytes}]};
  return {object,mesh:object.mesh,owner:runtime.c,runtime,bytes};
 }
 object={id:1,name:'NOM plane',kind:'editable',settings:{},mesh,glbPassthrough:{version:1,source:'nomad',uvTopologySignature:meshTopologySignature(mesh),uvCorners:old,images:[{definition:{type:'image/png',name:'map'},data:bytes}],nomadMaterial:{material_type:'opaque',textures:{color:{index:0,projection:'uv',name:'Colour'}}}}};
 return {object,mesh,owner:glbOwnerRuntime().c,bytes};
}
for(const source of ['glb','nomad'])test(`1299 ${source} one opaque embedded colour PNG follows Auto Unwrap, Undo and project Save/Open`,async()=>{
 const {object,mesh,owner,runtime,bytes}=await fixture(source),input=prepareAutoUnwrapMesh(mesh,owner),before=object.glbPassthrough,geometry=JSON.stringify(mesh);
 assert.equal(embeddedMigrationError(object,mesh,owner.topologySignature),null);
 let checkpoints=0,snapshot;const history={capture:()=>{snapshot=before;return{};},checkpointSnapshot:()=>{checkpoints++;return true;}};
 const r=await commitEmbeddedAutoUV(object,mesh,owner,history,next,input,()=>true,{decode:decoded});assert.equal(r.ok,true,r.reason);assert.equal(checkpoints,1);assert.equal(snapshot,before);assert.equal(JSON.stringify(mesh),geometry);
 assert.equal(before.images[0].data,bytes);assert.deepEqual(before.uvCorners,old);
 assert.deepEqual(object.glbPassthrough.uvCorners,next.uvCorners);assert.deepEqual(object.glbPassthrough.materials??object.glbPassthrough.nomadMaterial,before.materials??before.nomadMaterial);
 const image=inspectPNG(object.glbPassthrough.images[0].data);assert.equal(image.width,16);assert.equal(image.height,16);assert.notDeepEqual(image.rgba,rgba);
 // Source V=0 is the top PNG row in both glTF/NOM (viewport flipY=false).
 // Under this 90° UV chart rotation, new (.84,.84) maps to old (.84,.16),
 // not (.16,.84). The former double-row reversal sampled the wrong corner.
 const sample=(13*16+13)*4;assert(image.rgba[sample]>130);assert(image.rgba[sample+1]<45);
 const opposite=(2*16+2)*4;assert(image.rgba[opposite]<45);assert(image.rgba[opposite+1]>130);
 const saved=decodeBoxlabScene(encodeBoxlabScene({objects:[object]}),(...args)=>new EditableMesh(...args)).objects[0];assert.deepEqual(saved.glbPassthrough.uvCorners,next.uvCorners);assert.deepEqual(saved.glbPassthrough.images[0].data,object.glbPassthrough.images[0].data);
 if(runtime)assert.deepEqual(saved.glbPassthrough.materials[0].pbrMetallicRoughness.baseColorFactor,[.8,1,1,1]);
 object.glbPassthrough=before;assert.equal(object.glbPassthrough.images[0].data,bytes);
});
test('1299 rejects other maps, transforms, transparency and cancellation without history',async()=>{
 const {object,mesh,owner}=await fixture('nomad'),input=prepareAutoUnwrapMesh(mesh,owner);let count=0;const history={capture:()=>{count++;return{};},checkpointSnapshot:()=>true},prior=object.glbPassthrough;
 assert.equal((await commitEmbeddedAutoUV(object,mesh,owner,history,next,input,()=>false,{decode:decoded})).ok,false);assert.equal(count,0);assert.equal(object.glbPassthrough,prior);
 for(const textures of [{...prior.nomadMaterial.textures,displacement:{index:0}},{color:{...prior.nomadMaterial.textures.color,rotation:.2}}]){
  const target={...object,glbPassthrough:{...prior,nomadMaterial:{...prior.nomadMaterial,textures}}};
  assert(embeddedMigrationError(target,mesh,owner.topologySignature));assert.equal((await commitEmbeddedAutoUV(target,mesh,owner,history,next,input,()=>true,{decode:decoded})).ok,false);
 }
 assert.equal(count,0);
});

test('1300 NOM separate colour, roughness, normal and opacity PNGs migrate atomically with alpha',async()=>{
 const {object,mesh,owner}=await fixture('nomad'),p=object.glbPassthrough;
 const {encodeImportedRGBAPNG}=await import('../src/nomad-scalar-png.js');
 const transparent=rgba.slice();transparent[(8*16+8)*4+3]=94;
 const alpha=await encodeImportedRGBAPNG(transparent,16,16,true);
 p.images=[p.images[0],{definition:{type:'image/png',name:'rough'},data:p.images[0].data},{definition:{type:'image/png',name:'normal'},data:p.images[0].data},{definition:{type:'image/png',name:'alpha'},data:alpha}];
 p.nomadMaterial.textures={color:{index:0,projection:'uv'},roughness:{index:1,projection:'uv'},normal:{index:2,projection:'uv'},opacity:{index:3,projection:'uv'}};
 assert.equal(embeddedMigrationError(object,mesh,owner.topologySignature),null);
 let checkpoints=0;const history={capture:()=>({}),checkpointSnapshot:()=>{checkpoints++;return true;}};
 const result=await commitEmbeddedAutoUV(object,mesh,owner,history,next,prepareAutoUnwrapMesh(mesh,owner),()=>true,{decode:async bytes=>inspectPNG(bytes).rgba});
 assert.equal(result.ok,true,result.reason);assert.equal(checkpoints,1);
 for(let i=0;i<4;i++)assert.notDeepEqual(object.glbPassthrough.images[i].data,p.images[i].data);
 assert.equal(inspectPNG(object.glbPassthrough.images[0].data).colorType,2);
 assert.equal(inspectPNG(object.glbPassthrough.images[1].data).colorType,2);
 assert.equal(inspectPNG(object.glbPassthrough.images[3].data).colorType,6);
 assert.deepEqual(object.glbPassthrough.nomadMaterial,p.nomadMaterial);
 const saved=decodeBoxlabScene(encodeBoxlabScene({objects:[object]}),(...args)=>new EditableMesh(...args)).objects[0];
 assert.deepEqual(saved.glbPassthrough.images.map(i=>i.data),object.glbPassthrough.images.map(i=>i.data));
});
test('1300 GLB shared colour and packed PBR images retain descriptor references and alpha mode',async()=>{
 const {object,mesh,owner}=await fixture('glb'),p=object.glbPassthrough;
 p.materials[0].alphaMode='BLEND';p.materials[0].pbrMetallicRoughness.metallicRoughnessTexture={index:1,texCoord:0};
 p.materials[0].normalTexture={index:2};p.textures=[{source:0},{source:1},{source:1}];
 p.images.push({...p.images[0],data:p.images[0].data.slice(),definition:{mimeType:'image/png',name:'data'}});
 assert.equal(embeddedMigrationError(object,mesh,owner.topologySignature),null);
 let count=0;const result=await commitEmbeddedAutoUV(object,mesh,owner,{capture:()=>({}),checkpointSnapshot:()=>{count++;return true;}},next,prepareAutoUnwrapMesh(mesh,owner),()=>true,{decode:async bytes=>inspectPNG(bytes).rgba});
 assert.equal(result.ok,true,result.reason);assert.equal(count,1);
 assert.equal(object.glbPassthrough.images.length,2);assert.deepEqual(object.glbPassthrough.textures,p.textures);
 assert.equal(object.glbPassthrough.materials[0].alphaMode,'BLEND');
 assert.equal(object.glbPassthrough.materials[0].pbrMetallicRoughness.metallicRoughnessTexture.index,1);
});
test('1300 two-pixel edge padding never overwrites authored UV texels',async()=>{
 const {migratePaintPixels}=await import('../src/uv-paint-migration.js');
 const pixels=new Uint8Array(16*16*4).fill(255);
 const source={width:16,height:16,pixels},triangles=[{face:0,corners:[0,1,2]},{face:0,corners:[0,2,3]}];
 const square=[[[.25,.25],[.75,.25],[.75,.75],[.25,.75]]];
 const plain=migratePaintPixels(source,square,square,triangles,4,0);
 const padded=migratePaintPixels(source,square,square,triangles,4,0,{padding:2});
 const at=(x,y)=>(y*16+x)*4;
 assert.equal(plain[at(3,8)],0);assert.equal(padded[at(3,8)],255);
 assert.equal(padded[at(0,8)],0);assert.equal(padded[at(8,8)],plain[at(8,8)]);
});

test('1451 ordinary JPEG colour/emission convert to PNG in both imported owners; shared data and metadata refuse',async()=>{
 const {readFile}=await import('node:fs/promises');
 const f=JSON.parse(await readFile(new URL('./fixtures/studio-jpeg-finish-panels-1426.gltf',import.meta.url)));
 const jpeg=new Uint8Array(Buffer.from(f.images[2].uri.split(',')[1],'base64')),pixels=new Uint8Array(48*48*4).fill(255);
 for(const source of ['glb','nomad']){
  const {object,mesh,owner}=await fixture(source),p=object.glbPassthrough;
  const key=source==='glb'?'mimeType':'type';p.images[0]={definition:{[key]:'image/jpeg'},data:jpeg};
  assert.equal(embeddedMigrationError(object,mesh,owner.topologySignature),null);
  const original=p.images[0],input=prepareAutoUnwrapMesh(mesh,owner);let calls=0;
  const history={capture:()=>({}),checkpointSnapshot:()=>{calls++;return true;}};
  const result=await commitEmbeddedAutoUV(object,mesh,owner,history,next,input,()=>true,{decode:async(bytes,size,mime)=>{assert.equal(bytes,jpeg);assert.equal(size,48);assert.equal(mime,'image/jpeg');return pixels;}});
  assert.equal(result.ok,true,result.reason);assert.equal(result.jpegCount,1);assert.equal(calls,1);
  assert.equal(object.glbPassthrough.images[0].definition[key],'image/png');assert.equal(inspectPNG(object.glbPassthrough.images[0].data).colorType,2);
  assert.equal(original.definition[key],'image/jpeg');assert.equal(original.data,jpeg);
  object.glbPassthrough=p;
  const metadata=new Uint8Array(jpeg.length+4);metadata.set(jpeg.subarray(0,2));metadata.set([255,225,0,2],2);metadata.set(jpeg.subarray(2),6);
  p.images[0]={...original,data:metadata};assert.match(embeddedMigrationError(object,mesh,owner.topologySignature),/JPEG migration/);
  p.images[0]=original;
  if(source==='glb')p.materials[0].normalTexture={index:0};else p.nomadMaterial.textures.normal={index:0};
  assert.match(embeddedMigrationError(object,mesh,owner.topologySignature),/JPEG migration/);
 }
});
test('1452 native grayscale roughness, metalness and opacity retain scalar PNG through migration',async()=>{
 const {encodeNomadScalarPNG}=await import('../src/nomad-scalar-png.js');
 const {object,mesh,owner}=await fixture('nomad'),p=object.glbPassthrough;
 const gri=await encodeNomadScalarPNG(rgba,16,16,1);
 p.images=[{definition:{type:'image/png'},data:gri}];p.nomadMaterial.textures={roughness:{index:0},metalness:{index:0},opacity:{index:0}};
 const r=await commitEmbeddedAutoUV(object,mesh,owner,{capture:()=>({}),checkpointSnapshot:()=>true},next,prepareAutoUnwrapMesh(mesh,owner),()=>true,{decode:()=>{throw Error('Raw grayscale should bypass browser decoding');}});
 assert.equal(r.ok,true,r.reason);assert.equal(r.scalarCount,1);
 const out=inspectPNG(object.glbPassthrough.images[0].data);assert.equal(out.colorType,0);assert.notDeepEqual(out.rgba,inspectPNG(gri).rgba);
 assert.deepEqual(object.glbPassthrough.nomadMaterial,p.nomadMaterial);assert.equal(p.images[0].data,gri);
});
test('1453 one actual GLB material slot can migrate even with an unused exporter fallback material',async()=>{
 const {object,mesh,owner}=await fixture('glb'),p=object.glbPassthrough;
 p.materials.unshift({name:'Unused fallback'});p.materialIndices=[1];p.faceMaterialIndices=mesh.faces.map(()=>1);p.images[0].definition={...p.images[0].definition,name:'Original map',uri:'data:image/png;base64,old',bufferView:2};
 assert.equal(embeddedMigrationError(object,mesh,owner.topologySignature),null);
 const r=await commitEmbeddedAutoUV(object,mesh,owner,{capture:()=>({}),checkpointSnapshot:()=>true},next,prepareAutoUnwrapMesh(mesh,owner),()=>true,{decode:decoded});
 assert.equal(r.ok,true,r.reason);assert.deepEqual(object.glbPassthrough.materials,p.materials);
 assert.equal(object.glbPassthrough.images[0].definition.name,'Original map');assert.equal(object.glbPassthrough.images[0].definition.uri,undefined);assert.equal(object.glbPassthrough.images[0].definition.bufferView,undefined);assert.equal(p.images[0].definition.uri,'data:image/png;base64,old');
 object.glbPassthrough=p;p.materialIndices=[0,1];assert.match(embeddedMigrationError(object,mesh,owner.topologySignature),/one material/);
 p.materialIndices=[1];p.faceMaterialIndices[0]=0;assert.match(embeddedMigrationError(object,mesh,owner.topologySignature),/one material/);
});

test('1454 rectangular colour and grayscale maps migrate at independent dimensions and keep exact raw scalar format',async()=>{
 const {encodeImportedRGBAPNG,encodeNomadScalarPNG}=await import('../src/nomad-scalar-png.js');
 const {object,mesh,owner}=await fixture('nomad'),p=object.glbPassthrough;
 const colours=new Uint8Array(32*16*4);for(let y=0;y<16;y++)for(let x=0;x<32;x++)colours.set([207,37,181,x<16?0:255],4*(y*32+x));
 const c=await encodeImportedRGBAPNG(colours,32,16,true);
 const scalars=new Uint8Array(16*32*4);for(let y=0;y<32;y++)for(let x=0;x<16;x++)scalars.set([0,y<16?55:188,0,255],4*(y*16+x));
 const d=await encodeNomadScalarPNG(scalars,16,32,1);
 p.images=[{definition:{type:'image/png'},data:c},{definition:{type:'image/png'},data:d}];
 p.nomadMaterial.textures={color:{index:0},roughness:{index:1}};p.nomadMaterial.material_type='blending';p.nomadMaterial.use_color_opacity=1;
 assert.equal(embeddedMigrationError(object,mesh,owner.topologySignature),null);
 const r=await commitEmbeddedAutoUV(object,mesh,owner,{capture:()=>({}),checkpointSnapshot:()=>true},next,prepareAutoUnwrapMesh(mesh,owner));assert.equal(r.ok,true,r.reason);assert.equal(r.rectCount,2);assert.equal(r.straightCount,1);assert.equal(r.scalarCount,1);
 const [a,b]=object.glbPassthrough.images.map(i=>inspectPNG(i.data));
 assert.deepEqual([a.width,a.height,a.colorType],[32,16,6]);assert.deepEqual([b.width,b.height,b.colorType],[16,32,0]);
 let hidden=0,visible=0;for(let i=0;i<a.rgba.length;i+=4){const [r,g,b,x]=a.rgba.subarray(i,i+4);if(r===207&&g===37&&b===181){if(x===0)hidden++;else if(x===255)visible++;}}
 assert(hidden>40&&visible>40,'transparent authored RGB survives migration, not only alpha');
 assert(b.rgba.some(v=>v===55)&&b.rgba.some(v=>v===188));assert.deepEqual(p.images.map(i=>i.data),[c,d]);
});
test('1455 same-size plain RGBA PNG migration preserves colours beneath zero alpha without any browser decoder',async()=>{
 const {encodeImportedRGBAPNG}=await import('../src/nomad-scalar-png.js');
 const {object,mesh,owner}=await fixture('glb'),p=object.glbPassthrough;
 const pixels=Uint8Array.from(rgba,(v,i)=>i%4===3?0:i%4===0?233:i%4===1?83:17);
 const bytes=await encodeImportedRGBAPNG(pixels,16,16,true);
 p.images[0]={definition:{mimeType:'image/png'},data:bytes};p.materials[0].alphaMode='BLEND';
 const result=await commitEmbeddedAutoUV(object,mesh,owner,{capture:()=>({}),checkpointSnapshot:()=>true},next,prepareAutoUnwrapMesh(mesh,owner));assert.equal(result.ok,true,result.reason);
 const out=inspectPNG(object.glbPassthrough.images[0].data);assert.equal(out.colorType,6);
 assert.deepEqual([...out.rgba.subarray((8*16+8)*4,(8*16+8)*4+4)],[233,83,17,0]);
});

async function sharedTextureFixture({tiled=false,wrapS='repeat',wrapT='repeat'}={}){
 const mesh=new EditableMesh([[0,0,0],[1,0,0],[1,1,0],[0,1,0],[2,0,0],[3,0,0],[3,1,0],[2,1,0]],[[0,1,2,3],[4,5,6,7]]);
 const {encodeNomadColourPNG}=await import('../src/nomad-scalar-png.js');
 const pixels=new Uint8Array(64*32*4);for(let y=0;y<32;y++)for(let x=0;x<64;x++)pixels.set([x*3,y*7,71,255],4*(y*64+x));
 const data=await encodeNomadColourPNG(pixels,64,32);
 const uv=tiled?[[-1.25,-.2],[1.75,-.2],[1.75,1.3],[-1.25,1.3]]:[[.1,.1],[.9,.1],[.9,.9],[.1,.9]];
 const p={version:1,source:'nomad',uvTopologySignature:meshTopologySignature(mesh),uvCorners:[uv,uv.map(x=>x.slice())],images:[{definition:{type:'image/png'},data}],nomadMaterial:{material_type:'opaque',textures:{color:{index:0,projection:'uv',wrapS,wrapT}}}};
 const object={id:1,name:'Shared image',kind:'editable',settings:{},mesh,glbPassthrough:p},owner=glbOwnerRuntime().c;
 return {object,mesh,p,owner,pixels,input:prepareAutoUnwrapMesh(mesh,owner),candidate:{uvCorners:tiled?[[[.05,.1],[.45,.1],[.45,.9],[.05,.9]],[[.55,.1],[.95,.1],[.95,.9],[.55,.9]]]:[[[.06,.1],[.46,.1],[.46,.9],[.06,.9]],[[.56,.1],[.96,.1],[.96,.9],[.56,.9]]]}};
}
test('1458 overlapping imported image UVs bake to separate charts while authored normal and destination overlap guards remain',async()=>{
 const f=await sharedTextureFixture(),{object,mesh,owner,p,input,candidate}=f;let n=0;const history={capture:()=>({}),checkpointSnapshot:()=>{n++;return true;}};
 const r=await commitEmbeddedAutoUV(object,mesh,owner,history,candidate,input);assert.equal(r.ok,true,r.reason);assert.equal(n,1);
 const out=inspectPNG(object.glbPassthrough.images[0].data);
 // Equal source UVs give the same image on the two disjoint destination charts.
 for(let y=8;y<24;y++)for(let x=8;x<22;x++){
  const i=4*(y*64+x),j=i+32*4;assert.deepEqual(out.rgba.subarray(i,i+4),out.rgba.subarray(j,j+4));
 }
 object.glbPassthrough=p;
 assert.equal((await commitEmbeddedAutoUV(object,mesh,owner,history,{uvCorners:p.uvCorners},input)).ok,false);assert.equal(n,1);
 p.nomadMaterial.textures.normal={index:0};assert.match((await commitEmbeddedAutoUV(object,mesh,owner,history,candidate,input)).reason,/overlapping/);assert.equal(n,1);assert.equal(object.glbPassthrough,p);
});
test('1459–1460 tiled source uses Repeat, mirrored repeat and clamp per axis without changing sampler or source image',async()=>{
 for(const [wrapS,wrapT] of [['repeat','repeat'],['mirror','none']]){
  const {object,mesh,owner,p,pixels,input,candidate}=await sharedTextureFixture({tiled:true,wrapS,wrapT});let n=0;const history={capture:()=>({}),checkpointSnapshot:()=>{n++;return true;}};
  const r=await commitEmbeddedAutoUV(object,mesh,owner,history,candidate,input);assert.equal(r.ok,true,r.reason);assert.equal(r.tiled,true);assert.equal(n,1);
  const out=inspectPNG(object.glbPassthrough.images[0].data);
  const coordinate=(q,mode)=>mode==='repeat'?q-Math.floor(q):mode==='mirror'?1-Math.abs(((q%2)+2)%2-1):Math.min(1,Math.max(0,q));
  for(let y=4;y<28;y++)for(let x=4;x<28;x++){
   const u=(x+.5)/64,v=(y+.5)/32;
   if(u<=.05||u>=.45||v<=.1||v>=.9)continue;
   const oldU=-1.25+(u-.05)/.4*3,oldV=-.2+(v-.1)/.8*1.5;
   // Skip exact nearest boundaries: they can round either way after float UV transport.
   const a=coordinate(oldU,wrapS)*64,b=coordinate(oldV,wrapT)*32;
   if((a>0&&a<64&&Math.abs(a-Math.round(a))<1e-7)||(b>0&&b<32&&Math.abs(b-Math.round(b))<1e-7))continue;
   const i=4*(Math.min(31,Math.floor(b))*64+Math.min(63,Math.floor(a))),j=4*(y*64+x);
   assert.deepEqual(out.rgba.subarray(j,j+4),pixels.subarray(i,i+4));
  }
  assert.deepEqual(object.glbPassthrough.nomadMaterial,p.nomadMaterial);assert.equal(p.uvCorners[0][0][0],-1.25);
 }
});
test('1460 tiled guards reject conflicting image samplers, normals, excess UV spans and leave history untouched',async()=>{
 const {object,mesh,owner,p,input,candidate}=await sharedTextureFixture({tiled:true});let n=0;const history={capture:()=>({}),checkpointSnapshot:()=>{n++;return true;}};
 const map=p.nomadMaterial.textures.color;
 for(const [extra,pattern] of [[{roughness:{...map,wrapS:'mirror'}},/one wrap pair/],[{normal:map},/tangent normals/],[{roughness:{...map,wrapT:'unknown'}},/supported Repeat/]]){
  p.nomadMaterial.textures={color:map,...extra};assert.match(embeddedMigrationError(object,mesh,owner.topologySignature),pattern);
  assert.equal((await commitEmbeddedAutoUV(object,mesh,owner,history,candidate,input)).ok,false);
 }
 p.nomadMaterial.textures={color:map};p.uvCorners[0][0]=[-9,0];
 assert.match(embeddedMigrationError(object,mesh,owner.topologySignature),/four tiles/);assert.equal(n,0);assert.equal(object.glbPassthrough,p);
});
