// Standalone read-only audit. Run one size per fresh process: node --expose-gc
// scripts/benchmark-paint-budget.mjs 512 (or 1024). Does not alter runtime caps.
import {performance} from 'node:perf_hooks';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {captureColourResource} from '../src/paint-resource.js';
import {captureLayeredColourResource,encodePaintResourceEntry,decodePaintResourceEntry,paintResourceEntryBytes} from '../src/paint-layer-resource.js';
import {flattenPaintLayerStack,paintLayerStackBytes} from '../src/paint-layer-stack.js';
import {createPaintLayer,filterPaintPixels} from '../evaluations/uv-paint/paint-core.js';
import {createPaintFilterDomain,padPaintPixels} from '../src/paint-filter-domain.js';
import {createProjectPaintPool,decodeProjectPaintPool} from '../src/project-paint-resources.js';
import {captureRoughnessResource} from '../src/roughness-resource.js';
import {captureMetalnessResource} from '../src/metalness-resource.js';
import {captureOpacityResource} from '../src/opacity-resource.js';
import {createPaintSurface,paintTexture} from '../src/paint-target.js';
const size=Number(process.argv[2]||512);assert([512,1024].includes(size));assert(global.gc,'Use --expose-gc');
const MiB=1024**2,round=x=>Math.round(x*100)/100,mem=()=>({rss:round(process.memoryUsage().rss/MiB),heap:round(process.memoryUsage().heapUsed/MiB),arrayBuffers:round(process.memoryUsage().arrayBuffers/MiB),peakRss:round(process.resourceUsage().maxRSS/1024)});
const rows=[];function run(name,fn){global.gc();const before=mem(),t=performance.now(),result=fn(),ms=round(performance.now()-t),after=mem();global.gc();rows.push({name,ms,before,after,afterGC:mem()});return result;}
const binding='a'.repeat(64),n=size**2;
function rgba(seed,opaque=false){const b=new Uint8Array(n*4);for(let i=0;i<n;i++){const k=i*4;b[k]=(i*7+seed*29)%256;b[k+1]=(Math.floor(i/size)*19+seed*53)%256;b[k+2]=(i*3+seed*71)%256;b[k+3]=opaque?255:80+(i+seed)%176;}return b;}
function mask(seed){const b=new Uint8Array(n);for(let i=0;i<n;i++)b[i]=(i*13+seed*47)%256;return b;}
const stack=run('make source base/three overlays/masks',()=>({version:2,base:captureColourResource({width:size,height:size,binding,pixels:rgba(0,true)}),layers:[1,2,3].map(i=>({id:'L'+i,name:'layer '+i,visible:true,opacity:.7,pixels:rgba(i),blendMode:'normal',mask:{enabled:true,inverted:false,pixels:mask(i)}}))}));
const commit=run('capture full committed layered resource',()=>captureLayeredColourResource(stack));assert.equal(paintLayerStackBytes(commit.layers)+commit.pixels.byteLength,n*23);
const flat=run('flatten actual layered resource',()=>flattenPaintLayerStack(commit.layers));assert.deepEqual(flat.pixels,commit.pixels);
const layer=run('open actual paint raster',()=>{const l=createPaintLayer(size,{transparent:true});l.restore(stack.layers[0].pixels);return l;});
run('100 actual brush dabs, one contact',()=>{layer.begin({colour:'#336699',radius:24,hardness:.7,opacity:.75,pressure:false});for(let i=0;i<100;i++)layer.stamp(.2+i*.006,.5,1);layer.finish(false);});
const updated=run('capture edited stack',()=>captureLayeredColourResource({...stack,layers:stack.layers.map((l,i)=>i===0?{...l,pixels:layer.pixels}:l)}));assert.notDeepEqual(updated.pixels,commit.pixels);layer.dispose();
const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute([0,0,0,1,0,0,1,1,0,0,0,0,1,1,0,0,1,0],3));g.setAttribute('uv',new THREE.Float32BufferAttribute([.05,.05,.95,.05,.95,.95,.05,.05,.95,.95,.05,.95],2));g.userData.boxlabTriangleFaces=[0,0];
const domain=run('raster ownership on two inset UV triangles',()=>createPaintFilterDomain(g,size));run('8 pass actual blur',()=>filterPaintPixels(commit.pixels,size,{domains:domain.labels},{amount:8}));
run('actual derived four-pixel UV gutter',()=>padPaintPixels(commit.pixels,size,g,4));
const scalarInput={width:512,height:512,binding,pixels:new Uint8Array(512**2).fill(127)};
const rough=captureRoughnessResource(scalarInput),metal=captureMetalnessResource(scalarInput),opacity=captureOpacityResource(scalarInput);
run('actual CPU data textures for colour and 3 scalar maps',()=>{const b=new THREE.Mesh(g.clone(),new THREE.MeshStandardMaterial()),surface=createPaintSurface(b,g.clone(),paintTexture(commit.pixels,size),{padding:0,environmentPool:{acquire(){return{texture:null,release(){}}}}});surface.showMaterial(commit.pixels,rough,false,metal,false,{resource:opacity,rgba:false});const mat=surface.surface.material,bytes=['map','roughnessMap','metalnessMap','alphaMap'].reduce((sum,k)=>sum+mat[k].image.data.byteLength,0);assert.equal(bytes,n*4+3*1024**2);surface.dispose();b.geometry.dispose();b.material.dispose();return bytes;});
const entry=run('encode actual resource entry',()=>encodePaintResourceEntry(commit));
const raw=paintResourceEntryBytes(entry);assert.equal(raw,n*23);
const json=run('stringify encoded resource',()=>JSON.stringify(entry));
const decoded=run('parse and decode actual resource',()=>decodePaintResourceEntry(JSON.parse(json)));assert.deepEqual(decoded.pixels,commit.pixels);
const pool=run('actual project paint preflight',()=>{const p=createProjectPaintPool();p.add(commit);return p;});
const scene={version:pool.pooled?5:3,colourPaintPool:pool.resources,...(pool.pooled?{colourPaintBytePool:pool.bytePool}:{})};
const packed=run('stringify real project colour pool',()=>JSON.stringify(scene));
run('decode real project colour pool',()=>{const p=decodeProjectPaintPool(JSON.parse(packed));const r=p.get({version:1,index:0});p.finish();assert.deepEqual(r.pixels,commit.pixels);});
assert.throws(()=>createPaintLayer(2048),/budget/);assert.throws(()=>captureColourResource({width:2048,height:2048,binding,pixels:new Uint8Array(2048**2*4)}),/Unsupported/);
console.log(JSON.stringify({size,node:process.version,resourceMiB:raw/MiB,entryJSONMiB:round(json.length/MiB),pooledJSONMiB:round(packed.length/MiB),scalarRetainedMiB:3*.25,projected2KFullRasterMiB:92,rows},null,2));
