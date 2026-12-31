import test from 'node:test';import assert from 'node:assert/strict';
import {deflateSync} from 'node:zlib';
import {crc} from './helpers/png-inspect.mjs';
import {inspectPaintImage} from '../src/paint-image-source.js';
import {EditableMesh} from '../src/mesh.js';
import {createBoxUV} from '../src/imported-uv-edit.js';
import {meshTopologySignature as sig} from '../src/mesh-topology-signature.js';
import {prepareMaterialSlot,defaultMaterialDraft,buildMaterialSlotsPayload,existingMaterialDraft,materialSlotsError,applyMaterialSlots} from '../src/uv-material-slots.js';
import {encodeNomadColourPNG,encodeNomadDataPNG,decodeNomadHeightPNG,decodeNomadColourPixels} from '../src/nomad-scalar-png.js';
import {nomadLitSurfaceSource,nomadPBRSurfaceSources} from '../src/nomad-material-resource.js';
import {nomadPBRFixture} from './helpers/nomad-pbr-fixture.mjs';
import {encodeBoxlabScene,decodeBoxlabScene} from '../src/boxlab-project-codec.js';
import {buildNomadProject,readNomadProject} from '../src/nomad-export-core.js';
import {glbOwnerRuntime,decodeGLB} from './helpers/glb-owner-runtime.mjs';
globalThis.self=globalThis;globalThis.createImageBitmap=async blob=>{const p=inspectPaintImage(new Uint8Array(await blob.arrayBuffer()));return {width:p.width,height:p.height,close(){}};};
const history={capture:()=>({}),checkpointSnapshot:()=>true};
function fixture(){const mesh=EditableMesh.cube(),object={id:1,name:'PBR material',visible:true,mesh,settings:{}};createBoxUV(object,mesh,sig,history);return object;}
function chunk(name,bytes=Buffer.alloc(0)){const a=Buffer.alloc(bytes.length+12);a.writeUInt32BE(bytes.length);a.write(name,4);Buffer.from(bytes).copy(a,8);a.writeUInt32BE(crc(a.subarray(4,-4)),a.length-4);return a;}
function height16(){const header=Buffer.alloc(13);header.writeUInt32BE(16);header.writeUInt32BE(16,4);header[8]=16;const rows=Buffer.alloc(33*16);for(let y=0;y<16;y++)for(let x=0;x<16;x++)rows.writeUInt16BE((y*9137+x*241+17)%65536,y*33+1+x*2);return new Uint8Array(Buffer.concat([Buffer.from([137,80,78,71,13,10,26,10]),chunk('IHDR',header),chunk('IDAT',deflateSync(rows)),chunk('IEND')]));}
function pixels(){const rgba=new Uint8Array(16*16*4);for(let i=0;i<256;i++)rgba.set([i,i,i,255],i*4);return rgba;}
async function opacitySlot(){return prepareMaterialSlot('opacity',await encodeNomadDataPNG(pixels(),16,16),'Opacity.png');}
test('PBR opacity and displacement use separate scalar planes; native gray16 is exact, invalid alpha and gray16 opacity refused',async()=>{
 const data=height16(),height=await prepareMaterialSlot('displacement',data,'Height.png');assert.equal(height.data,data);
 assert.equal((await decodeNomadHeightPNG(height.data)).samples[0],17);
 await assert.rejects(prepareMaterialSlot('opacity',data),/grayscale8/);
 const alpha=await opacitySlot();assert.deepEqual([...((await decodeNomadHeightPNG(alpha.data)).samples)],Array.from({length:256},(_,i)=>i));
 const bad=pixels();bad[2]=9;await assert.rejects(prepareMaterialSlot('displacement',await encodeNomadDataPNG(bad,16,16)),/grayscale/);
});
test('old opaque material representation remains byte-equivalent; new uniform opacity and scalar map share prior native preview owner',async()=>{
 const o=fixture(),draft=await defaultMaterialDraft(),p=buildMaterialSlotsPayload(o.glbPassthrough,draft).payload;
 assert.deepEqual(Object.keys(p.nomadMaterial.textures),['color']);assert.deepEqual(p.nomadMaterial,{name:'BoxLab PBR slots',material_type:'opaque',factorColor:[1,1,1],opacity:1,factorOpacity:1,roughness:.5,metalness:0,factorRoughness:.5,factorMetalness:0,factorNormal:1,normal_neg_y:false,factorEmissive:[1,1,1],factorEmissiveStrength:1,textures:{color:{index:0,name:'White.png',projection:'uv',offset:[0,0],rotation:0,scale:[1,1],wrapS:'repeat',wrapT:'repeat',minFilter:'auto',magFilter:'auto'}}});
 assert.deepEqual(buildMaterialSlotsPayload(p,existingMaterialDraft(p)).payload,p);
 draft.values.opacity=.4;let payload=buildMaterialSlotsPayload(p,draft).payload;assert.equal(payload.nomadMaterial.material_type,'blending');assert.equal(nomadLitSurfaceSource(payload).opacity,.4);
 draft.maps.opacity=await opacitySlot();payload=buildMaterialSlotsPayload(p,draft).payload;const source=nomadLitSurfaceSource(payload),map=nomadPBRSurfaceSources(payload,source).opacity;
 assert.equal(source.opacity,1);assert.equal(source.colourAlpha,false);assert.equal(map.factor,.4);assert.equal(map.choice.data,draft.maps.opacity.data);assert.equal(map.choice.linear,true);assert.equal(map.choice.grayscale,true);
 assert.deepEqual(buildMaterialSlotsPayload(payload,existingMaterialDraft(payload)).payload,payload);
});
test('native authoring, project roundtrip and NOM export retain exact opacity and gray16 displacement map bytes and native settings; GLB explicitly refuses displacement',async()=>{
 const o=fixture(),base=o.glbPassthrough,draft=await defaultMaterialDraft(),{objects,template}=await nomadPBRFixture(),source=objects[1].glbPassthrough;
 for(const slot of ['normal','roughness','metalness'])draft.maps[slot]=await prepareMaterialSlot(slot,source.images[source.nomadMaterial.textures[slot].index].data,slot+'.png');
 draft.maps.emissive=await prepareMaterialSlot('emissive',source.images[0].data,'emissive.png');
 draft.maps.opacity=await opacitySlot();draft.maps.displacement=await prepareMaterialSlot('displacement',height16(),'Height16.png');draft.values.opacity=.35;draft.values.displacement=.2;draft.values.displacementMid=.4;
 const expected={object:o,mesh:o.mesh,payload:base,signature:sig(o.mesh)};
 assert.deepEqual(applyMaterialSlots(o,o.mesh,sig,history,expected,draft),{ok:true,changed:true});
 const reopened=decodeBoxlabScene(encodeBoxlabScene({objects:[o]}),(...args)=>new EditableMesh(...args)).objects[0];
 assert.deepEqual(existingMaterialDraft(reopened.glbPassthrough),draft);assert.equal(materialSlotsError(reopened,reopened.mesh,sig),null);
 const result=buildNomadProject([reopened],template,{topologySignature:sig}),nom=readNomadProject(result.bytes),material=nom.json.materials[nom.json.meshes[0].material];
 assert.equal(result.displacementTextureObjects,1);assert.equal(result.opacityTextureObjects,1);assert.equal(material.factorDisplacement,.2);assert.equal(material.displacementMid,.4);assert.equal(material.displacementWorld,false);assert.equal(material.factorOpacity,.35);assert.equal(material.use_color_opacity,0);assert.equal(material.material_type,'blending');
 assert.deepEqual(Object.keys(material.textures),['color','normal','roughness','metalness','emissive','opacity','displacement']);
 for(const slot of Object.keys(draft.maps)){const im=nom.json.images[material.textures[slot].index];assert.deepEqual(new Uint8Array(nom.bin.subarray(im.offset,im.offset+im.length)),draft.maps[slot].data);assert.equal(material.textures[slot].projection,'uv');}
 const owner=glbOwnerRuntime();assert.equal(await owner.c.nativeFinishWithMaps(reopened.glbPassthrough),null);await assert.rejects(owner.build([reopened]),/cannot be preserved in GLB.*NOMAD/);
});
test('matching-dimension opacity uses existing GLB straight-alpha packing and independent exact opacity factor',async()=>{
 const o=fixture(),draft=await defaultMaterialDraft(),color=await encodeNomadColourPNG(pixels(),16,16);draft.maps.color=await prepareMaterialSlot('color',color);draft.maps.opacity=await opacitySlot();draft.values.opacity=.45;
 const p=buildMaterialSlotsPayload(o.glbPassthrough,draft).payload;const owner=glbOwnerRuntime(),finish=await owner.c.nativeFinishWithMaps(p);
 assert.equal(finish.materials[0].alphaMode,'BLEND');assert.equal(finish.materials[0].pbrMetallicRoughness.baseColorFactor[3],.45);
 const image=finish.images[finish.textures[finish.materials[0].pbrMetallicRoughness.baseColorTexture.index].source],expected=pixels();for(let i=0;i<256;i++)expected[i*4+3]=i;
 assert.deepEqual((await decodeNomadColourPixels(image.data)).rgba,expected);
 const {json}=decodeGLB((await owner.build([{...o,glbPassthrough:p}])).buffer);const actual=json.materials[json.meshes[0].primitives[0].material];assert.equal(actual.alphaMode,'BLEND');assert.equal(actual.pbrMetallicRoughness.baseColorFactor[3],.45);
});
