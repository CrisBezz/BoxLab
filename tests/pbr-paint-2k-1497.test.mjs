import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';
import {viewportPaintRuntime} from './helpers/viewport-paint-runtime.mjs';
import {defaultMaterialDraft,prepareMaterialSlot,buildMaterialSlotsPayload,existingMaterialDraft} from '../src/uv-material-slots.js';
import {encodeNomadColourPNG,encodeNomadDataPNG,encodeNomadScalarPNG,decodeNomadColourPixels,decodeNomadHeightPNG} from '../src/nomad-scalar-png.js';
import {decodePBRPaintBase,bakePBRPaintPayload,packPBRMapSet} from '../src/pbr-paint-layers.js';
import {encodeBoxlabScene,decodeBoxlabScene} from '../src/boxlab-project-codec.js';import {EditableMesh} from '../src/mesh.js';
import {buildNomadProjectWithMaps} from '../src/nomad-packed-maps.js';import {readNomadProject} from '../src/nomad-export-core.js';import {decodeGLB} from './helpers/glb-owner-runtime.mjs';
globalThis.self=globalThis;globalThis.createImageBitmap=async()=>({width:1024,height:1024,close(){}});
export async function twoKFixture(base,{height=false}={}){
 const size=2048,rgba=new Uint8Array(size*size*4),data=new Uint8Array(size*size*4),normal=new Uint8Array(size*size*4);
 for(let y=0;y<size;y++)for(let x=0;x<size;x++){const i=(y*size+x)*4,n=(x+y)%2===0?17:223;rgba.set([n,75,140,255],i);data.set([n,n,n,255],i);normal.set([127,127,255,255],i);}
 const draft=await defaultMaterialDraft(),colour=await encodeNomadColourPNG(rgba,size,size,true),scalar=await encodeNomadScalarPNG(data,size,size,1),norm=await encodeNomadDataPNG(normal,size,size,true);
 for(const [slot,png] of [['color',colour],['normal',norm],['roughness',scalar],['metalness',scalar],['opacity',scalar],['emissive',colour],...(height?[['displacement',scalar]]:[])])draft.maps[slot]=await prepareMaterialSlot(slot,png,slot+'.png');
 draft.values.metalness=.6;draft.values.roughness=.8;draft.values.opacity=.7;draft.values.emissive=.2;
 const p=buildMaterialSlotsPayload(base,draft);assert(p.payload,p.reason);return {payload:p.payload,draft,rgba,data};
}
test('1497 full 2K source slots preserve every source PNG; 1024 editable coverage bakes at 2048 with untouched high-frequency texels',async()=>{
 const r=viewportPaintRuntime(),o=r.target(),{payload,draft,rgba,data}=await twoKFixture(o.glbPassthrough);o.glbPassthrough=payload;assert(existingMaterialDraft(payload));
 const base=await decodePBRPaintBase(payload);assert.equal(base.size,1024);assert.equal(base.aux.normal.width,1024);
 await r.painter.open();assert.equal(r.painter.state.resolution,1024);r.painter.addLayer();
 r.painter.editLayer({material:{colour:true,roughness:15,metalness:200,opacity:100}});const brush={colour:'#da7045',radius:22,hardness:1,opacity:1,pressure:false},point={x:450,y:300,width:900,height:600,pressure:1};assert(r.painter.begin(point,brush));assert(r.painter.finish());r.painter.tick();
 const resource=o.colourPaint,layer=resource.layers.layers[0],baked=await bakePBRPaintPayload(payload,resource,base),m=baked.nomadMaterial,decoded=await decodeNomadColourPixels(baked.images[m.textures.color.index].data,true),rough=await decodeNomadHeightPNG(baked.images[m.textures.roughness.index].data,true);
 assert.equal(decoded.width,2048);assert.equal(decoded.height,2048);assert.equal(rough.width,2048);
 // 1024 layer coverage must not overwrite untouched 2048 checker detail.
 let painted=0,unpainted=0;for(let y=0;y<2048;y++)for(let x=0;x<2048;x++){const i=(y*2048+x)*4,j=(Math.floor(y/2)*1024+Math.floor(x/2))*4,a=layer.pixels[j+3];if(a===0){if(decoded.rgba[i]!==rgba[i]||rough.samples[i/4]!==Math.round(data[i]*.8))throw Error('Source detail lost outside coverage');unpainted++;}else painted++;}
 assert(painted>0&&unpainted>0);assert.deepEqual(baked.images[m.textures.normal.index].data,draft.maps.normal.data);assert.deepEqual(baked.images[m.textures.emissive.index].data,draft.maps.emissive.data);
 assert.equal((await r.painter.bakeMapSet()).type,'application/zip');r.painter.close();
 const loaded=decodeBoxlabScene(JSON.parse(JSON.stringify(encodeBoxlabScene(r.c.__boxlabObjectHistory.capture()))),(...a)=>new EditableMesh(...a)).objects.find(v=>v.id===o.id);
 assert.deepEqual(loaded.glbPassthrough.images.map(i=>i.data),payload.images.map(i=>i.data));assert.deepEqual(loaded.colourPaint,resource);
 const nom=readNomadProject((await buildNomadProjectWithMaps([o],fs.readFileSync(new URL('../src/templates/nomad-tube.nom',import.meta.url)),{topologySignature:r.owner.topologySignature})).bytes),mat=nom.json.materials[nom.json.meshes[0].material],im=nom.json.images[mat.textures.color.index];assert.equal((await decodeNomadColourPixels(new Uint8Array(nom.bin.subarray(im.offset,im.offset+im.length)),true)).width,2048);
 const glb=decodeGLB((await r.owner.buildGLB([o],false)).buffer),g=glb.json.materials[glb.json.meshes[0].primitives[0].material];assert(g.normalTexture&&g.emissiveTexture&&g.pbrMetallicRoughness.metallicRoughnessTexture&&g.pbrMetallicRoughness.baseColorTexture);assert.equal(g.alphaMode,'BLEND');
 assert.equal(o.glbPassthrough,payload);assert.equal(o.colourPaint,resource);
});

test('1497 authored 2K high-detail PNG can exceed the old 8 MiB cap; aggregate source budget still refuses more than 24 MiB',async()=>{
 const size=2048,rgba=new Uint8Array(size*size*4);let state=123456789;
 for(let i=0;i<rgba.length;i+=4){state^=state<<13;state^=state>>>17;state^=state<<5;rgba[i]=state&255;rgba[i+1]=(state>>>8)&255;rgba[i+2]=(state>>>16)&255;rgba[i+3]=255;}
 const png=await encodeNomadColourPNG(rgba,size,size,true);assert(png.length>8*1024*1024&&png.length<16*1024*1024);
 const map=await prepareMaterialSlot('color',png);assert.equal(map.data,png);assert.equal(map.width,2048);
 const r=viewportPaintRuntime(),draft=await defaultMaterialDraft();draft.maps.color=map;
 const result=buildMaterialSlotsPayload(r.target().glbPassthrough,draft);assert(result.payload,result.reason);draft.maps.normal=await prepareMaterialSlot('normal',png);assert.match(buildMaterialSlotsPayload(r.target().glbPassthrough,draft).reason,/24 MiB/);
 delete draft.maps.normal;const height=await encodeNomadScalarPNG(new Uint8Array(size*size*4).fill(127),size,size,1);draft.maps.displacement=await prepareMaterialSlot('displacement',height);const withHeight=buildMaterialSlotsPayload(r.target().glbPassthrough,draft).payload;assert(withHeight);assert.deepEqual(withHeight.images[withHeight.nomadMaterial.textures.displacement.index].data,height);
});
