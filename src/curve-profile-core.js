import * as THREE from 'three';
import {EditableMesh} from './mesh.js';
import {makeCurveBalloon} from './curve-balloon-core.js?v=0.36.18.830';
import {fitAddObjectToUnitCube} from './add-object-fit.js?v=0.36.18.796';
import {deriveInstancePlacement} from './instance-core.js?v=0.36.18.343';
export function curvePoints(profile){
 const points=profile?.points;
 if(!Array.isArray(points)||points.length<2||points.length>128||points.some(p=>!Number.isFinite(p.x)||!Number.isFinite(p.y)||(profile.spatial&&(!Number.isFinite(p.z)||profile.output==='balloon'))))throw Error('Draw a curve with 2–128 points');
 const v=points.map(p=>new THREE.Vector3(p.x,p.y,profile.spatial?p.z:0)),closed=!!profile.closed;
 if(closed&&points.length<3)throw Error('A closed curve needs at least 3 points');
 if(v.some((p,i)=>i&&p.distanceToSquared(v[i-1])<1e-12)||closed&&v[0].distanceToSquared(v.at(-1))<1e-12)throw Error('Separate neighbouring points');
 if(!profile.smooth)return v;
 const count=Math.max(8,Math.min(128,Math.round(Number(profile.detail)||32)));
 const sampled=new THREE.CatmullRomCurve3(v,closed,'centripetal').getPoints(count);
 if(closed)sampled.pop();return sampled;
}
// Authoring operations change only the selected draft knot list, never fit
// the mesh again. Smooth insertion starts on the current interpolated path.
export function editSpatialCurvePoint(profile,index,action){
 const n=profile?.points?.length;
 if(!profile?.spatial||profile.output==='balloon'||!Number.isInteger(index)||index<0||index>=n||
   (action==='insert'?n>=128:action==='remove'?n<=(profile.closed?3:2):true))return null;
 try{
  const points=profile.points.map(p=>new THREE.Vector3(p.x,p.y,p.z));
  const next={...profile,points:profile.points.slice()};
  if(action==='remove')next.points.splice(index,1);
  else{
   const end=!profile.closed&&index===n-1;
   const p=end?points[index].clone().addScaledVector(points[index].clone().sub(points[index-1]),.5):
    profile.smooth?new THREE.CatmullRomCurve3(points,profile.closed,'centripetal').getPoint((index+.5)/(profile.closed?n:n-1)):
    points[index].clone().lerp(points[(index+1)%n],.5);
   next.points.splice(index+1,0,{x:p.x,y:p.y,z:p.z});
  }
  curvePoints(next);
  return {profile:next,index:action==='insert'?index+1:Math.min(index,n-2)};
 }catch{return null;}
}
export function makeCurveProfile(profile){
 const vertices=curvePoints(profile),mesh=profile.output==='balloon'?makeCurveBalloon(vertices,profile):new EditableMesh(vertices,[]);
 mesh.looseEdges=new Set();mesh.looseVertices=new Set();
 if(profile.output!=='balloon'){for(let i=1;i<vertices.length;i++)mesh.looseEdges.add(mesh.edgeKey(i-1,i));
 if(profile.closed)mesh.looseEdges.add(mesh.edgeKey(vertices.length-1,0));}
 if(!profile.spatial)fitAddObjectToUnitCube(mesh);
 if(profile.placement){if(!Array.isArray(profile.placement)||profile.placement.length!==16||!profile.placement.every(Number.isFinite))throw Error('Invalid curve placement');const matrix=new THREE.Matrix4().fromArray(profile.placement);mesh.vertices.forEach(v=>v.applyMatrix4(matrix));}
 return mesh;
}
// Carry the original unit fit into the placement once. Never refit when a
// handle moves, or untouched handles shift and the guide swims under the Pencil.
export function spatialCurveProfile(profile){
 if(profile.output==='balloon')throw Error('Balloon outlines stay planar');
 const next=structuredClone(profile);
 if(next.spatial)return next;
 const bounds=new THREE.Box3().setFromPoints(curvePoints(next)),size=bounds.getSize(new THREE.Vector3()),centre=bounds.getCenter(new THREE.Vector3());
 const extent=Math.max(size.x,size.y,size.z);
 if(!Number.isFinite(extent)||extent<=0)throw Error('Invalid curve dimensions');
 const fit=new THREE.Matrix4().makeScale(1/extent,1/extent,1/extent).setPosition(centre.multiplyScalar(-1/extent));
 next.placement=new THREE.Matrix4().fromArray(next.placement||new THREE.Matrix4().elements).multiply(fit).toArray();
 next.points=next.points.map(({x,y})=>({x,y,z:0}));next.spatial=true;
 return next;
}
export function editableCurveProfile(object){
 if(!object?.curveProfile||object.curveProfile.version!==1||object.locked||object.kind==='reference'||object.sourceId||object.settings?.subd||Object.values(object.settings?.mirror||{}).some(Boolean))return null;
 if(object.curveProfile.output==='balloon'&&(object.mesh?.creases?.size||object.mesh?.faceGroups?.some(Boolean)||object.mesh?.looseVertices?.size))return null;
 try{const profile=structuredClone(object.curveProfile),base=makeCurveProfile(profile);if([...base.looseEdges].sort().join()!==[...(object.mesh.looseEdges||[])].sort().join())return null;const delta=deriveInstancePlacement(base,object.mesh);if(!delta)return null;
  profile.placement=delta.multiply(new THREE.Matrix4().fromArray(profile.placement||new THREE.Matrix4().elements)).elements.slice();return profile;
 }catch{return null;}
}
