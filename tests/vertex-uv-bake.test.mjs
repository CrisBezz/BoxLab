import test from 'node:test';
import assert from 'node:assert/strict';
import {EditableMesh} from '../src/mesh.js';
import {newVertexPaint,vertexPaintDraft} from '../src/vertex-paint-core.js';
import {vertexUVBakeStage,rasterVertexUV,buildVertexUVMaterial,commitVertexUVMaterial,vertexUVBakeCurrent} from '../src/vertex-uv-bake.js';
import {glbOwnerRuntime,decodeGLB} from './helpers/glb-owner-runtime.mjs';
import {decodeNomadColourPixels,decodeNomadHeightPNG} from '../src/nomad-scalar-png.js';
import {encodeBoxlabScene,decodeBoxlabScene} from '../src/boxlab-project-codec.js';
import {isPBRPaintObject,decodePBRPaintBase} from '../src/pbr-paint-layers.js';
import {buildNomadProjectWithMaps} from '../src/nomad-packed-maps.js';
import {readNomadProject} from '../src/nomad-export-core.js';
import fs from 'node:fs';
globalThis.self=globalThis;globalThis.createImageBitmap=async blob=>{const p=await decodeNomadColourPixels(new Uint8Array(await blob.arrayBuffer())).catch(()=>({width:512,height:512}));return {width:p.width,height:p.height,close(){}};};
const fixture=(faces=[[0,1,2]],uvs=[[[.1,.1],[.8,.1],[.1,.8]]],verts=[[0,0,0],[1,0,0],[0,1,0]])=>{
 const owner=glbOwnerRuntime().c,mesh=new EditableMesh(verts,faces),object={id:1,name:'Painted',kind:'editable',visible:true,settings:{},mesh,locked:true};
 object.vertexPaint=vertexPaintDraft(mesh,newVertexPaint(mesh),'roughness');
 if(uvs)object.glbPassthrough={version:1,source:'boxlab',uvTopologySignature:owner.topologySignature(mesh),uvCorners:uvs};
 return {owner,mesh,object};
};
test('Vertex bake samples linear RGB barycentrically then sRGB encodes, preserves scalar channels and fills only gutters',()=>{
 const {owner,mesh,object}=fixture();
 object.vertexPaint.rgb=[0,0,0,255,0,0,0,255,0];
 object.vertexPaint.roughness=[0,255,0];object.vertexPaint.metalness=[0,0,255];
 const stage=vertexUVBakeStage(object,mesh,owner),result=rasterVertexUV(stage,object.glbPassthrough.uvCorners),x=204,y=125,v=(y+.5)/512,u=(x+.5)/512,at=(y*512+x)*4,w1=(u-.1)/.7,w2=(v-.1)/.7;
 assert.equal(result.roughness[at],Math.round(w1*255));assert.equal(result.metalness[at],Math.round(w2*255));
 for(const [i,w] of [[0,w1],[1,w2]])assert.equal(result.colour[at+i],Math.round(255*(1.055*w**(1/2.4)-.055)));
 assert.equal(result.colour[at+2],0);assert.equal(result.colour[at+3],255);assert(result.count>60000);
 assert.equal(result.roughness[(51*512+49)*4],result.roughness[(51*512+51)*4],'near edge gutter receives same derived texel');
 assert.equal(result.colour[0],255,'far unused texel retains original default');
 assert.equal(object.glbPassthrough,stage.source);assert.equal(object.vertexPaint,stage.paint);
});
test('Exact authored UVs and original vertex resource remain unchanged until one Apply; resulting PBR is layered-paint and native/glTF export compatible',async()=>{
 const {owner,mesh,object}=fixture(),colour=object.vertexPaint.rgb,uv=object.glbPassthrough;
 for(let i=0;i<colour.length;i++)colour[i]=i*29%256;
 object.vertexPaint.roughness=[0,90,200];object.vertexPaint.metalness=[255,155,25];
 const stage=vertexUVBakeStage(object,mesh,owner),draft=await buildVertexUVMaterial(stage,uv.uvCorners);
 assert.equal(object.vertexPaint,stage.paint);assert.equal(object.glbPassthrough,uv);assert.deepEqual(draft.payload.uvCorners,uv.uvCorners);
 let checkpoint=0;const history={capture:()=>({...object,saved:object.vertexPaint}),checkpointSnapshot(before,live){assert.equal(before.saved,stage.paint);assert.equal(live,mesh);checkpoint++;return true;}};
 assert.equal(commitVertexUVMaterial(stage,draft,history).ok,true);assert.equal(checkpoint,1);assert.equal(object.vertexPaint,undefined);assert.equal(object.locked,false);assert.equal(object.mesh,mesh);assert(isPBRPaintObject(object));
 const base=await decodePBRPaintBase(object.glbPassthrough,{auxiliary:false}),sample=await decodeNomadColourPixels(draft.maps.color.data);
 assert.deepEqual(base.colour,sample.rgba);for(const slot of ['roughness','metalness'])assert.deepEqual(base.scalars[slot],(await decodeNomadHeightPNG(draft.maps[slot].data)).samples);
 const saved=encodeBoxlabScene({objects:[object],activeId:1,selected:[1],multi:false,groups:[]}),loaded=decodeBoxlabScene(JSON.parse(JSON.stringify(saved)),(...args)=>new EditableMesh(...args)).objects[0];
 assert.deepEqual(loaded.glbPassthrough.uvCorners,uv.uvCorners);assert.deepEqual(loaded.glbPassthrough.images.map(i=>i.data),object.glbPassthrough.images.map(i=>i.data));assert.equal(loaded.vertexPaint,undefined);
 const nom=readNomadProject((await buildNomadProjectWithMaps([object],fs.readFileSync(new URL('../src/templates/nomad-tube.nom',import.meta.url)),{topologySignature:owner.topologySignature})).bytes),m=nom.json.materials[nom.json.meshes[0].material];
 for(const slot of ['color','roughness','metalness'])assert(m.textures[slot],slot);
 const glb=decodeGLB((await owner.buildGLB([object],false)).buffer),g=glb.json.materials[glb.json.meshes[0].primitives[0].material].pbrMetallicRoughness;
 assert(g.baseColorTexture&&g.metallicRoughnessTexture);assert.equal(g.roughnessFactor,1);assert.equal(g.metallicFactor,1);
 const encodedImage=slot=>{const texture=glb.json.textures[slot.index],image=glb.json.images[texture.source],view=glb.json.bufferViews[image.bufferView];return glb.bin.subarray(view.byteOffset||0,(view.byteOffset||0)+view.byteLength);};
 const packed=await decodeNomadColourPixels(encodedImage(g.metallicRoughnessTexture));
 for(let i=0;i<base.scalars.roughness.length;i++){assert.equal(packed.rgba[i*4+1],base.scalars.roughness[i]);assert.equal(packed.rgba[i*4+2],base.scalars.metalness[i]);}
 assert.deepEqual((await decodeNomadColourPixels(encodedImage(g.baseColorTexture))).rgba,base.colour);
});
test('Overlapping, tiny, stale or non-affine UVs refuse atomically without touching paint/history',async()=>{
 const f=fixture([[0,1,2],[3,4,5]],Array(2).fill([[.1,.1],[.8,.1],[.1,.8]]),[[0,0,0],[1,0,0],[0,1,0],[2,0,0],[3,0,0],[2,1,0]]);
 const stage=vertexUVBakeStage(f.object,f.mesh,f.owner),p=f.object.vertexPaint;assert.throws(()=>rasterVertexUV(stage,stage.source.uvCorners),/overlap/i);assert.equal(f.object.vertexPaint,p);
 const tiny=fixture(undefined,[[[.1,.1],[.10001,.1],[.1,.10001]]]);assert.throws(()=>rasterVertexUV(vertexUVBakeStage(tiny.object,tiny.mesh,tiny.owner),tiny.object.glbPassthrough.uvCorners),/texel/i);
 const valid=fixture(),s=vertexUVBakeStage(valid.object,valid.mesh,valid.owner),draft=await buildVertexUVMaterial(s,s.source.uvCorners);valid.object.vertexPaint.rgb[0]=99;
 assert.equal(vertexUVBakeCurrent(s),false);assert.equal(commitVertexUVMaterial(s,draft,{capture(){assert.fail('stale candidate checkpoint');}}).ok,false);assert.equal(valid.object.glbPassthrough,s.source);assert.equal(valid.object.vertexPaint.rgb[0],99);
 const quad=fixture([[0,3,2,1]],[[[.1,.1],[.1,.8],[.9,.8],[.8,.1]]],[[0,0,0],[1,0,0],[1,1,.1],[0,1,0]]);
 const q=vertexUVBakeStage(quad.object,quad.mesh,quad.owner);
 // Reverse winding exercises the actual export owner's differing diagonal.
 assert(q.input.triangles.some(t=>![[0,3,2],[0,2,1]].some(a=>a.every(i=>t.ids.includes(i)))));assert.throws(()=>rasterVertexUV(q,q.source.uvCorners),/non-affine/i);
});
test('1024 bake remains within existing editable texture budgets and preserves native UVs',async()=>{
 const {object,mesh,owner}=fixture();
 const stage=vertexUVBakeStage(object,mesh,owner,1024),candidate=await buildVertexUVMaterial(stage,stage.source.uvCorners);
 const base=await decodePBRPaintBase(candidate.payload,{auxiliary:false});
 assert.equal(base.size,1024);assert.equal(base.colour.length,1024*1024*4);
 assert.equal(base.scalars.roughness.length,1024*1024);assert.equal(base.scalars.metalness.length,1024*1024);
 assert.equal(candidate.payload.uvCorners,stage.source.uvCorners);assert.equal(object.vertexPaint,stage.paint);
});
