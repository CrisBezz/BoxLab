import {isNomadVertexBase} from './nomad-material-resource.js?v=0.36.18.1501';
import {meshTopologySignature} from './mesh-topology-signature.js?v=0.36.18.939';
export const VERTEX_PAINT_LIMIT=4000;
export const VERTEX_SCALAR_DEFAULTS=Object.freeze({roughness:166,metalness:0});
export const vertexPaintHasScalars=p=>!!p&&(Object.hasOwn(p,'roughness')||Object.hasOwn(p,'metalness'));
const validBytes=(a,n)=>Array.isArray(a)&&a.length===n&&a.every(v=>Number.isInteger(v)&&v>=0&&v<=255);
const modified=s=>s?.subd||s?.meshRelax||s?.meshSmooth||Object.values(s?.mirror||{}).some(Boolean);
export function vertexPaintBlock(object,mesh,{stored=false}={}){
 if(!object||object.kind==='reference'||!stored&&object.visible===false||object.sourceId||object.arrayRecipe||object.booleanRecipe||object.curveProfile||object.retopoReferenceId||object.architectureRecipe)return 'Select an independent visible Base mesh.';
 if(object.locked&&!object.vertexPaint)return 'Unlock this object first.';
 if(modified(object.settings))return 'Bake or reset modifiers before vertex painting.';
 const nativeUV=(object.glbPassthrough?.source==='boxlab'||isNomadVertexBase(object.glbPassthrough))&&object.glbPassthrough.uvTopologySignature===meshTopologySignature(mesh);
 if(object.glbPassthrough&&!nativeUV||object.colourPaint||object.roughnessPaint||object.metalnessPaint||object.opacityPaint||object.normalPaint||object.textures||object.materials)return 'Vertex paint currently needs no imported maps or UV texture paint.';
 if(!mesh?.vertices?.length||!mesh.faces?.length||mesh.vertices.length>VERTEX_PAINT_LIMIT||mesh.faces.length>VERTEX_PAINT_LIMIT||mesh.faces.reduce((n,f)=>n+Math.max(0,f.length-2),0)>4000||mesh.looseEdges?.size||mesh.looseVertices?.size)return 'Vertex paint needs 1–4,000 vertices and triangles, with no loose geometry.';
 return '';
}
export function vertexPaintTopologyMatches(p,mesh){
 return !!p&&!!mesh&&mesh.vertices.length*3===p.rgb?.length&&p.topology===meshTopologySignature(mesh)&&!mesh.looseEdges?.size&&!mesh.looseVertices?.size&&mesh.vertices.every(v=>[v.x,v.y,v.z].every(Number.isFinite));
}
export function validateVertexPaint(object,mesh=object?.mesh){
 if(!object||!Object.hasOwn(object,'vertexPaint'))return null;const p=object.vertexPaint;if(!p)throw Error('Invalid vertex paint payload.');
 const block=vertexPaintBlock(object,mesh,{stored:true});
 if(block||!object.locked||p.version!==1||p.topology!==meshTopologySignature(mesh)||!Array.isArray(p.rgb)||p.rgb.length!==mesh.vertices.length*3||!p.rgb.every(n=>Number.isInteger(n)&&n>=0&&n<=255))throw Error(block||'Vertex paint no longer matches the protected Base topology. Undo or clear vertex paint.');
 if(vertexPaintHasScalars(p)&&(!validBytes(p.roughness,mesh.vertices.length)||!validBytes(p.metalness,mesh.vertices.length)))throw Error('Invalid vertex material channels.');
 return p;
}
export function newVertexPaint(mesh,rgb){return {version:1,topology:meshTopologySignature(mesh),rgb:rgb?Array.from(rgb):Array(mesh.vertices.length*3).fill(255)};}
export function vertexPaintCorners(object,mesh,subd=false){
 if(!object.vertexPaint)return null;
 if(subd)throw Error('Choose Base export to preserve vertex paint.');
 const p=validateVertexPaint(object,mesh);
 return mesh.faces.map(f=>f.map(i=>p.rgb.slice(i*3,i*3+3).map(v=>v/255)));
}
export function vertexPaintFan(mesh,rgb,geometry){
 // Same authoritative fan order as EditableMesh.triangulatedGeometry; exact
 // coordinate check prevents a modified body receiving the wrong attributes.
 const position=geometry.getAttribute('position'),out=new Float32Array(position.count*3);
 let i=0;
 for(const f of mesh.faces)for(let j=1;j+1<f.length;j++)for(const k of [f[0],f[j],f[j+1]]){
  const p=mesh.vertices[k];
  if(i>=position.count||position.getX(i)!==Math.fround(p.x)||position.getY(i)!==Math.fround(p.y)||position.getZ(i)!==Math.fround(p.z))return null;
  for(let c=0;c<3;c++)out[i*3+c]=rgb[k*3+c]/255;
  i++;
 }
 return i===position.count?out:null;
}
export function vertexPaintGraph(mesh){
 const neighbors=mesh.vertices.map(()=>new Set()),fan=[];
 for(const face of mesh.faces){
  for(let j=0;j<face.length;j++){const a=face[j],b=face[(j+1)%face.length];neighbors[a].add(b);neighbors[b].add(a);}
  for(let j=1;j+1<face.length;j++)fan.push([face[0],face[j],face[j+1]]);
 }
 return {neighbors,fan};
}
export function brushVertices(mesh,graph,faceIndex,point,radius){
 const tri=graph.fan[faceIndex];if(!tri||!(radius>0))return [];
 const pending=tri.map(i=>({i,d:point.distanceTo(mesh.vertices[i])})),dist=new Map(),out=[];
 while(pending.length&&out.length<48){
  pending.sort((a,b)=>a.d-b.d||a.i-b.i);const {i,d}=pending.shift();
  if(d>=radius)break;if(dist.has(i))continue;dist.set(i,d);out.push({i,weight:(1-d/radius)**2});
  for(const j of graph.neighbors[i])if(!dist.has(j)){const next=d+mesh.vertices[i].distanceTo(mesh.vertices[j]);if(next<radius)pending.push({i:j,d:next});}
 }
 return out;
}
export function paintVertexDab(rgb,weighted,color,strength=1){
 let changed=false;for(const {i,weight} of weighted){const t=Math.max(0,Math.min(1,weight*strength));for(let c=0;c<3;c++){const at=i*3+c,v=Math.round(rgb[at]*(1-t)+color[c]*t);if(v!==rgb[at]){rgb[at]=v;changed=true;}}}return changed;
}

// Copy-on-write channels are independently editable; a scalar edit creates both
// arrays from the exact visible default. The v1 RGB-only payload stays compatible.
export function vertexPaintDefaults(object){return isNomadVertexBase(object?.glbPassthrough)?{roughness:64,metalness:0}:VERTEX_SCALAR_DEFAULTS;}
export function vertexPaintDraft(mesh,old,channel='rgb',object=null){
 const d=newVertexPaint(mesh,old?.rgb);
 if(vertexPaintHasScalars(old)||channel!=='rgb')for(const k of Object.keys(VERTEX_SCALAR_DEFAULTS))d[k]=old?.[k]?Array.from(old[k]):Array(mesh.vertices.length).fill(vertexPaintDefaults(object)[k]);
 return d;
}
export function brushVertexChannel(draft,channel,weighted,value,strength=1){
 if(channel==='rgb')return paintVertexDab(draft.rgb,weighted,value,strength);
 if(!Object.hasOwn(VERTEX_SCALAR_DEFAULTS,channel)||!draft[channel])return false;
 let changed=false;for(const {i,weight} of weighted){const t=Math.max(0,Math.min(1,weight*strength)),v=Math.round(draft[channel][i]*(1-t)+value*t);if(v!==draft[channel][i]){draft[channel][i]=v;changed=true;}}
 return changed;
}
export function vertexMaterialFan(mesh,paint,geometry){
 if(!vertexPaintHasScalars(paint))return null;
 const count=geometry.getAttribute('position').count,roughness=new Float32Array(count),metalness=new Float32Array(count);let offset=0;
 for(const f of mesh.faces)for(let j=1;j+1<f.length;j++)for(const k of [f[0],f[j],f[j+1]]){roughness[offset]=paint.roughness[k]/255;metalness[offset]=paint.metalness[k]/255;offset++;}
 return offset===count?{roughness,metalness}:null;
}
