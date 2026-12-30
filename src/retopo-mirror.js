import * as THREE from 'three';
import {LineSegments2} from 'three/addons/lines/LineSegments2.js';
import {LineSegmentsGeometry} from 'three/addons/lines/LineSegmentsGeometry.js';
import {LineMaterial} from 'three/addons/lines/LineMaterial.js';

// Retopo only sets up the authoring plane. BoxLab's native Mirror modifier
// owns the generated mesh, winding, seam weld, evaluated display and export.
const EPS=1e-7,MAX_SEGMENTS=4096;
const axes=['x','y','z'];
export const onRetopoMirror=(point,axis='x',offset=0)=>axes.includes(axis)&&Math.abs(point[axis]-offset)<=EPS;
export function retopoHalfSide(mesh,axis='x',offset=0){
 if(!axes.includes(axis)||!Number.isFinite(offset)||Math.abs(offset)>1e6)return null;
 let side=0;
 for(const v of mesh.vertices){
  if(!Number.isFinite(v[axis]))return null;
  if(onRetopoMirror(v,axis,offset))continue;
  const next=Math.sign(v[axis]-offset);
  if(side&&side!==next)return null;
  side=next;
 }
 return side;
}
export function retopoMirrorCompatible(mesh,axis='x',offset=0){
 return retopoHalfSide(mesh,axis,offset)!==null&&mesh.faces.every(f=>f.some(i=>!onRetopoMirror(mesh.vertices[i],axis,offset)));
}
function sectionOnAxis(mesh,axis,offset){
 const others=axes.filter(a=>a!==axis),on=v=>onRetopoMirror(v,axis,offset),zero=p=>{p[axis]=offset;return p;};
 const segments=[],keys=new Set(),key=p=>others.map(a=>p[a]).map(n=>Math.round(n/EPS)).join(':');
 for(const f of mesh.faces)for(let i=1;i<f.length-1;i++){
  // Same triangle fan as the actual reference picker, not a second mesh cut.
  const tri=[mesh.vertices[f[0]],mesh.vertices[f[i]],mesh.vertices[f[i+1]]];
  if(tri.every(on))continue;
  const hits=new Map();
  for(let j=0;j<3;j++){
   const a=tri[j],b=tri[(j+1)%3];
   if(on(a))hits.set(key(a),zero(a.clone()));
   else if(!on(b)&&Math.sign(a[axis]-offset)!==Math.sign(b[axis]-offset)){
    const p=zero(a.clone().lerp(b,(a[axis]-offset)/(a[axis]-b[axis])));
    hits.set(key(p),p);
   }
  }
  if(hits.size!==2)continue;
  const edge=[...hits.keys()].sort().join('|');if(keys.has(edge))continue;
  keys.add(edge);segments.push(new THREE.Line3(...hits.values()));
  if(segments.length>MAX_SEGMENTS)return null;
 }
 return segments;
}
export function createRetopoMirrorLine(mesh,axis='x',offset=0){
 if(!axes.includes(axis)||!Number.isFinite(offset)||Math.abs(offset)>1e6)return null;
 const segments=sectionOnAxis(mesh,axis,offset);
 if(!segments?.length)return null;
 const geometry=new LineSegmentsGeometry().setPositions(segments.flatMap(s=>[...s.start.toArray(),...s.end.toArray()]));
 const material=new LineMaterial({color:0x68edcc,linewidth:2,depthTest:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-3,polygonOffsetUnits:-3,transparent:true,opacity:.7});
 const line=new LineSegments2(geometry,material);
 line.name=`Retopo ${axis.toUpperCase()} centre line`;line.visible=false;line.frustumCulled=false;line.renderOrder=93;
 line.raycast=()=>{};
 const point=new THREE.Vector3();
 return {
  line,
  snap(hit,surface,camera,rect,x,y,railReach=13){
   if(!hit||!rect.width||!rect.height)return null;
   // Screen distance is necessary for touch/pen ergonomics; world distance
   // prevents jumping through a silhouette to a similarly positioned rear seam.
   const shifted=hit.point.clone().project(camera);
   const reach=Math.max(13,Math.min(96,railReach)),worldReach=shifted.clone().setX(shifted.x+2*reach/rect.width).unproject(camera).distanceTo(hit.point)*2;
   let best=null;
   for(const segment of segments){
    segment.closestPointToPoint(hit.point,true,point);
    const distance=point.distanceTo(hit.point);
    if(distance>worldReach||best&&distance>=best.distance)continue;
    const p=point.clone().project(camera);
    if(Math.abs(p.z)>1)continue;
    const px=rect.left+(p.x*.5+.5)*rect.width,py=rect.top+(.5-p.y*.5)*rect.height;
    if(Math.hypot(px-x,py-y)>reach)continue;
    best={point:point.clone(),distance,px,py};
   }
   if(!best)return null;
   const visible=surface.hit(camera,rect,best.px,best.py);
   if(!visible||visible.point.distanceTo(best.point)>Math.max(.00001,visible.distance*.00001))return null;
   return {...hit,point:best.point};
  },
  dispose(){line.removeFromParent();geometry.dispose();material.dispose();}
 };
}
