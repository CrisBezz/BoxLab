import {EditableMesh} from './mesh.js';
import './uniform-inset.js?v=0.36.18.1127';
import {analyzeSolidifyInput,solidifyOpenMesh} from './solidify-core.js?v=0.36.18.1486';

const fail=reason=>({ok:false,reason});
const edge=(a,b)=>a<b?`${a}:${b}`:`${b}:${a}`;
// Width is an actual distance; only accept native Inset's exact requested
// offset, rather than silently mixing auto-limited widths across faces.
export function inspectWebSource(source,indices){
 if(!source?.faces?.length||!source?.vertices?.length)return fail('Choose a mesh with faces');
 if(source.faces.length>20000||source.vertices.length>40000)return fail('Choose a smaller Base mesh');
 const ids=indices==null?source.faces.map((_,i)=>i):[...new Set(indices)];
 if(!ids.length||ids.length>2000)return fail('Choose 1–2,000 faces');
 let minEdge=Infinity,maxMinimum=0,corners=0;
 for(const i of ids){
  const f=source.faces[i];if(!f||f.length<3||f.length>32||new Set(f).size!==f.length)return fail('Invalid polygon');
  corners+=f.length;if(corners>8000)return fail('Choose at most 8,000 face corners');
  const points=f.map(v=>source.vertices[v]);if(points.some(v=>!v||![v.x,v.y,v.z].every(Number.isFinite)))return fail('Invalid vertex');
  const normal=source.faceNormal(i),origin=points[0];
  if(!normal?.lengthSq())return fail('Zero-area face');
  let m=Infinity,scale=0;
  for(let j=0;j<f.length;j++){const length=points[j].distanceTo(points[(j+1)%f.length]);m=Math.min(m,length);scale=Math.max(scale,length);}
  if(m<1e-7||points.some(v=>Math.abs(v.clone().sub(origin).dot(normal))>scale*1e-6))return fail('Use planar faces; triangulate non-planar polygons first');
  for(let j=0;j<f.length;j++){
   const p=points[j],next=points[(j+1)%f.length],prev=points[(j+f.length-1)%f.length];
   if(next.clone().sub(p).cross(prev.clone().sub(p)).dot(normal)<=scale*scale*1e-9)return fail('Use convex faces without collinear corners');
  }
  minEdge=Math.min(minEdge,m);maxMinimum=Math.max(maxMinimum,m);
 }
 const minWidth=maxMinimum*.005,maxWidth=minEdge*.45;
 if(minWidth>=maxWidth)return fail('Face sizes vary too much for a common inset width');
 return {ok:true,ids,minWidth,maxWidth,minEdge};
}
export function buildSurfaceWeb(source,indices,{width,thickness=0}={}){
 const plan=inspectWebSource(source,indices);if(!plan.ok)return plan;
 if(!Number.isFinite(width)||width<plan.minWidth-1e-9||width>plan.maxWidth+1e-9)return fail('Width outside safe range');
 if(!Number.isFinite(thickness)||thickness<0||thickness>width)return fail('Solid thickness must be positive and no larger than web width');
 const vertices=[],faces=[],groups=[],creases=new Map(),outer=new Map();
 const outerId=i=>{if(!outer.has(i)){outer.set(i,vertices.length);vertices.push(source.vertices[i].clone());}return outer.get(i);};
 for(const i of plan.ids){
  const f=source.faces[i],n=f.length,points=f.map(id=>source.vertices[id]),local=new EditableMesh(points,[Array.from({length:n},(_,j)=>j)]);
  const min=Math.min(...points.map((v,j)=>v.distanceTo(points[(j+1)%n])));
  const inset=local.insetFaceRegion([0],2*width/min);
  if(!inset||Math.abs(inset.distance-width)>Math.max(1e-9,width*1e-6))return fail('Face inset would collapse; reduce width');
  const ids=f.map(outerId),normal=source.faceNormal(i);
  for(let j=0;j<n;j++){
   const v=local.vertices[local.faces[0][j]];
   // Every original oriented half-plane must retain an interior hole.
   for(let k=0;k<n;k++)if(points[(k+1)%n].clone().sub(points[k]).cross(v.clone().sub(points[k])).dot(normal)<width*points[k].distanceTo(points[(k+1)%n])*(1-1e-5))return fail('Inset crossed a face boundary; reduce width');
   const next=local.vertices[local.faces[0][(j+1)%n]],oldEdge=points[(j+1)%n].clone().sub(points[j]);
   if(next.clone().sub(v).dot(oldEdge)<=oldEdge.lengthSq()*1e-7)return fail('Inset hole collapsed; reduce width');
  }
  const map=[...ids];for(let j=n;j<local.vertices.length;j++){map[j]=vertices.length;vertices.push(local.vertices[j].clone());}
  for(const fi of inset.sideFaceIndices){faces.push(local.faces[fi].map(j=>map[j]));groups.push(source.faceGroups?.[i]??null);}
  for(let j=0;j<n;j++){const strength=source.creases?.get(edge(f[j],f[(j+1)%n]));if(strength)creases.set(edge(ids[j],ids[(j+1)%n]),strength);}
 }
 const mesh=new EditableMesh(vertices,faces,creases,groups);
 // Existing Solidify topology inspection rejects nonmanifold edge and
 // vertex-only patch contacts before either surface or solid is exposed.
 const check=analyzeSolidifyInput(mesh);if(!check.ok)return fail('Web topology: '+check.reason);
 if(thickness>0){const solid=solidifyOpenMesh(mesh,thickness);if(!solid.ok)return fail('Solid Web: '+solid.reason);}
 return {ok:true,mesh,sourceFaces:plan.ids.length,width,thickness};
}
