import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';
import {EditableMesh} from '../src/mesh.js';
import {encodeBoxlabScene,decodeBoxlabScene} from '../src/boxlab-project-codec.js';
import {meshTopologySignature as signature} from '../src/mesh-topology-signature.js';
import {paintTargetKey,paintTargetDigest} from '../src/paint-target.js';
import {stageNativeModifierPaint} from '../src/paint-modifier-bake.js';
import {captureColourResource} from '../src/paint-resource.js';
import {createPaintLayerStack,appendPaintLayer} from '../src/paint-layer-stack.js';
import {captureLayeredColourResource} from '../src/paint-layer-resource.js';
import {captureRoughnessResource} from '../src/roughness-resource.js';
import {captureMetalnessResource} from '../src/metalness-resource.js';
import {captureOpacityResource} from '../src/opacity-resource.js';
import {subdBaseForUV} from '../src/uv-subd-preparation.js';
import {mirrorBaseForUV} from '../src/uv-mirror-preparation.js';

const owner={topologySignature:signature},opts={retainNativeUVs:true,retainNativePaint:true,shareMirroredUVs:true};
async function fixture(settings){
 const s=decodeBoxlabScene(JSON.parse(fs.readFileSync(new URL('fixtures/native-uv-bake-r5.boxlab',import.meta.url))),( ...a)=>new EditableMesh(...a));const o=s.objects[0],mesh=o.mesh;
 const binding=await paintTargetDigest(paintTargetKey(o,mesh,owner)),width=16,height=16,pixels=new Uint8Array(width*height*4).fill(255),overlay=pixels.slice();
 for(let i=0;i<width*height;i++){pixels[i*4]=i;overlay[i*4+1]=i;}
 const base=captureColourResource({width,height,pixels,binding});
 o.colourPaint=captureLayeredColourResource(appendPaintLayer(createPaintLayerStack(base),{id:'detail',name:'Detail',pixels:overlay,mask:{enabled:true,inverted:false,pixels:new Uint8Array(width*height).map((_,i)=>i)}}));
 const scalar=n=>({width,height,binding,pixels:new Uint8Array(width*height).fill(n)});
 o.roughnessPaint=captureRoughnessResource(scalar(32));o.metalnessPaint=captureMetalnessResource(scalar(64));o.opacityPaint=captureOpacityResource(scalar(128));o.settings=settings;
 return {o,s};
}
test('native painted Mirror and all SubD modes keep every authored resource byte, including layer mask, updating only binding',async()=>{
 for(const settings of [{mirror:{x:true}},{mirror:{x:true},subd:true,subdLevel:1},{subd:true,subdLevel:1},{subd:true,subdLevel:1,subdFlat:true},{subd:true,subdLevel:1,subdFlat:true,subdAxes:[1,0,0]}]){
  const {o,s}=await fixture(settings),before=encodeBoxlabScene(s),result=(settings.subd?subdBaseForUV:mirrorBaseForUV)(o,o.mesh,signature,opts);
  assert(result.ok,result.reason);
  const rebind=await stageNativeModifierPaint(o,o.mesh,result,owner);assert(rebind.ok,rebind.reason);
  assert.deepEqual(encodeBoxlabScene(s),before);
  const baked={...o,...rebind.replacements,mesh:result.mesh,glbPassthrough:result.payload,settings:{}},actual=encodeBoxlabScene({...s,objects:[baked]});
  const digest=await paintTargetDigest(paintTargetKey(baked,baked.mesh,owner));assert.notEqual(digest,o.colourPaint.binding);
  for(const field of ['colourPaintPool','roughnessPaintPool','metalnessPaintPool','opacityPaintPool']){
   const expect=JSON.parse(JSON.stringify(before[field]).replaceAll(o.colourPaint.binding,digest));assert.deepEqual(actual[field],expect);
  }
  const reopened=decodeBoxlabScene(actual,(...a)=>new EditableMesh(...a)).objects[0];assert.equal(reopened.colourPaint.binding,digest);assert.deepEqual(reopened.colourPaint.layers.layers[0].mask.pixels,o.colourPaint.layers.layers[0].mask.pixels);
 }
});
test('painted topology bake refuses stale scalar binding, invalid colour and unapproved reflected sharing without mutation',async()=>{
 for(const change of [o=>{o.opacityPaint={...o.opacityPaint,binding:'0'.repeat(64)}},o=>{o.colourPaint={...o.colourPaint,pixels:new Uint8Array(5)}}]){
  const {o}=await fixture({mirror:{x:true}});change(o);const refs=[o.colourPaint,o.opacityPaint,o.glbPassthrough],result=mirrorBaseForUV(o,o.mesh,signature,opts);assert(result.ok);
  assert.equal((await stageNativeModifierPaint(o,o.mesh,result,owner)).ok,false);assert.deepEqual([o.colourPaint,o.opacityPaint,o.glbPassthrough],refs);
 }
 const {o}=await fixture({mirror:{x:true}});assert.equal(mirrorBaseForUV(o,o.mesh,signature,{...opts,shareMirroredUVs:false}).ok,false);
 // A resource replacement while digest is in flight is rejected, even if
 // topology and the original atlas remain unchanged.
 const result=mirrorBaseForUV(o,o.mesh,signature,opts),pending=stageNativeModifierPaint(o,o.mesh,result,owner);o.opacityPaint={...o.opacityPaint};assert.match((await pending).reason,/changed/);
});

test('opaque v1 and retained image v3 maintain exact owned source data and projection settings',async()=>{
 const {appendImagePaintLayer}=await import('../src/paint-layer-stack.js');
 const {encodeNomadColourPNG}=await import('../src/nomad-scalar-png.js');
 const {paintImagePlacementFromCamera}=await import('../src/paint-image-placement.js');
 const THREE=await import('three');
 for(const version of [1,3]){
  const {o,s}=await fixture({subd:true,subdLevel:1});
  const base=o.colourPaint.layers.base;
  if(version===1)o.colourPaint=base;
  else{
   const pixels=base.pixels.slice(),encoded=await encodeNomadColourPNG(pixels,16,16),camera=new THREE.PerspectiveCamera(45,1.5,.1,100);
   camera.position.z=5;camera.lookAt(0,0,0);
   const image={version:1,source:{version:1,mime:'image/png',width:16,height:16,rowOrder:'image-top-first',colourSpace:'srgb',alpha:'straight',encoded,pixels},placement:paintImagePlacementFromCamera(camera,{centre:[.1,-.2],size:[1.2,.8],rotation:.4}),objectToWorld:new THREE.Matrix4().makeTranslation(1,2,3).toArray()};
   o.colourPaint=captureLayeredColourResource(appendImagePaintLayer(o.colourPaint.layers,{id:'photo',name:'Photo',image,pixels,opacity:.5}));
  }
  const before=encodeBoxlabScene(s),result=subdBaseForUV(o,o.mesh,signature,opts),staged=await stageNativeModifierPaint(o,o.mesh,result,owner);assert(staged.ok,staged.reason);
  const baked={...o,...staged.replacements,mesh:result.mesh,glbPassthrough:result.payload,settings:{}},actual=encodeBoxlabScene({...s,objects:[baked]});
  assert.equal(baked.colourPaint.version,version);
  assert.deepEqual(actual.colourPaintPool,JSON.parse(JSON.stringify(before.colourPaintPool).replaceAll(o.colourPaint.binding,baked.colourPaint.binding)));
 }
});

test('actual NOM image channels retain exact baked atlas bytes after combined native SubD/Mirror',async()=>{
 const {buildNomadProjectWithMaps}=await import('../src/nomad-packed-maps.js');
 const {readNomadProject}=await import('../src/nomad-export-core.js');
 const {inspectPNG}=await import('./helpers/png-inspect.mjs');
 const {o}=await fixture({subd:true,subdLevel:1,mirror:{x:true}}),width=512,height=512,binding=o.colourPaint.binding;
 // Opaque atlas without gutter changes; independent varying scalar channels.
 const pixels=new Uint8Array(width*height*4);
 for(let i=0;i<width*height;i++)pixels.set([11,132,203,255],i*4);
 o.colourPaint=captureColourResource({width,height,binding,pixels});
 const scalar=n=>({width,height,binding,pixels:Uint8Array.from({length:width*height},(_,i)=>(i+Math.floor(i/width)*13+n)%256)});
 o.roughnessPaint=captureRoughnessResource(scalar(32));o.metalnessPaint=captureMetalnessResource(scalar(64));o.opacityPaint=captureOpacityResource(scalar(128));
 const result=subdBaseForUV(o,o.mesh,signature,opts),staged=await stageNativeModifierPaint(o,o.mesh,result,owner);assert(staged.ok,staged.reason);
 const baked={...o,...staged.replacements,mesh:result.mesh,glbPassthrough:result.payload,settings:{}};
 const out=await buildNomadProjectWithMaps([baked],fs.readFileSync(new URL('../src/templates/nomad-tube.nom',import.meta.url)),owner);
 const parsed=readNomadProject(out.bytes),m=parsed.json.materials[parsed.json.meshes[0].material];
 for(const [slot,channel,field] of [['roughness',1,'roughnessPaint'],['metalness',2,'metalnessPaint'],['opacity',1,'opacityPaint']]){
  const image=parsed.json.images[m.textures[slot].index],png=inspectPNG(parsed.bin.slice(image.offset,image.offset+image.length));
  const data=o[field].pixels;
  assert.equal(png.width,width);assert.equal(png.height,height);
  // The NOM writer's existing UV-v0-first row-order convention is verified independently.
  for(let y=0;y<height;y++)for(let x=0;x<width;x++)assert.equal(png.rgba[(y*width+x)*4+channel],data[y*width+x]);
 }
 const image=parsed.json.images[m.textures.color.index],png=inspectPNG(parsed.bin.slice(image.offset,image.offset+image.length));assert.deepEqual(png.rgba,pixels);
});
