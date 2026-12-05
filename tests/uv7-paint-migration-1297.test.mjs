import test from 'node:test';import assert from 'node:assert/strict';
import {EditableMesh} from '../src/mesh.js';
import {glbOwnerRuntime} from './helpers/glb-owner-runtime.mjs';
import {prepareAutoUnwrapMesh} from '../src/auto-unwrap-core.js';
import {paintTargetKey,paintTargetDigest} from '../src/paint-target.js';
import {captureColourResource} from '../src/paint-resource.js';
import {captureRoughnessResource} from '../src/roughness-resource.js';
import {encodeBoxlabScene,decodeBoxlabScene} from '../src/boxlab-project-codec.js';
import {commitPaintedAutoUV,paintMigrationError} from '../src/uv-paint-migration.js';
const owner=glbOwnerRuntime().c;
function fixture(){
 const mesh=new EditableMesh([[0,0,0],[1,0,0],[1,1,0],[0,1,0]],[[0,1,2,3]]);
 const uv=[[.1,.1],[.9,.1],[.9,.9],[.1,.9]],object={id:1,name:'Painted plane',kind:'editable',settings:{},mesh,glbPassthrough:{version:1,source:'boxlab',uvTopologySignature:owner.topologySignature(mesh),uvCorners:[uv]}};
 return {mesh,object,input:prepareAutoUnwrapMesh(mesh,owner),candidate:{uvCorners:[[[.9,.1],[.9,.9],[.1,.9],[.1,.1]]]}};
}
test('1297 native colour and scalar paint follow changed UVs in one history checkpoint',async()=>{
 const {mesh,object,input,candidate}=fixture(),binding=await paintTargetDigest(paintTargetKey(object,mesh,owner));
 const pixels=new Uint8Array(512*512*4);for(let y=0;y<512;y++)for(let x=0;x<512;x++){const i=(y*512+x)*4;pixels[i]=x>>1;pixels[i+1]=y>>1;pixels[i+2]=40;pixels[i+3]=255;}
 const rough=new Uint8Array(16*16);for(let y=0;y<16;y++)for(let x=0;x<16;x++)rough[y*16+x]=x*16;
 object.colourPaint=captureColourResource({width:512,height:512,binding,pixels});object.roughnessPaint=captureRoughnessResource({width:16,height:16,binding,pixels:rough});
 const oldPayload=object.glbPassthrough,oldColour=object.colourPaint,oldRough=object.roughnessPaint;
 let checkpoints=0,prior;const history={capture:()=>{prior={payload:object.glbPassthrough,colour:object.colourPaint,rough:object.roughnessPaint};return prior;},checkpointSnapshot:()=>{checkpoints++;return true;}};
 const result=await commitPaintedAutoUV(object,mesh,owner,history,candidate,input);assert.equal(result.ok,true,result.reason);assert.equal(checkpoints,1);assert.equal(prior.payload,oldPayload);assert.equal(prior.colour,oldColour);assert.equal(prior.rough,oldRough);
 assert.equal(oldColour.pixels[(100*512+100)*4],50);assert.notEqual(object.colourPaint.binding,binding);assert.equal(object.roughnessPaint.binding,object.colourPaint.binding);
 // New bottom-right corner maps to old bottom-left; new top-right maps to old bottom-right.
 assert(object.colourPaint.pixels[(100*512+400)*4]<65);assert(object.colourPaint.pixels[(400*512+400)*4]>185);
 assert(object.roughnessPaint.pixels[3*16+12]<65);assert(object.roughnessPaint.pixels[12*16+12]>185);
 assert.equal(object.colourPaint.binding,await paintTargetDigest(paintTargetKey(object,mesh,owner)));
 const saved=encodeBoxlabScene({objects:[object]}),opened=decodeBoxlabScene(saved,(...args)=>new EditableMesh(...args)).objects[0];
 assert.deepEqual(opened.colourPaint.pixels,object.colourPaint.pixels);assert.deepEqual(opened.roughnessPaint.pixels,object.roughnessPaint.pixels);
 assert.deepEqual(opened.glbPassthrough.uvCorners,candidate.uvCorners);
});
test('1297 cancellation, layered paint and invalid bindings leave source/history untouched',async()=>{
 const {mesh,object,input,candidate}=fixture();let count=0;const history={capture:()=>{count++;return{};},checkpointSnapshot:()=>true};
 object.colourPaint=captureColourResource({width:512,height:512,binding:'0'.repeat(64),pixels:new Uint8Array(512*512*4).fill(255)});
 const before=object.colourPaint,payload=object.glbPassthrough;
 assert.equal((await commitPaintedAutoUV(object,mesh,owner,history,candidate,input)).ok,false);assert.equal(count,0);
 assert.equal(object.colourPaint,before);assert.equal(object.glbPassthrough,payload);
 assert.equal((await commitPaintedAutoUV(object,mesh,owner,history,candidate,input,()=>false)).ok,false);assert.equal(count,0);
 object.colourPaint={...before,version:2};assert.match(paintMigrationError(object,mesh,owner.topologySignature),/Layered/);
});
