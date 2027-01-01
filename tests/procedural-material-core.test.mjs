import test from 'node:test';
import assert from 'node:assert/strict';
import {PRESETS,defaultRecipe,validateRecipe,sampleProceduralMaterial,generateProceduralMaps} from '../src/procedural-material-core.js';
import {decodeNomadColourPixels,decodeNomadHeightPNG} from '../src/nomad-scalar-png.js';
import {prepareMaterialSlot,defaultMaterialDraft,buildMaterialSlotsPayload,existingMaterialDraft} from '../src/uv-material-slots.js';
import {EditableMesh} from '../src/mesh.js';
import {meshTopologySignature as sig} from '../src/mesh-topology-signature.js';
import {createBoxUV} from '../src/imported-uv-edit.js';

test('all ten procedural PBR families have valid strict independent recipes, reject malformed or executable data',()=>{
 const labels=new Set(PRESETS.map(p=>p.label));assert.equal(labels.size,10);
 assert.equal(new Set(PRESETS.map(p=>p.id)).size,10);
 for(const {id,recipe} of PRESETS){assert.deepEqual(defaultRecipe(id),validateRecipe(recipe));assert(Object.isFrozen(recipe));}
 assert.throws(()=>defaultRecipe('javascript'),/Unknown/);
 const r=defaultRecipe('brick');
 for(const change of [{version:2},{preset:'x'},{seed:-1},{seed:1.5},{scale:17},{scale:2.5},{detail:NaN},{relief:1.5},{roughness:'1'},{metalness:-1},{color:'red'},{accent:'url(x)'},{includeHeight:'false'},{shader:'untrusted'}]){
  assert.throws(()=>validateRecipe({...r,...change}),/Invalid/);
 }
 assert.throws(()=>validateRecipe(null),/Invalid/);
 assert.throws(()=>validateRecipe({version:1}),/Invalid/);
 assert.equal(validateRecipe({...r,color:'#AB12EF'}).color,'#ab12ef');
 const a=defaultRecipe('brick');a.scale=7;assert.notEqual(a.scale,defaultRecipe('brick').scale);
});

test('all analytic procedural channels are periodic in both axes and clamped under extreme recipe values',()=>{
 const values=['mix','height','roughness','metalness'];
 for(const {id} of PRESETS){
  for(const r of [defaultRecipe(id),{...defaultRecipe(id),seed:999999,scale:16,detail:1,relief:1,roughness:.5,metalness:1}]){
   for(const [u,v] of [[0,0],[.1875,.25],[.78125,.9375]]){
    const a=sampleProceduralMaterial(r,u,v),b=sampleProceduralMaterial(r,u+1,v-1);
    for(const k of values){assert(a[k]>=0&&a[k]<=1,id);assert(Math.abs(a[k]-b[k])<1e-10,id+' '+k);}
   }
  }
 }
});

test('actual output maps differ across the preset library, validate with existing material slot owner',async()=>{
 const patternBytes=new Set();
 for(const {id} of PRESETS){
  const maps=await generateProceduralMaps(defaultRecipe(id),64);
  assert.deepEqual(Object.keys(maps).sort(),['color','metalness','normal','roughness']);
  for(const [slot,data] of Object.entries(maps)){
   const map=await prepareMaterialSlot(slot,data,id+'-'+slot+'.png');
   assert.equal(map.width,64);assert.equal(map.height,64);assert.equal(map.data,data,slot);
  }
  const colour=await decodeNomadColourPixels(maps.color,true);const normal=await decodeNomadColourPixels(maps.normal,true);
  assert(colour.rgba.every((v,i)=>i%4!==3||v===255));
  assert(normal.rgba.every((v,i)=>i%4!==2||v>=128));
  assert(normal.rgba.some((v,i)=>i%4<2&&v!==128),id+' has nonflat tangent normals');
  patternBytes.add(Buffer.from(maps.color).toString('base64'));
 }
 assert.equal(patternBytes.size,PRESETS.length);
});

test('seed and controls change concrete pixels; no independent noise outputs, no stale recipe reuse; flat normals are exact',async()=>{
 const r=defaultRecipe('worn-metal'),a=await generateProceduralMaps(r,64),again=await generateProceduralMaps({...r},64);
 for(const k of Object.keys(a))assert.deepEqual(a[k],again[k]);
 for(const [change,slot] of [[{seed:r.seed+1},'color'],[{scale:9},'color'],[{detail:.05},'color'],[{color:'#e4d010'},'color'],[{accent:'#242424'},'color'],[{roughness:.9},'roughness'],[{metalness:.1},'metalness'],[{relief:0},'normal']]){
  const b=await generateProceduralMaps({...r,...change},64);assert.notDeepEqual(b[slot],a[slot],slot);
 }
 const flat=await decodeNomadColourPixels((await generateProceduralMaps({...r,relief:0},32)).normal);
 for(let i=0;i<flat.rgba.length;i+=4)assert.deepEqual(Array.from(flat.rgba.subarray(i,i+4)),[128,128,255,255]);
 await assert.rejects(generateProceduralMaps(r,3000),/size/);
 await assert.rejects(generateProceduralMaps(r,200),/size/);
 // Height output is optional for GLB compatibility and does not alter maps.
 const withHeight=await generateProceduralMaps({...r,includeHeight:true},64);
 for(const k of Object.keys(a))assert.deepEqual(a[k],withHeight[k]);
 const displacement=await decodeNomadHeightPNG(withHeight.displacement,true);
 assert(displacement.samples instanceof Uint16Array);
 assert.equal(displacement.bitDepth,16);
 assert.equal((await prepareMaterialSlot('displacement',withHeight.displacement)).data,withHeight.displacement);
});

test('normal texture uses wrapped derivatives of the same displacement height in OpenGL tangent axes',async()=>{
 const size=64,recipe={...defaultRecipe('brick'),includeHeight:true},maps=await generateProceduralMaps(recipe,size);
 const h=(await decodeNomadHeightPNG(maps.displacement,true)).samples,normal=(await decodeNomadColourPixels(maps.normal,true)).rgba;
 const derivative=.018*size/2;
 for(let y=0;y<size;y++)for(let x=0;x<size;x++){
  const d=(y*size+x)*4,nx=(h[y*size+(x+size-1)%size]-h[y*size+(x+1)%size])/65535*derivative,
   ny=(h[(y+size-1)%size*size+x]-h[(y+1)%size*size+x])/65535*derivative,n=1/Math.hypot(nx,ny,1);
  for(const [c,v]of [[0,nx],[1,ny],[2,1]])assert(Math.abs(normal[d+c]-Math.round((.5+.5*v*n)*255))<=1);
 }
});

test('full resolution 2048 optional height set is budget-safe and enters native PBR draft without resampling',async()=>{
 const r={...defaultRecipe('stone'),scale:16,detail:1,relief:1,includeHeight:true};
 const maps=await generateProceduralMaps(r,2048);
 const bytes=Object.values(maps).reduce((a,v)=>a+v.length,0);
 assert(bytes<24*1024*1024,'combined material budget');assert(Object.values(maps).every(v=>v.length<16*1024*1024),'per-map budget');
 const draft=await defaultMaterialDraft();draft.values.roughness=1;draft.values.metalness=1;
 for(const [slot,data]of Object.entries(maps)){const prepared=await prepareMaterialSlot(slot,data,slot+'.png');assert.equal(prepared.width,2048);assert.equal(prepared.height,2048);assert.equal(prepared.data,data);draft.maps[slot]=prepared;}
 const mesh=EditableMesh.cube(),o={id:1,name:'Procedural',mesh,visible:true,settings:{}};
 createBoxUV(o,mesh,sig,{capture:()=>({}),checkpointSnapshot:()=>true});
 const p=buildMaterialSlotsPayload(o.glbPassthrough,draft);assert(p.payload,p.reason);
 const read=existingMaterialDraft(p.payload);assert(read);
 for(const [k,v]of Object.entries(maps))assert.equal(read.maps[k].data,v);
});
