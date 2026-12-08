import * as THREE from 'three';
import {validateThrough} from './through-kernel.js?v=0.36.18.1305';
import {inspectFaceSplit,splitFace} from './topology-kernel.js?v=0.36.18.208';
import {installDissolveTopology} from './dissolve-topology.js?v=0.32.4';

// Use the established connected-extrusion owner for an inward corner only when
// its *displayed triangles* are the same oriented surface as the finite cut.
// A closed mesh and matching volume alone missed intersecting walls in .1280.
function surface(mesh,limit){
 const triangles=[];
 for(const face of mesh.faces){
  for(let i=1;i<face.length-1;i++){
   const triangle=new THREE.Triangle(mesh.vertices[face[0]],mesh.vertices[face[i]],mesh.vertices[face[i+1]]);
   if(triangle.getArea()>1e-12)triangles.push(triangle);
   if(triangles.length>limit)return null;
  }
 }
 return triangles;
}
function sameSurface(a,b,eps){
 const scale=new THREE.Box3().setFromPoints(a.vertices).getSize(new THREE.Vector3()).length();
 if(scale<=eps)return false;
 const A=surface(a,96),B=surface(b,96);if(!A?.length||!B?.length)return false;
 const sum=tris=>tris.reduce((n,t)=>n+t.getArea(),0),area=sum(A);
 if(Math.abs(area-sum(B))>Math.max(eps*scale*32,area*1e-7))return false;
 const volume=mesh=>mesh.faces.reduce((n,f)=>{for(let i=1;i<f.length-1;i++)n+=mesh.vertices[f[0]].dot(mesh.vertices[f[i]].clone().cross(mesh.vertices[f[i+1]]))/6;return n;},0);
 if(Math.abs(volume(a)-volume(b))>Math.max(eps*scale*scale*32,Math.abs(volume(a))*1e-7))return false;
 const contains=(from,to)=>from.every(t=>{
  const mid=t.getMidpoint(new THREE.Vector3()),samples=[t.a,t.b,t.c,mid,
   t.a.clone().add(t.b).multiplyScalar(.5),t.b.clone().add(t.c).multiplyScalar(.5),t.c.clone().add(t.a).multiplyScalar(.5)];
  const n=t.getNormal(new THREE.Vector3());
  return samples.every(p=>to.some(u=>u.getNormal(new THREE.Vector3()).dot(n)>.9999&&
   u.closestPointToPoint(p,new THREE.Vector3()).distanceTo(p)<=eps*4));
 });
 return contains(A,B)&&contains(B,A);
}
function onOriginalEdge(point,before,eps){
 return before.faces.some(face=>face.some((a,i)=>{
  const start=before.vertices[a],end=before.vertices[face[(i+1)%face.length]],delta=end.clone().sub(start),length=delta.lengthSq();
  if(length<=eps*eps)return false;
  const t=point.clone().sub(start).dot(delta)/length;
  return t>eps/Math.sqrt(length)&&t<1-eps/Math.sqrt(length)&&start.clone().addScaledVector(delta,t).distanceTo(point)<=eps*4;
 }));
}
function removeStraightNewVertices(mesh,before,eps){
 const creaseEnds=new Set([...mesh.creases].filter(([,strength])=>strength>0).flatMap(([key])=>key.split(':').map(Number)));
 for(let id=0;id<mesh.vertices.length;id++){
  if(creaseEnds.has(id)||before.vertices.some(v=>v.distanceTo(mesh.vertices[id])<=eps*4))continue;
  const uses=mesh.faces.flatMap((face,fi)=>face.includes(id)?[{face,fi,slot:face.indexOf(id)}]:[]);
  if(!uses.length||uses.some(({face,slot})=>{
   const p=mesh.vertices[face[(slot+face.length-1)%face.length]],q=mesh.vertices[id],r=mesh.vertices[face[(slot+1)%face.length]],a=q.clone().sub(p),b=r.clone().sub(q);
   return a.dot(b)<=0||a.clone().cross(b).length()>eps*(a.length()+b.length());
  }))continue;
  for(const {face,slot} of uses)face.splice(slot,1);
 }
 mesh.compactUnusedVertices?.({preserveLoose:true});
}
function removeTransversePartitions(mesh,before,pairs,eps,capIndices){
 installDissolveTopology(mesh.constructor);
 let removed=0;
 for(const [source,target] of pairs){
  const a=mesh.vertices.findIndex(v=>v.distanceTo(before.vertices[source])<=eps*4);
  const b=mesh.vertices.findIndex(v=>v.distanceTo(target)<=eps*4);
  if(a<0||b<0)continue;
  const diagonal=mesh.vertices[b].clone().sub(mesh.vertices[a]);
  for(const edge of mesh.edges()){
   if(edge.a!==b&&edge.b!==b)continue;
   const other=edge.a===b?edge.b:edge.a,p=mesh.vertices[other];
   if(!p||other<before.vertices.length||!onOriginalEdge(p,before,eps))continue;
   const direction=p.clone().sub(mesh.vertices[b]);
   if(direction.lengthSq()<=eps*eps||Math.abs(direction.normalize().dot(diagonal.clone().normalize()))>.9999)continue;
   const index=mesh.edges().findIndex(e=>e.a===edge.a&&e.b===edge.b||e.a===edge.b&&e.b===edge.a),info=mesh.dissolveEdgeInfo?.(index);
   if(!info||(mesh.creases.get(info.edgeKey)||0)>0)continue;
   const [f0,f1]=info.faceIndices,n=mesh.faceNormal(f0),origin=mesh.vertices[mesh.faces[f0][0]];
   if(n.dot(mesh.faceNormal(f1))<.999999||[...mesh.faces[f0],...mesh.faces[f1]].some(v=>Math.abs(mesh.vertices[v].clone().sub(origin).dot(n))>eps*4))continue;
   if((mesh.faceGroups?.[f0]??null)!==(mesh.faceGroups?.[f1]??null))continue;
   const keep=Math.min(f0,f1),drop=Math.max(f0,f1);
   mesh.faces[keep]=[...info.merged];mesh.faces.splice(drop,1);mesh.faceGroups.splice(drop,1);
   for(let i=0;i<capIndices.length;i++)if(capIndices[i]===drop)capIndices[i]=keep;else if(capIndices[i]>drop)capIndices[i]--;
   removed++;break;
  }
 }
 if(removed)removeStraightNewVertices(mesh,before,eps);
 return removed;
}
export function connectedInwardIfEquivalent(before,ids,distance,cut,extrudeConnected){
 if(!cut?.ok||ids.length<2||!ids.every(i=>before.faces[i]?.length>=3))return null;
 if(before.looseEdges?.size||before.looseVertices?.size)return null;
 const groups=new Set(ids.map(i=>before.faceGroups?.[i]??null));
 const candidate=before.clone(),result=extrudeConnected(candidate,ids,distance);
 if(!result||result.ok===false||result.regionCount!==1)return null;
 const sideGroup=groups.size===1?groups.values().next().value:null;
 candidate.faceGroups=candidate.faces.map((_,i)=>i<before.faces.length?(before.faceGroups?.[i]??null):sideGroup);
 const scale=new THREE.Box3().setFromPoints(before.vertices).getSize(new THREE.Vector3()).length(),eps=Math.max(scale*5e-7,1e-10);
 if(!validateThrough(candidate,eps).ok)return null;
 if(groups.size===1&&sameSurface(candidate,cut.mesh,eps))return {mesh:candidate,faceIndices:[...ids]};
 // Where the displaced region touches an existing shell, the connected strip
 // overlaps that shell. Keep the finite solid and transfer only the diagonal
 // direction edges that lie on its actual planar surface. This works for any
 // eligible corner, without guessing a screen-space 45-degree cut.
 const retiled=cut.mesh.clone(),capIndices=[...cut.faceIndices],pairs=new Map();
 for(const fi of ids)before.faces[fi].forEach((source,i)=>{
  const target=candidate.faces[fi]?.[i];if(Number.isInteger(target)&&target!==source)pairs.set(source,target);
 });
 const find=p=>retiled.vertices.findIndex(q=>q.distanceTo(p)<=eps*4);
 let added=0;const diagonalPairs=[];
 for(const [source,target] of pairs){
  const a=find(before.vertices[source]),b=find(candidate.vertices[target]);if(a<0||b<0||a===b)continue;
  const check=inspectFaceSplit(retiled,a,b);if(!check.ok)continue;
  const point=retiled.vertices,face=retiled.faces[check.faceIndex],normal=new THREE.Triangle(point[face[0]],point[face[1]],point[face[2]]).getNormal(new THREE.Vector3());
  if(!normal.lengthSq()||face.some(v=>Math.abs(point[v].clone().sub(point[face[0]]).dot(normal))>eps*4))continue;
  const group=retiled.faceGroups?.[check.faceIndex]??null;
  const split=splitFace(retiled,a,b,{faceIndex:check.faceIndex});if(!split.ok)continue;
  retiled.faceGroups.splice(check.faceIndex,1,group,group);
  for(let i=0;i<capIndices.length;i++)if(capIndices[i]>check.faceIndex)capIndices[i]++;
  diagonalPairs.push([source,candidate.vertices[target]]);
  added++;
 }
 if(added)removeTransversePartitions(retiled,before,diagonalPairs,eps,capIndices);
 if(!added||!validateThrough(retiled,eps).ok||!sameSurface(retiled,cut.mesh,eps))return null;
 return {mesh:retiled,faceIndices:capIndices};
}
