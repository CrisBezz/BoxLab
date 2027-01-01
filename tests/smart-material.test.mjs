import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';
import {EditableMesh} from '../src/mesh.js';
import {glbOwnerRuntime,decodeGLB} from './helpers/glb-owner-runtime.mjs';
import {defaultSmartSettings,createSmartMaterialMask,bakeSmartMaterial,smartMaterialMinimumSize} from '../src/smart-material-core.js';
import {buildMaterialSlotsPayload,defaultMaterialDraft,prepareMaterialSlot,applyMaterialSlots,existingMaterialDraft} from '../src/uv-material-slots.js';
import {encodeNomadColourPNG,encodeNomadDataPNG,encodeNomadScalarPNG,encodeNomadHeight16PNG,decodeNomadColourPixels,decodeNomadHeightPNG} from '../src/nomad-scalar-png.js';
import {encodeBoxlabScene,decodeBoxlabScene} from '../src/boxlab-project-codec.js';
import {buildNomadProject,readNomadProject} from '../src/nomad-export-core.js';
import {inspectPaintImage} from '../src/paint-image-source.js';
globalThis.self=globalThis;globalThis.createImageBitmap=async blob=>{const p=inspectPaintImage(new Uint8Array(await blob.arrayBuffer()));return {width:p.width,height:p.height,close(){}};};
const owner=glbOwnerRuntime().c,quad=(u,v,x,y)=>[[u,v],[x,v],[x,y],[u,y]],at=(size,u,v)=>Math.floor(u*size)+Math.floor(v*size)*size;
function fixture(vertices,faces,uvCorners){
 const mesh=new EditableMesh(vertices,faces),payload={source:'boxlab',version:1,uvTopologySignature:owner.topologySignature(mesh),uvCorners};
 return {mesh,payload,owner,object:{id:1,name:'Smart',visible:true,mesh,settings:{},glbPassthrough:payload}};
}
function fold(z,scale=1,offset=0){
 return fixture([[0,0,0],[1,0,0],[1,1,0],[0,1,0],[1,0,z],[1,1,z]].map(p=>p.map(n=>n*scale+offset)),[[0,1,2,3],[1,4,5,2]],[quad(.05,.1,.45,.9),quad(.55,.1,.95,.9)]);
}
function cube(){
 const vertices=[[-1,-1,-1],[1,-1,-1],[1,1,-1],[-1,1,-1],[-1,-1,1],[1,-1,1],[1,1,1],[-1,1,1]],faces=[[0,3,2,1],[4,5,6,7],[0,4,7,3],[1,2,6,5],[0,1,5,4],[3,7,6,2]];
 return fixture(vertices,faces,faces.map((_,i)=>quad(.05+i%3/3,.05+Math.floor(i/3)/2,.28+i%3/3,.45+Math.floor(i/3)/2)));
}
const mask=(f,mode,opts={})=>createSmartMaterialMask({...f,settings:{...defaultSmartSettings(mode),...opts}});
test('MM4 signed original manifold fold masks distinguish convex from concave; no internal triangulation or boundary wear, scale invariant',async()=>{
 const convex=fold(-1),concave=fold(1),a=await mask(convex,'edge'),b=await mask(concave,'edge'),c=await mask(convex,'cavity'),d=await mask(concave,'cavity');
 assert(a.hit>0);assert.equal(b.hit,0);assert.equal(c.hit,0);assert(d.hit>0);
 assert(a.pixels[at(256,.446,.5)]>150);assert.equal(a.pixels[at(256,.25,.5)],0);assert.equal(a.pixels[at(256,.055,.5)],0);
 assert(d.pixels[at(256,.554,.5)]>150);assert.equal(d.pixels[at(256,.75,.5)],0);
 assert.deepEqual((await mask(fold(-1,.01,100),'edge')).pixels,a.pixels);
 const planar=fixture([[0,0,0],[1,0,0],[1,1,0],[0,1,0]],[[0,1,2,3]],[quad(.1,.1,.9,.9)]);
 assert.equal((await mask(planar,'edge')).hit,0);assert.equal((await mask(planar,'cavity')).hit,0);
});
test('MM4 full cube edges and directional dust do not paint face centres or downward faces; padding occurs outside chart only',async()=>{
 const f=cube(),a=await mask(f,'edge'),d=await mask(f,'dust');
 assert(a.hit>0);assert(d.hit>0);
 for(let i=0;i<6;i++){
  const u=.165+i%3/3,v=.25+Math.floor(i/3)/2;
  assert.equal(a.pixels[at(256,u,v)],0);assert(a.pixels[at(256,.052+i%3/3,v)]>100);assert.equal(d.pixels[at(256,u,v)],i===5?255:0);
 }
 assert(a.pixels[at(256,.045,.25)]>100);
});
test('MM4 real AO occludes lower face under roof only; does not infer noise or mix atlas islands',async()=>{
 const f=fixture([[0,0,0],[1,0,0],[1,1,0],[0,1,0],[0,0,.08],[1,0,.08],[1,1,.08],[0,1,.08]],[[0,1,2,3],[4,5,6,7]],[quad(.05,.1,.45,.9),quad(.55,.1,.95,.9)]);
 const a=await mask(f,'ao',{reach:.3});
 assert(a.pixels[at(256,.25,.5)]>100);assert.equal(a.pixels[at(256,.75,.5)],0);
 const near=await mask(f,'ao',{reach:.002});assert.equal(near.hit,0);
});
async function map(slot,rgba){
 const p=new Uint8Array(16*16*4);for(let i=0;i<256;i++)p.set(rgba,i*4);
 const data=slot==='color'||slot==='emissive'?await encodeNomadColourPNG(p,16,16):slot==='normal'?await encodeNomadDataPNG(p,16,16):await encodeNomadScalarPNG(p,16,16,1);
 return prepareMaterialSlot(slot,data,slot+'.png');
}
test('MM4 composites an actual colour + roughness + metalness atlas, preserves remaining channels/geometry and native NOM/save/GLB interchange',async()=>{
 const f=cube(),base=await defaultMaterialDraft(),{mesh,payload,object}=f;const settings={...defaultSmartSettings('edge'),color:'#202020',strength:1,roughness:.2,metalness:.8};
 base.maps.color=await map('color',[160,80,40,255]);base.values.roughness=.65;base.values.metalness=.1;
 base.maps.normal=await map('normal',[160,128,247,255]);base.maps.emissive=await map('emissive',[24,8,0,255]);base.maps.opacity=await map('opacity',[160,160,160,255]);base.values.opacity=.8;base.maps.displacement=await prepareMaterialSlot('displacement',await encodeNomadHeight16PNG(new Uint16Array(256).fill(32000),16,16),'Height.png');
 const initial=JSON.stringify({mesh,payload,base});const {draft,size}=await bakeSmartMaterial({...f,base,settings,size:1024,prepare:prepareMaterialSlot});
 assert.equal(JSON.stringify({mesh,payload,base}),initial);
 assert.equal(draft.values.roughness,1);assert.equal(draft.values.metalness,1);
 for(const k of ['normal','emissive','displacement'])assert.equal(draft.maps[k],base.maps[k]);
 assert.equal(draft.values.opacity,.8);assert.equal(draft.maps.opacity.width,1024);assert((await decodeNomadHeightPNG(draft.maps.opacity.data,true)).samples.every(v=>v===160));
 const rgba=(await decodeNomadColourPixels(draft.maps.color.data,true)).rgba,centre=at(size,.165,.25),edge=at(size,.051,.25);
 assert.deepEqual([...rgba.subarray(centre*4,centre*4+4)],[160,80,40,255]);assert(rgba[edge*4]<45);
 const rough=(await decodeNomadHeightPNG(draft.maps.roughness.data,true)).samples,metal=(await decodeNomadHeightPNG(draft.maps.metalness.data,true)).samples;
 assert.equal(rough[centre],166);assert(rough[edge]<65);assert.equal(metal[centre],26);assert(metal[edge]>190);
 let checkpoints=0;const before={object,mesh,payload,signature:owner.topologySignature(mesh)};
 assert.deepEqual(applyMaterialSlots(object,mesh,owner.topologySignature,{capture:()=>({}),checkpointSnapshot:()=>{checkpoints++;return true;}},before,draft),{ok:true,changed:true});assert.equal(checkpoints,1);assert.equal(object.glbPassthrough.uvCorners,payload.uvCorners);
 const reopened=decodeBoxlabScene(encodeBoxlabScene({objects:[object]}),(...args)=>new EditableMesh(...args)).objects[0];assert.deepEqual(existingMaterialDraft(reopened.glbPassthrough),draft);
 const template=fs.readFileSync(new URL('../src/templates/nomad-tube.nom',import.meta.url)),nom=readNomadProject(buildNomadProject([reopened],template,{topologySignature:owner.topologySignature}).bytes),m=nom.json.materials[nom.json.meshes[0].material];
 for(const [slot,t] of Object.entries(m.textures)){const im=nom.json.images[t.index];assert.deepEqual(new Uint8Array(nom.bin.subarray(im.offset,im.offset+im.length)),draft.maps[slot].data);}
 const noHeight={...draft,maps:{...draft.maps}};delete noHeight.maps.displacement;
 const {json}=decodeGLB((await glbOwnerRuntime().build([{...reopened,glbPassthrough:buildMaterialSlotsPayload(payload,noHeight).payload}])).buffer),material=json.materials[json.meshes[0].primitives[0].material];assert(material.normalTexture&&material.emissiveTexture&&material.pbrMetallicRoughness.metallicRoughnessTexture);assert.equal(material.alphaMode,'BLEND');
});
test('MM4 refuses overlap, stale binding, unsupported placement, cancellation; preserves 2K source texels outside mask',async()=>{
 const f=cube(),base=await defaultMaterialDraft(),settings=defaultSmartSettings('edge'),args={...f,base,settings,size:1024,prepare:prepareMaterialSlot};
 await assert.rejects(createSmartMaterialMask({...f,payload:{...f.payload,uvTopologySignature:'stale'},settings}),/UV/);
 const overlapped={...f.payload,uvCorners:f.payload.uvCorners.map(()=>quad(.05,.05,.95,.95))};
 await assert.rejects(createSmartMaterialMask({...f,payload:overlapped,settings}),/Overlapping/);
 await assert.rejects(bakeSmartMaterial({...args,base:{...base,placement:{repeat:2,rotation:0,u:0,v:0}}}),/Bake material placement/);
 const abort=new AbortController();abort.abort();await assert.rejects(bakeSmartMaterial({...args,signal:abort.signal}),/cancelled/);
 const p=new Uint8Array(2048*16*4);for(let i=0;i<p.length;i+=4)p.set([i/4%2?40:210,99,80,255],i);
 base.maps.color=await prepareMaterialSlot('color',await encodeNomadColourPNG(p,2048,16,true));assert.equal(smartMaterialMinimumSize(base),2048);await assert.rejects(bakeSmartMaterial(args),/2K/);
 const {draft}=await bakeSmartMaterial({...args,size:2048});assert.equal(draft.maps.color.width,2048);
 const out=(await decodeNomadColourPixels(draft.maps.color.data,true)).rgba,i=at(2048,.165,.25);assert.deepEqual([...out.subarray(i*4,i*4+4)],[i%2048%2?40:210,99,80,255]);assert.equal(f.object.glbPassthrough,f.payload);
});
