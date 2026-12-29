import fs from 'node:fs/promises';
import {EditableMesh} from '../src/mesh.js';
import {meshTopologySignature} from '../src/mesh-topology-signature.js';
import {encodeBoxlabScene,decodeBoxlabScene} from '../src/boxlab-project-codec.js';
import {paintTargetKey,paintTargetDigest} from '../src/paint-target.js';
import {captureColourResource} from '../src/paint-resource.js';
import {createPaintLayerStack,appendPaintLayer} from '../src/paint-layer-stack.js';
import {captureLayeredColourResource} from '../src/paint-layer-resource.js';
import {captureRoughnessResource} from '../src/roughness-resource.js';
import {captureMetalnessResource} from '../src/metalness-resource.js';
import {captureOpacityResource} from '../src/opacity-resource.js';

export async function makeNativeRefinePractice({paint=true}={}){
 const source=JSON.parse(await fs.readFile(new URL('../tests/fixtures/whole-mesh-refine-1339.boxlab',import.meta.url),'utf8'));
 const scene=decodeBoxlabScene(source,(...args)=>new EditableMesh(...args)),o=scene.objects[0],m=o.mesh;
 o.name='Native UV refinement practice';
 const xx=m.vertices.map(v=>v.x),yy=m.vertices.map(v=>v.y),x0=Math.min(...xx),y0=Math.min(...yy),dx=Math.max(...xx)-x0,dy=Math.max(...yy)-y0;
 o.glbPassthrough={version:1,source:'boxlab',uvTopologySignature:meshTopologySignature(m),uvCorners:m.faces.map(f=>f.map(i=>[(xx[i]-x0)/dx,(yy[i]-y0)/dy]))};
 if(paint){
  const size=512,binding=await paintTargetDigest(paintTargetKey(o,m,{topologySignature:meshTopologySignature})),rgba=new Uint8Array(size*size*4),overlay=rgba.slice();
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){const i=(y*size+x)*4;rgba.set([x<256?36:190,y<256?96:210,60,255],i);if((x-256)**2+(y-256)**2<10000)overlay.set([240,120,30,220],i);}
  const base=captureColourResource({width:size,height:size,binding,pixels:rgba});
  o.colourPaint=captureLayeredColourResource(appendPaintLayer(createPaintLayerStack(base),{id:'dot',name:'Amber spot',opacity:.85,pixels:overlay}));
  const scalar=n=>({width:size,height:size,binding,pixels:new Uint8Array(size*size).fill(n)});
  o.roughnessPaint=captureRoughnessResource(scalar(156));o.metalnessPaint=captureMetalnessResource(scalar(24));o.opacityPaint=captureOpacityResource(scalar(230));
 }
 return encodeBoxlabScene(scene);
}
