import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {EditableMesh} from '../src/mesh.js';
import {glbOwnerRuntime,decodeGLB} from './helpers/glb-owner-runtime.mjs';
import {materialZoneTargets,createMaterialZoneMask,bakeMaterialZone} from '../src/material-zone-core.js';
import {prepareMaterialSlot,defaultMaterialDraft,applyMaterialSlots,existingMaterialDraft,buildMaterialSlotsPayload} from '../src/uv-material-slots.js';
import {encodeNomadColourPNG,encodeNomadDataPNG,encodeNomadScalarPNG,encodeNomadHeight16PNG,decodeNomadColourPixels,decodeNomadHeightPNG} from '../src/nomad-scalar-png.js';
import {encodeBoxlabScene,decodeBoxlabScene} from '../src/boxlab-project-codec.js';
import {buildNomadProject,readNomadProject} from '../src/nomad-export-core.js';
import {inspectPaintImage} from '../src/paint-image-source.js';
globalThis.self=globalThis;globalThis.createImageBitmap=async blob=>{const p=inspectPaintImage(new Uint8Array(await blob.arrayBuffer()));return {width:p.width,height:p.height,close(){}};};
const owner=glbOwnerRuntime().c;
const quad=(u,v,a,b)=>[[u,v],[a,v],[a,b],[u,b]];
const fixture=()=>{
 const mesh=new EditableMesh([[0,0,0],[1,0,0],[1,1,0],[0,1,0],[2,0,0],[2,1,0]],[[0,1,2,3],[1,4,5,2]]);
 mesh.faceGroups=['Wood','Metal'];const payload={source:'boxlab',version:1,uvTopologySignature:owner.topologySignature(mesh),uvCorners:[quad(.05,.1,.45,.9),quad(.55,.1,.95,.9)]};
 return {mesh,payload,object:{id:1,name:'Zones',visible:true,mesh,settings:{},glbPassthrough:payload}};
};
async function make(slot,rgba){
 const p=new Uint8Array(16*16*4);for(let i=0;i<256;i++)p.set(rgba,i*4);
 const data=slot==='color'||slot==='emissive'?await encodeNomadColourPNG(p,16,16):slot==='normal'?await encodeNomadDataPNG(p,16,16):await encodeNomadScalarPNG(p,16,16,1);
 return prepareMaterialSlot(slot,data,slot+'.png');
}
const target={kind:'facegroup',id:'Metal'};
const point=(size,u,v)=>Math.floor(v*size)*size+Math.floor(u*size);
test('complete island and group targets reuse original topology and detect overlap, insufficient gutters and mixed groups',()=>{
 const {mesh,payload}=fixture(),{targets}=materialZoneTargets(mesh,payload,owner.topologySignature);
 assert.deepEqual(targets.map(t=>[t.kind,t.id,t.faces]),[['facegroup','Metal',[1]],['facegroup','Wood',[0]],['island',0,[0]],['island',1,[1]]]);
 assert.equal(materialZoneTargets(mesh,payload,owner.topologySignature,{selectedFaces:[1]}).targets[0].kind,'selection');
 assert.equal(materialZoneTargets(mesh,payload,owner.topologySignature,{selectedFaces:[0,1]}).targets.some(t=>t.kind==='selection'),false);
 const {labels}=createMaterialZoneMask(mesh,payload,owner,target,1024);
 assert.equal(labels[point(1024,.25,.5)],1);assert.equal(labels[point(1024,.75,.5)],2);
 assert.equal(labels[point(1024,.549,.5)],2);assert.equal(labels[point(1024,.5,.5)],0);
 assert.throws(()=>createMaterialZoneMask(mesh,{...payload,uvCorners:[quad(.1,.1,.55,.9),quad(.45,.1,.9,.9)]},owner,target,1024),/Overlapping/);
 assert.throws(()=>createMaterialZoneMask(mesh,{...payload,uvCorners:[quad(.1,.1,.499,.9),quad(.501,.1,.9,.9)]},owner,target,1024),/Pack UV islands/);
 assert.throws(()=>createMaterialZoneMask(mesh,{...payload,uvCorners:[quad(0,.1,.45,.9),quad(.55,.1,1,.9)]},owner,target,1024),/Pack UV islands/);
 const shared={...payload,uvCorners:[quad(.1,.1,.5,.9),quad(.5,.1,.9,.9)]};
 assert.equal(materialZoneTargets(mesh,shared,owner.topologySignature).targets.length,0);
});
test('all seven channels bake into one native atlas with neutral fallbacks and normalized factors; actual NOM and project preserve all maps; GLB height guard unchanged',async()=>{
 const {mesh,payload,object}=fixture(),base=await defaultMaterialDraft(),replacement=await defaultMaterialDraft();
 base.maps.color=await make('color',[120,60,30,255]);base.values.roughness=.6;base.values.metalness=.1;
 replacement.maps.color=await make('color',[30,60,220,255]);
 replacement.maps.normal=await make('normal',[191,128,238,255]);replacement.values.normal=.5;
 replacement.maps.roughness=await make('roughness',[100,100,100,255]);replacement.values.roughness=.5;
 replacement.maps.metalness=await make('metalness',[220,220,220,255]);replacement.values.metalness=.75;
 replacement.maps.emissive=await make('emissive',[255,127,0,255]);replacement.values.emissive=.5;
 replacement.maps.opacity=await make('opacity',[128,128,128,255]);replacement.values.opacity=.5;
 replacement.maps.displacement=await prepareMaterialSlot('displacement',await encodeNomadHeight16PNG(new Uint16Array(256).fill(50000),16,16),'Height.png');
 replacement.values.displacement=.2;replacement.values.displacementMid=.4;
 const original=JSON.stringify(payload),{draft,size}=await bakeMaterialZone({mesh,payload,owner,target,base,replacement,prepare:prepareMaterialSlot});
 assert.equal(JSON.stringify(payload),original);assert.equal(object.glbPassthrough,payload);assert.equal(size,1024);
 assert.deepEqual(Object.keys(draft.maps),['color','normal','roughness','metalness','emissive','opacity','displacement']);
 const a=point(size,.25,.5),b=point(size,.75,.5),get=async slot=>(await decodeNomadColourPixels(draft.maps[slot].data,true)).rgba;
 let p=await get('color');assert.deepEqual([...p.subarray(a*4,a*4+4)],[120,60,30,255]);assert.deepEqual([...p.subarray(b*4,b*4+4)],[30,60,220,255]);
 p=await get('normal');assert.deepEqual([...p.subarray(a*4,a*4+4)],[128,128,255,255]);assert(p[b*4]>150&&p[b*4]<170);
 p=await get('emissive');assert.deepEqual([...p.subarray(a*4,a*4+4)],[0,0,0,255]);assert(p[b*4]>=187&&p[b*4]<=188);
 for(const [slot,va,vb] of [['roughness',153,50],['metalness',26,165],['opacity',255,64]]){const {samples}=await decodeNomadHeightPNG(draft.maps[slot].data,true);assert.equal(samples[a],va);assert.equal(samples[b],vb);assert.equal(draft.values[slot],1);}
 const height=await decodeNomadHeightPNG(draft.maps.displacement.data,true);assert.equal(height.bitDepth,16);assert.equal(height.samples[a],26214);assert.equal(height.samples[b],50000);assert.equal(draft.values.displacement,.2);assert.equal(draft.values.displacementMid,.4);
 let history=0;const before={object,mesh,payload,signature:owner.topologySignature(mesh)};
 assert.deepEqual(applyMaterialSlots(object,mesh,owner.topologySignature,{capture:()=>({}),checkpointSnapshot:()=>{history++;return true;}},before,draft),{ok:true,changed:true});
 assert.equal(history,1);assert.equal(object.glbPassthrough.uvCorners,payload.uvCorners);assert.deepEqual(mesh.faceGroups,['Wood','Metal']);
 const reopened=decodeBoxlabScene(encodeBoxlabScene({objects:[object]}),(...args)=>new EditableMesh(...args)).objects[0];
 assert.deepEqual(existingMaterialDraft(reopened.glbPassthrough),draft);
 const template=fs.readFileSync(new URL('../src/templates/nomad-tube.nom',import.meta.url));
 const nom=readNomadProject(buildNomadProject([reopened],template,{topologySignature:owner.topologySignature}).bytes),m=nom.json.materials[nom.json.meshes[0].material];
 for(const [slot,t] of Object.entries(m.textures)){const im=nom.json.images[t.index];assert.deepEqual(new Uint8Array(nom.bin.subarray(im.offset,im.offset+im.length)),draft.maps[slot].data);}
 assert.equal(m.factorDisplacement,.2);assert.equal(m.displacementMid,.4);
 const glb=glbOwnerRuntime();await assert.rejects(glb.build([reopened]),/cannot be preserved in GLB/);
 const noHeight={...draft,maps:{...draft.maps}};delete noHeight.maps.displacement;
 const {json}=decodeGLB((await glb.build([{...reopened,glbPassthrough:buildMaterialSlotsPayload(payload,noHeight).payload}])).buffer);
 const material=json.materials[json.meshes[0].primitives[0].material];assert.equal(material.alphaMode,'BLEND');assert(material.normalTexture);assert(material.emissiveTexture);assert(material.pbrMetallicRoughness.metallicRoughnessTexture);
});
test('unequal displacement midpoint and cancellation refuse before source mutation',async()=>{
 const {payload,mesh,object}=fixture(),base=await defaultMaterialDraft(),replacement=await defaultMaterialDraft(),args={mesh,payload,owner,target,base,replacement,prepare:prepareMaterialSlot};
 base.maps.displacement=replacement.maps.displacement=await prepareMaterialSlot('displacement',await encodeNomadHeight16PNG(new Uint16Array(256).fill(30000),16,16));
 replacement.values.displacementMid=.7;await assert.rejects(bakeMaterialZone(args),/midpoints/);replacement.values.displacementMid=.5;
 await assert.rejects(bakeMaterialZone({...args,current:()=>false}),/cancelled/);assert.equal(object.glbPassthrough,payload);
});
test('2K source chooses a 2K atlas and preserves wrapped live placement samples without changing UVs',async()=>{
 const {payload,mesh}=fixture(),base=await defaultMaterialDraft(),replacement=await defaultMaterialDraft(),w=2048,h=16,pixels=new Uint8Array(w*h*4);
 for(let y=0;y<h;y++)for(let x=0;x<w;x++)pixels.set(x<w/2?[220,40,20,255]:[30,170,80,255],4*(y*w+x));
 replacement.maps.color=await prepareMaterialSlot('color',await encodeNomadColourPNG(pixels,w,h,true),'Pattern.png');replacement.placement={repeat:2,rotation:0,u:.125,v:0};
 const {draft,size}=await bakeMaterialZone({mesh,payload,owner,target,base,replacement,prepare:prepareMaterialSlot});
 assert.equal(size,2048);assert.equal(draft.placement,undefined);assert.equal(draft.maps.color.width,2048);assert.equal(draft.maps.color.height,2048);
 const image=await decodeNomadColourPixels(draft.maps.color.data,true);
 const sample=u=>[...image.rgba.subarray(4*point(size,u,.5),4*point(size,u,.5)+4)];
 assert.deepEqual(sample(.25),[255,255,255,255]);assert.deepEqual(sample(.625),[220,40,20,255]);assert.deepEqual(sample(.75),[30,170,80,255]);
});
test('successive material zones preserve exact samples of every previously baked, unselected chart',async()=>{
 const verts=[],faces=[],uvCorners=[];
 for(let i=0;i<3;i++){const j=verts.length;verts.push([i*2,0,0],[i*2+1,0,0],[i*2+1,1,0],[i*2,1,0]);faces.push([j,j+1,j+2,j+3]);uvCorners.push(quad(.04+i*.32,.2,.28+i*.32,.8));}
 const mesh=new EditableMesh(verts,faces);mesh.faceGroups=['First','Second','Third'];
 const payload={source:'boxlab',version:1,uvTopologySignature:owner.topologySignature(mesh),uvCorners};
 const base=await defaultMaterialDraft(),first=await defaultMaterialDraft(),second=await defaultMaterialDraft();
 first.maps.color=await make('color',[211,44,17,255]);first.maps.normal=await make('normal',[153,126,248,255]);first.values.roughness=.23;
 second.maps.color=await make('color',[23,99,201,255]);second.values.roughness=.81;
 const bake=(base,replacement,id)=>bakeMaterialZone({mesh,payload,owner,target:{kind:'facegroup',id},base,replacement,prepare:prepareMaterialSlot});
 const a=(await bake(base,first,'First')).draft,b=(await bake(a,second,'Second')).draft;
 const rgba=async(map,slot)=>(await decodeNomadColourPixels(map.maps[slot].data,true)).rgba;
 const i1=point(1024,.16,.5)*4,i2=point(1024,.48,.5)*4,i3=point(1024,.8,.5)*4;
 for(const slot of ['color','normal']){
  const prior=await rgba(a,slot),next=await rgba(b,slot);
  for(const at of [i1,i3])assert.deepEqual([...next.subarray(at,at+4)],[...prior.subarray(at,at+4)],slot+' previously baked/unselected samples');
 }
 const priorRough=(await decodeNomadHeightPNG(a.maps.roughness.data,true)).samples,nextRough=(await decodeNomadHeightPNG(b.maps.roughness.data,true)).samples;
 for(const at of [i1,i3])assert.equal(nextRough[at/4],priorRough[at/4]);
 const colors=await rgba(b,'color');assert.deepEqual([...colors.subarray(i2,i2+4)],[23,99,201,255]);
 assert.equal(payload.uvCorners,uvCorners);assert.deepEqual(mesh.faceGroups,['First','Second','Third']);
});

test('material zones bake both independently rotated tangent normals and original placement without mutating the source',async()=>{
 const {mesh,payload,object}=fixture(),base=await defaultMaterialDraft(),replacement=await defaultMaterialDraft();
 const original=[191,128,238,255];
 base.maps.normal=await make('normal',original);replacement.maps.normal=await make('normal',original);
 base.placement={repeat:2,rotation:Math.PI/2,u:.17,v:-.2};
 replacement.placement={repeat:3,rotation:-Math.PI/2,u:-.1,v:.25};replacement.values.normal=.5;
 const before=structuredClone({base,replacement});
 const {draft,size}=await bakeMaterialZone({mesh,payload,owner,target,base,replacement,prepare:prepareMaterialSlot});
 const {rgba}=await decodeNomadColourPixels(draft.maps.normal.data,true);
 const pixel=(u,v)=>[...rgba.subarray(4*point(size,u,v),4*point(size,u,v)+4)];
 const expected=(angle,strength)=>{
  const x=(original[0]/127.5-1)*strength,y=(original[1]/127.5-1)*strength,z=original[2]/127.5-1;
  const n=Math.hypot(x,y,z);return [x*Math.cos(angle)-y*Math.sin(angle),x*Math.sin(angle)+y*Math.cos(angle),z].map(k=>Math.round(127.5*(1+k/n))).concat(255);
 };
 assert.deepEqual(pixel(.25,.5),expected(Math.PI/2,1));
 assert.deepEqual(pixel(.75,.5),expected(-Math.PI/2,.5));
 assert.equal(draft.placement,undefined);assert.equal(draft.values.normal,1);
 assert.deepEqual({base,replacement},before);assert.equal(object.glbPassthrough,payload);
 // The next zone must preserve already-baked normal samples on its neighbour.
 const after=await bakeMaterialZone({mesh,payload,owner,target,base:draft,replacement,prepare:prepareMaterialSlot});
 const next=(await decodeNomadColourPixels(after.draft.maps.normal.data,true)).rgba;
 assert.deepEqual([...next.subarray(4*point(size,.25,.5),4*point(size,.25,.5)+4)],pixel(.25,.5));
});
