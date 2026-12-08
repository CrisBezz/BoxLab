import * as THREE from 'three';
import {validateThrough} from './through-kernel.js?v=0.36.18.1305';
import {inspectFaceSplit,splitFace} from './topology-kernel.js?v=0.36.18.208';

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
 let added=0;
 for(const [source,target] of pairs){
  const a=find(before.vertices[source]),b=find(candidate.vertices[target]);if(a<0||b<0||a===b)continue;
  const check=inspectFaceSplit(retiled,a,b);if(!check.ok)continue;
  const point=retiled.vertices,face=retiled.faces[check.faceIndex],normal=new THREE.Triangle(point[face[0]],point[face[1]],point[face[2]]).getNormal(new THREE.Vector3());
  if(!normal.lengthSq()||face.some(v=>Math.abs(point[v].clone().sub(point[face[0]]).dot(normal))>eps*4))continue;
  const group=retiled.faceGroups?.[check.faceIndex]??null;
  const split=splitFace(retiled,a,b,{faceIndex:check.faceIndex});if(!split.ok)continue;
  retiled.faceGroups.splice(check.faceIndex,1,group,group);
  for(let i=0;i<capIndices.length;i++)if(capIndices[i]>check.faceIndex)capIndices[i]++;
  added++;
 }
 if(!added||!validateThrough(retiled,eps).ok||!sameSurface(retiled,cut.mesh,eps))return null;
 return {mesh:retiled,faceIndices:capIndices};
}
