import {assertShellRelease} from './helpers/release-contract.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import {webcrypto} from 'node:crypto';
import * as lightingSetup from '../src/helios-lighting-setup.js';
import {existingMaterialDraft,buildMaterialSlotsPayload,prepareMaterialSlot} from '../src/uv-material-slots.js';
import {placed,bakeMaterialPlacement} from '../src/material-placement.js';
import {assertAssetReference} from './helpers/release-contract.mjs';

const read=(path)=>fs.readFileSync(new URL(`../${path}`,import.meta.url),'utf8');

function vector(){
  return {
    x:0,y:0,z:0,
    copy(value){this.x=value.x;this.y=value.y;this.z=value.z;return this;},
    multiplyScalar(value){this.x*=value;this.y*=value;this.z*=value;return this;},
    add(value){this.x+=value.x;this.y+=value.y;this.z+=value.z;return this;},
  };
}

function camera(){
  const result={
    position:vector(),quaternion:{copy(){return this;}},up:{copy(){return this;}},
    matrixWorld:{elements:Array(16).fill(0)},projectionMatrix:{elements:Array(16).fill(0)},
    fov:42,aspect:1.5,near:0.1,far:100,
    updateMatrixWorld(){},updateProjectionMatrix(){},
    clone(){const cloned=camera();cloned.fov=this.fov;cloned.aspect=this.aspect;cloned.near=this.near;cloned.far=this.far;return cloned;},
  };
  return result;
}

function harness(){
  const listeners=new Map(),tracers=[];let traceReady=false;
  const validBuffer=new ArrayBuffer(8);
  const wrap={clientWidth:900,clientHeight:600,append(){}};
  const status={textContent:''};
  const document={
    querySelector(selector){return selector==='#viewportWrap'?wrap:selector==='#selectionStatus'?status:null;},
    createElement(){return{style:{},click(){}};},
    addEventListener(type,callback){const rows=listeners.get(type)||[];rows.push(callback);listeners.set(type,rows);},
    dispatchEvent(event){if(event.type==='boxlab-helios-trace-state')traceReady=event.detail?.active===true&&event.detail?.ready===true;for(const callback of listeners.get(event.type)||[])callback(event);},
  };
  const renderer={domElement:{toDataURL(){return'data:image/png;base64,';}}};
  const controls={addEventListener(){},removeEventListener(){}};
  const sourceCamera=camera();
  const globalThis={
    crypto:webcrypto,__mockGlb:validBuffer,
    __boxlabBridgeState:{camera:sourceCamera,renderer,controls},
    __boxlabObjectManager:{objects:[{id:21,name:'Model',kind:'editable',visible:true,mesh:{}}],saveActive(){}},
    __boxlabExportAs:{async buildGLB(){return{buffer:globalThis.__mockGlb,verification:{pass:true}};}},
  };
  globalThis.__mockHeliosModule={
    async createBoxLabHeliosTrace(){
      const actions=[];
      const material={id:'imported_mat_1',name:'Brass',surfaceOpacity:.8,emissiveOpacity:.6};
      const state={materials:[material],lights:[],settings:{maxSamples:32},samples:0,resolution:[900,600]};
      const tracer={
        transform:{scale:1,offset:vector()},
        getState(){return state;},
        applyPreferences(saved){actions.push('preferences');actions.push({kind:'preference-materials',count:saved.materials.length});},
        async uploadMaterialMap(id,slot,file){actions.push({kind:'upload',id,slot,file});},
        restoreMaterialPresetMaps(id){actions.push({kind:'restore',id});},
        updateLights(){},updateMaterial(){},updateSettings(){},applyLightingRig(){},applyMaterialPreset(){},
        reset(){},resize(){},render(){return 0;},getSamples(){return 0;},dispose(){actions.push('dispose');},
      };
      tracer.actions=actions;tracers.push(tracer);return tracer;
    },
  };
  const window={addEventListener(){}};
  let frame=0;
  const context={
    document,window,globalThis,console:{warn(){},error(){}},CustomEvent:class{constructor(type,init={}){this.type=type;this.detail=init.detail;}},
    requestAnimationFrame(){return ++frame;},cancelAnimationFrame(){},setTimeout(){return 1;},clearTimeout(){},
    ResizeObserver:undefined,
    Date,Map,Set,Promise,Math,Number,String,Boolean,Object,Array,ArrayBuffer,JSON,...lightingSetup,existingMaterialDraft,buildMaterialSlotsPayload,prepareMaterialSlot,placed,bakeMaterialPlacement,
  };
  const source=read('src/pathtrace-mode.js')
    .replace(/^import \* as THREE from 'three';\s*/,'')
    .replace(/^import \{LIGHTING_FILE_LIMIT[^;]+;\s*/m,'')
    .replace(/^import \{existingMaterialDraft[^;]+;\s*/m,'')
    .replace(/^import \{placed,bakeMaterialPlacement\}[^;]+;\s*/m,'')
    .replace(/^import \{installProjection\}[^;]+;\s*/m,'const installProjection=()=>({set(){}});')
    .replace('import(HELIOS_BUNDLE)','Promise.resolve(globalThis.__mockHeliosModule)');
  vm.runInNewContext(source,context,{filename:'src/pathtrace-mode.js'});
  const fire=async(type,detail)=>{
    const values=[];
    for(const callback of listeners.get(type)||[])values.push(callback({type,detail}));
    await Promise.all(values.map(value=>Promise.resolve(value)));
  };
  // Await the real ready state after async SHA-256, trace creation and map replay,
  // rather than assuming eight timer ticks are sufficient on a loaded CI host.
  const settle=async()=>{const until=Date.now()+10000;while(!traceReady&&Date.now()<until)await new Promise(resolve=>setTimeout(resolve,5));assert.equal(traceReady,true,'Helios did not publish ready state');};
  return{tracers,globalThis,fire,settle};
}

test('1167 keeps replaced maps across PBR/Helios rebuilds and replays Restore before later uploads',async()=>{
  const h=harness();
  await h.fire('boxlab-render-mode-change',{mode:'pathtrace'});await h.settle();
  assert.equal(h.tracers.length,1,'entering Helios creates the first tracer');

  const firstFile={name:'first-metalness.png',type:'image/png'};
  await h.fire('boxlab-helios-dock-action',{action:'upload-map',id:'imported_mat_1',slot:'metalness',file:firstFile});
  await h.fire('boxlab-render-mode-change',{mode:'pbr'});
  await h.fire('boxlab-render-mode-change',{mode:'pathtrace'});await h.settle();
  assert.equal(h.tracers.length,2,'returning to Helios rebuilds the disposed tracer');
  assert.ok(h.tracers[1].actions.some(action=>action.kind==='upload'&&action.file===firstFile),
    'the same uploaded File is applied to the new tracer');

  await h.fire('boxlab-helios-dock-action',{action:'restore-maps',id:'imported_mat_1'});
  const afterRestoreFile={name:'second-metalness.png',type:'image/png'};
  await h.fire('boxlab-helios-dock-action',{action:'upload-map',id:'imported_mat_1',slot:'metalness',file:afterRestoreFile});
  await h.fire('boxlab-render-mode-change',{mode:'pbr'});
  await h.fire('boxlab-render-mode-change',{mode:'pathtrace'});await h.settle();
  const replay=h.tracers[2].actions.filter(action=>action.kind==='restore'||action.kind==='upload');
  assert.deepEqual(replay.map(action=>action.kind),['restore','upload'],
    'the reset-to-source action is replayed before subsequent slot replacements');
  assert.equal(replay[1].file,afterRestoreFile);
});

test('1167 drops render-map overrides when the BoxLab object identity set changes',async()=>{
  const h=harness();
  await h.fire('boxlab-render-mode-change',{mode:'pathtrace'});await h.settle();
  const file={name:'session-map.png',type:'image/png'};
  await h.fire('boxlab-helios-dock-action',{action:'upload-map',id:'imported_mat_1',slot:'roughness',file});
  await h.fire('boxlab-render-mode-change',{mode:'pbr'});
  h.globalThis.__boxlabObjectManager.objects=[{id:22,name:'Other model',kind:'editable',visible:true,mesh:{}}];
  await h.fire('boxlab-render-mode-change',{mode:'pathtrace'});await h.settle();
  assert.equal(h.tracers.length,2);
  assert.equal(h.tracers[1].actions.some(action=>action.kind==='upload'),false,
    'an override from a different scene cannot attach to a reused material index');
});

test('same object and material ordinals cannot reuse preferences or uploads after source GLB changes',async()=>{
 const h=harness();await h.fire('boxlab-render-mode-change',{mode:'pathtrace'});await h.settle();
 await h.fire('boxlab-helios-dock-action',{action:'upload-map',id:'imported_mat_1',slot:'roughness',file:{name:'old.png',type:'image/png'}});
 await h.fire('boxlab-render-mode-change',{mode:'pbr'});
 h.globalThis.__mockGlb=new Uint8Array([1,0,0,0,0,0,0,0]).buffer;
 await h.fire('boxlab-render-mode-change',{mode:'pathtrace'});await h.settle();
 assert.equal(h.tracers.length,2);
 assert.equal(h.tracers[1].actions.find(a=>a.kind==='preference-materials').count,0);
 assert.equal(h.tracers[1].actions.some(a=>a.kind==='upload'),false);
});

test('1190 release graph refreshes the pathtrace owner and bundled tracer',()=>{
  const version=JSON.parse(read('version.json')).version;
  const index=read('index.html'),mode=read('src/pathtrace-mode.js'),shell=read('src/shell-comparison.js');
  assertShellRelease(index,version);
  assertAssetReference(index,'pathtrace-mode.js');
  assertAssetReference(mode,'helios-tracer.bundle.js');
  assert.match(index,/src\/multi-object-transform\.js\?v=0\.36\.1\.0/);
  assert.ok(shell.includes(`RELEASE='${version}'`));
});


test('1190 actual dock Reset restores surface and emitter opacity independently',async()=>{
 const h=harness();await h.fire('boxlab-render-mode-change',{mode:'pathtrace'});await h.settle();
 const tracer=h.tracers[0];let patch;tracer.updateMaterial=(id,value)=>{patch=value;};
 tracer.getState().materials[0].surfaceOpacity=.2;tracer.getState().materials[0].emissiveOpacity=.1;
 await h.fire('boxlab-helios-dock-action',{action:'reset-material',id:'imported_mat_1'});
 assert.equal(patch.surfaceOpacity,.8);assert.equal(patch.emissiveOpacity,.6);
});

test('portable lighting owner ignores a file decode after mode switch, and malformed input changes nothing',async()=>{
 const h=harness();await h.fire('boxlab-render-mode-change',{mode:'pathtrace'});await h.settle();
 const tracer=h.tracers[0],s=tracer.getState();
 const lights=['key','fill','rim','accent'].map(id=>({id,name:id,enabled:true,useKelvin:true,kelvin:5400,color:'#fff4e6',intensity:20,azimuth:10,elevation:30,distance:4,radius:.65}));
 const settings={environment:'studio',envIntensity:.8,exposure:1,maxBounces:4,maxSamples:32,denoiser:true,clayMode:false};
 Object.assign(s,{lights,settings});
 const bytes=lightingSetup.lightingSetupText({lights,settings:{...settings,environment:'golden'}});
 let lightWrites=0,settingWrites=0;
 tracer.updateLights=()=>{lightWrites++};tracer.updateSettings=()=>{settingWrites++};
 await h.fire('boxlab-helios-dock-action',{action:'open-lighting',file:{size:3,async text(){return'bad'}}});
 assert.equal(lightWrites,0);assert.equal(settingWrites,0);
 await h.fire('boxlab-helios-dock-action',{action:'open-lighting',file:{size:bytes.length,async text(){return bytes}}});
 assert.equal(lightWrites,1);assert.equal(settingWrites,1);
 let finish;const pending=h.fire('boxlab-helios-dock-action',{action:'open-lighting',file:{size:bytes.length,text(){return new Promise(r=>finish=r)}}});
 await h.fire('boxlab-render-mode-change',{mode:'studio'});finish(bytes);await pending;
 assert.equal(lightWrites,1);assert.equal(settingWrites,1);
});
