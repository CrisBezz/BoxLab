import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import {deflateSync} from 'node:zlib';
import {crc,inspectPNG} from './helpers/png-inspect.mjs';
import {EditableMesh} from '../src/mesh.js';
import {buildNomadProject,readNomadProject} from '../src/nomad-export-core.js';
import {splitNomadPackedImage,buildNomadProjectWithMaps} from '../src/nomad-packed-maps.js';
import {createBoxUV,rotateImportedUV} from '../src/imported-uv-edit.js';
import {encodeProjectGLB,decodeProjectGLB} from '../src/project-glb-resources.js';
import {glbOwnerRuntime} from './helpers/glb-owner-runtime.mjs';
const template=fs.readFileSync(new URL('../src/templates/nomad-tube.nom',import.meta.url)),signature=glbOwnerRuntime().c.topologySignature,options={topologySignature:signature},history={capture:()=>({}),checkpointSnapshot:()=>true};
const donor=JSON.parse(fs.readFileSync(new URL('./fixtures/nomad-full-material-donor-885.json',import.meta.url)));
const pixels=new Uint8ClampedArray([201,17,230,255,91,222,7,255,38,99,150,255,77,0,255,255]);
// Browser transport adapter only: real unpacking and real native writer. PNG
// source fixture encoder/inspector use Node zlib. Production scalar PNG compression
// is real; only browser decoder/canvas readback is adapted.
function chunk(type,data){const tag=Buffer.from(type),out=Buffer.alloc(data.length+12);out.writeUInt32BE(data.length);tag.copy(out,4);Buffer.from(data).copy(out,8);out.writeUInt32BE(crc(out.subarray(4,-4)),out.length-4);return out;}
function png(data=pixels,width=2,height=2){const head=Buffer.alloc(13);head.writeUInt32BE(width);head.writeUInt32BE(height,4);head[8]=8;head[9]=6;const raw=Buffer.alloc(height*(width*4+1));for(let y=0;y<height;y++)Buffer.from(data.subarray(y*width*4,(y+1)*width*4)).copy(raw,y*(width*4+1)+1);return new Uint8Array(Buffer.concat([Buffer.from([137,80,78,71,13,10,26,10]),chunk('IHDR',head),chunk('IDAT',deflateSync(raw)),chunk('IEND',Buffer.alloc(0))]));}
function readPNG(bytes){return [...inspectPNG(bytes).rgba];}
function fixture(){const mesh=EditableMesh.cube(2),o={id:1,name:'Packed',mesh,settings:{}};assert(createBoxUV(o,mesh,signature,history).ok);o.glbPassthrough={...o.glbPassthrough,source:'glb',materialIndices:[0],materials:[{pbrMetallicRoughness:{metallicRoughnessTexture:{index:0},roughnessFactor:.65,metallicFactor:.4,baseColorFactor:[.2,.3,.4,1]}}],textures:[{source:0}],images:[{definition:{mimeType:'image/png',name:'Packed.png'},data:png()}]};return o;}
async function browser(run,{rgba=pixels,decodeError=false,encodeError=false,badSize=false,mime='image/png',dom=false}={}){
 const old={createImageBitmap:globalThis.createImageBitmap,OffscreenCanvas:globalThis.OffscreenCanvas,document:globalThis.document,CompressionStream:globalThis.CompressionStream};const calls={decodes:0,closes:0,canvases:[],encodes:0};
 globalThis.createImageBitmap=async(blob,opts)=>{calls.decodes++;assert.equal(blob.type,mime);assert.deepEqual(opts,{colorSpaceConversion:'none',premultiplyAlpha:'none',imageOrientation:'from-image'});if(decodeError)throw Error('decode failed');return {width:badSize?1:2,height:2,close(){calls.closes++;}};};
 if(encodeError)globalThis.CompressionStream=class{constructor(){throw Error('encode failed');}};
 globalThis.OffscreenCanvas=class{constructor(w,h){this.width=w;this.height=h;calls.canvases.push(this);}getContext(type,opts){assert.equal(type,'2d');assert.equal(opts.colorSpace,'srgb');return {drawImage(){},getImageData:()=>({data:new Uint8ClampedArray(rgba)}),createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4)}),putImageData:p=>this.output=p.data.slice()};}async convertToBlob(){calls.encodes++;if(encodeError)throw Error('encode failed');return new Blob([png(this.output,this.width,this.height)],{type:'image/png'});}};
 if(dom){const Canvas=globalThis.OffscreenCanvas;delete globalThis.OffscreenCanvas;globalThis.document={createElement:()=>{const canvas=new Canvas(0,0);canvas.toBlob=callback=>canvas.encode().then(callback);canvas.encode=canvas.convertToBlob;canvas.convertToBlob=undefined;return canvas;}};}
 try{return await run(calls);}finally{for(const k of Object.keys(old))if(old[k]===undefined)delete globalThis[k];else globalThis[k]=old[k];}
}
const field=(p,f)=>p.bin.slice(f.offset,f.offset+f.length);
function checkMaps(p){const material=p.json.materials[p.json.meshes[0].material];for(const [slot,c] of [['roughness',1],['metalness',2]]){const info=material.textures[slot],f=p.json.images[info.index];assert.equal(f.type,'image/png');assert.equal(f.offset%4,0);const actual=readPNG(field(p,f)),expected=[];for(let i=0;i<pixels.length;i+=4)expected.push(pixels[i+c],pixels[i+c],pixels[i+c],255);assert.deepEqual(actual,expected);for(const [key,value] of Object.entries(donor.slots[slot]))if(!['index','name'].includes(key))assert.deepEqual(info[key],value);}assert.equal(material.factorRoughness,.65);assert.equal(material.factorMetalness,.4);return material;}
test('886 packed G/B become distinct original-resolution grayscale PNGs with donor slots/factors and unchanged native geometry/UV/source bytes',async()=>browser(async calls=>{
 const o=fixture(),before=encodeProjectGLB(o.glbPassthrough),baseline={...o,glbPassthrough:{...o.glbPassthrough,materials:[{}]}},plain=readNomadProject(buildNomadProject([baseline],template,options).bytes),out=await buildNomadProjectWithMaps([o],template,options),p=readNomadProject(out.bytes);checkMaps(p);assert.equal(out.roughnessTextureObjects,1);assert.equal(out.metalnessTextureObjects,1);assert.equal(out.colourTextureObjects,0);assert.equal(p.json.images.length,2);assert.equal(new DataView(out.bytes.buffer).getUint32(12,true),7);
 for(const key of ['vertices','normals','uvs','faces','faces_uv','faces_group'])assert.deepEqual(field(p,p.json.meshes[0][key]),field(plain,plain.json.meshes[0][key]));assert.deepEqual(encodeProjectGLB(o.glbPassthrough),before);assert.equal(calls.decodes,1);assert.equal(calls.closes,1);assert.equal(calls.encodes,0);assert.equal(calls.canvases[0].width,1);
}));
test('886 all five core map slots coexist and shared packed source converts once across independent objects; project and selected UV edits retain bindings',async()=>browser(async calls=>{
 const a=fixture(),p=a.glbPassthrough,m=p.materials[0];m.pbrMetallicRoughness.baseColorTexture={index:0};m.normalTexture={index:0,scale:.2};m.emissiveTexture={index:0};m.emissiveFactor=[.1,.4,.8];assert(rotateImportedUV(a,a.mesh,signature,history,{island:0,payload:p}).ok);a.glbPassthrough=decodeProjectGLB(encodeProjectGLB(a.glbPassthrough));const before=encodeProjectGLB(a.glbPassthrough),b={...a,id:2,name:'Second'},out=await buildNomadProjectWithMaps([a,b],template,options),n=readNomadProject(out.bytes);const material=checkMaps(n);assert.deepEqual(Object.keys(material.textures).sort(),['color','emissive','metalness','normal','roughness']);assert.equal(n.json.images.length,3);assert.equal(calls.decodes,1);for(const slot of ['color','normal','emissive'])assert.deepEqual(field(n,n.json.images[material.textures[slot].index]),a.glbPassthrough.images[0].data);assert.equal(out.normalTextureObjects,2);assert.equal(out.emissiveTextureObjects,2);assert.equal(out.roughnessTextureObjects,2);assert.equal(out.metalnessTextureObjects,2);assert.deepEqual(encodeProjectGLB(a.glbPassthrough),before);
}));
test('886 snapshot isolates in-flight packed export from later scene geometry/UV/settings replacement; plain sources need no conversion APIs',async()=>{
 const o=fixture(),before=o.mesh.vertices[0].x,originalPayload=o.glbPassthrough;let resume;const pending=new Promise(r=>resume=r),maps={roughness:{choice:{data:png(),mime:'image/png'}},metalness:{choice:{data:png(),mime:'image/png'}}};const result=buildNomadProjectWithMaps([o],pending,options,async()=>maps);o.mesh.vertices[0].x+=10;o.glbPassthrough={};o.settings.mirror={x:true};resume(template);const p=readNomadProject((await result).bytes);assert.equal(new DataView(field(p,p.json.meshes[0].vertices).buffer).getFloat32(0,true),before);assert.equal(p.json.meshes[0].count_face,6);assert.equal(originalPayload.images[0].data.length,png().length);
 const plain={name:'Plain',mesh:EditableMesh.cube(2),settings:{}};const a=await buildNomadProjectWithMaps([plain],template,options);assert.deepEqual(a.bytes,buildNomadProject([plain],template,options).bytes);
});
test('886 packed metadata, samplers, factors, UVs and map-budget refusals cannot silently drop source maps',async()=>{
 for(const change of [p=>p.materials[0].pbrMetallicRoughness.metallicRoughnessTexture.texCoord=1,p=>p.materials[0].pbrMetallicRoughness.metallicRoughnessTexture.extensions={KHR_texture_transform:{}},p=>p.materials[0].pbrMetallicRoughness.metallicFactor=-1,p=>p.materials[0].alphaMode='BLEND',p=>p.materialIndices=[0,1],p=>{p.samplers=[{wrapS:33071}];p.textures[0].sampler=0;},p=>p.images[0].data=null]){const o=fixture();change(o.glbPassthrough);await assert.rejects(buildNomadProjectWithMaps([o],template,options),/NOMAD/);}
 const o=fixture();assert.throws(()=>buildNomadProject([o],template,options),/conversion/);await assert.rejects(buildNomadProjectWithMaps([o],template,{...options,subd:true}),/Base/);
 for(const change of [p=>p.uvCorners=null,p=>p.uvTopologySignature='stale']){const o=fixture();change(o.glbPassthrough);await assert.rejects(buildNomadProjectWithMaps([o],template,options,async()=>({roughness:{choice:{data:png(),mime:'image/png'}},metalness:{choice:{data:png(),mime:'image/png'}}})),/UV/);}
 const objects=Array.from({length:4},(_,i)=>{const o=fixture();o.glbPassthrough.images[0].data[40]=i;return o;});let serial=0;const large=()=>{const data=new Uint8Array(4*1024*1024);data[100]=++serial;return{choice:{data,mime:'image/png'}};};await assert.rejects(buildNomadProjectWithMaps(objects,template,options,async()=>({roughness:large(),metalness:large()})),/24 MB/);
 await assert.rejects(buildNomadProjectWithMaps([fixture()],template,options,async()=>({roughness:{choice:{data:new Uint8Array(8*1024*1024+1),mime:'image/png'}},metalness:{choice:{data:png(),mime:'image/png'}}})),/8 MB/);
});
test('886 bounded original-resolution decode rejects large/16-bit/oriented/translucent input and releases bitmap/canvas on failure',async()=>{
 const choice={data:png(),mime:'image/png'};for(const edit of [a=>new DataView(a.buffer).setUint32(16,2049),a=>a[24]=16]){const a=choice.data.slice();edit(a);await browser(async c=>{await assert.rejects(splitNomadPackedImage({...choice,data:a}),/2048|8-bit/);assert.equal(c.decodes,0);});}
 const oriented=new Uint8Array(Buffer.concat([Buffer.from(choice.data).subarray(0,33),chunk('eXIf',Buffer.alloc(1)),Buffer.from(choice.data).subarray(33)]));await assert.rejects(splitNomadPackedImage({...choice,data:oriented}),/orientation/);
 await browser(async c=>{await assert.rejects(splitNomadPackedImage(choice),/decode failed/);assert.equal(c.closes,0);},{decodeError:true});
 for(const config of [{badSize:true},{encodeError:true},{rgba:new Uint8ClampedArray([...pixels.subarray(0,3),128,...pixels.subarray(4)])}])await browser(async c=>{await assert.rejects(splitNomadPackedImage(choice),/dimensions|encode failed|opaque/);assert.equal(c.closes,1);for(const canvas of c.canvases)assert.equal(canvas.width,1);},config);
});
test('886 actual File NOMAD waits for channel conversion, reports both maps, downloads real native PNGs and restores button on decode failure',async()=>browser(async()=>{
 const o=fixture(),saves=[],status={},source=fs.readFileSync(new URL('../src/export-as-panel.js',import.meta.url),'utf8'),c={URL,Blob,shareButton:{disabled:false},status,note:{},nameInput:{value:'Packed'},cleanName:x=>x,objects:()=>[o],geometry:'base',buildNomadProjectWithMaps,fetch:async()=>({ok:true,arrayBuffer:async()=>template}),downloadBlob:(...args)=>saves.push(args)};vm.createContext(c);vm.runInContext(source.slice(source.indexOf('function updateNote(){'),source.indexOf('function extension()')).replace('import.meta.url',"'https://example.test/src/export-as-panel.js'"),c);const old=globalThis.__boxlabExportAs;globalThis.__boxlabExportAs={topologySignature:signature};try{await c.exportNomad();assert.equal(saves.length,1);assert.equal(saves[0][1],'Packed.nom');assert.equal(saves[0][0].type,'application/x-nomad-sculpt');checkMaps(readNomadProject(await saves[0][0].arrayBuffer()));assert.match(status.textContent,/roughness maps 1/);assert.match(status.textContent,/metalness maps 1/);assert.equal(c.shareButton.disabled,false);o.glbPassthrough.images[0].data[24]=16;await c.exportNomad();assert.equal(saves.length,1);assert.match(status.textContent,/export failed/);assert.equal(c.shareButton.disabled,false);}finally{globalThis.__boxlabExportAs=old;}
}));

test('886 JPEG header dimensions/orientation guards and DOM canvas readback without the platform PNG encoder preserve the same G/B pixel values',async()=>{
 const jpeg=new Uint8Array([255,216,255,192,0,11,8,0,2,0,2,1,1,17,0,255,218,0,2]);
 await browser(async c=>{const maps=await splitNomadPackedImage({mime:'image/jpeg',data:jpeg});assert.equal(c.decodes,1);assert.equal(c.closes,1);assert.equal(readPNG(maps.roughness.choice.data)[0],17);assert.equal(readPNG(maps.metalness.choice.data)[0],230);},{mime:'image/jpeg'});
 const exif=new Uint8Array([255,216,255,225,0,8,69,120,105,102,0,0,...jpeg.subarray(2)]);await assert.rejects(splitNomadPackedImage({mime:'image/jpeg',data:exif}),/orientation/);
 const large=jpeg.slice();new DataView(large.buffer).setUint16(9,4096);await assert.rejects(splitNomadPackedImage({mime:'image/jpeg',data:large}),/2048/);
 await browser(async c=>{const maps=await splitNomadPackedImage({mime:'image/png',data:png()});assert.equal(readPNG(maps.roughness.choice.data)[0],17);assert.equal(c.encodes,0);assert.equal(c.canvases[0].width,1);},{dom:true});
});
test('1427 NOM keeps the authored solid finish of AO-only input, names omitted occlusion, and excludes hidden parts',async()=>{
 const o=fixture(),p=o.glbPassthrough,m=p.materials[0],original=m.pbrMetallicRoughness;
 o.name='Sage liner';delete original.metallicRoughnessTexture;m.occlusionTexture={index:0,strength:.7};
 const before=encodeProjectGLB(p),without={...o,glbPassthrough:{...p,materials:[{pbrMetallicRoughness:{...original}}]}};
 const hidden={...o,id:2,name:'Hidden AO',visible:false};
 const result=await buildNomadProjectWithMaps([o,hidden],template,{...options,allowGeometryFallback:true});
 const standard=await buildNomadProjectWithMaps([without],template,{...options,allowGeometryFallback:true});
 assert.deepEqual(result.bytes,standard.bytes);
 assert.deepEqual(result.omittedOcclusionObjects,['Sage liner']);assert.deepEqual(standard.omittedOcclusionObjects,[]);
 const n=readNomadProject(result.bytes);const material=n.json.materials[n.json.meshes[0].material];
 assert.deepEqual(material.color,[.2,.3,.4]);assert.equal(material.roughness,.65);assert.equal(material.metalness,.4);
 assert(!material.textures?.occlusion);assert.deepEqual(encodeProjectGLB(p),before);
});
