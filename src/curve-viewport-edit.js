import * as THREE from 'three';
import {LineSegments2} from 'three/addons/lines/LineSegments2.js';
import {LineSegmentsGeometry} from 'three/addons/lines/LineSegmentsGeometry.js';
import {LineMaterial} from 'three/addons/lines/LineMaterial.js';

const NS='http://www.w3.org/2000/svg';
const world=(p,m)=>new THREE.Vector3(p.x,p.y,p.z).applyMatrix4(m);
const state=()=>globalThis.__boxlabBridgeState;
const style=document.createElement('style');
style.textContent=`
#curveWorldHandles {position:absolute;inset:0;width:100%;height:100%;z-index:8;overflow:hidden;pointer-events:none;touch-action:none}
#viewportWrap:has(>#curveWorldHandles) #totalGizmo {display:none!important}
@media(min-width:760px){
 #viewportWrap:has(>#curveWorldHandles) > #boxlabToolSessionHost[data-viewport-dock="true"] {left:12px!important;transform:none!important;max-width:min(310px,40vw)!important}
}
#curveWorldHandles g {pointer-events:none}
#curveWorldHandles .curve-hit {pointer-events:fill;fill:transparent;touch-action:none;cursor:grab}
#curveWorldHandles .curve-dot {fill:#ffc063;stroke:#1b2633;stroke-width:2.5;pointer-events:none}
#curveWorldHandles [data-selected] .curve-dot {fill:#9dfff6;stroke:#186778;stroke-width:3}
#curveWorldHandles [data-dragging] .curve-dot {fill:#fff2cd;stroke:#6a3b0c}
`;
document.head.append(style);

// A private 3D preview plus constant-size hit targets. Empty space is not
// intercepted, so the existing viewport can orbit to a second working angle.
export function createCurveViewportEdit({wrap,id,original,onSelect,onDrag,onEnd,onInvalid,isValid,getPlane,onEdgeOn}){
 const {scene,renderer}=state();
 const svg=document.createElementNS(NS,'svg');
 svg.id='curveWorldHandles';svg.setAttribute('aria-label','Curve control points');
 wrap.append(svg);
 let curve=null,placement=new THREE.Matrix4(),inverse=new THREE.Matrix4(),dots=[],frame=0,gesture=null,disposed=false;
 const material=new LineMaterial({color:0xffbf62,linewidth:3.6,depthTest:false,depthWrite:false,toneMapped:false});
 const stroke=new LineSegments2(new LineSegmentsGeometry(),material);
 stroke.name='BoxLab Curve edit preview';stroke.renderOrder=30;stroke.frustumCulled=false;stroke.raycast=()=>{};
 stroke.visible=false;scene.add(stroke);globalThis.__boxlabRenderModes?.showCurveEdit(id);
 function segmentPositions(vs,closed){
  const xyz=[];
  for(let i=1;i<vs.length;i++)xyz.push(...vs[i-1].toArray(),...vs[i].toArray());
  if(closed&&vs.length>2)xyz.push(...vs.at(-1).toArray(),...vs[0].toArray());
  return xyz;
 }
 const ghostGeometry=new LineSegmentsGeometry().setPositions(segmentPositions(original.vertices,original.closed));
 const ghostMaterial=new LineMaterial({color:0x66e4ff,linewidth:2.5,depthTest:false,depthWrite:false,toneMapped:false,dashed:true});
 const ghost=new LineSegments2(ghostGeometry,ghostMaterial);
 ghost.computeLineDistances();
 const distances=ghostGeometry.getAttribute('instanceDistanceEnd');
 const dash=(distances.getX(distances.count-1)||1)/48;
 ghostMaterial.dashSize=dash;ghostMaterial.gapSize=dash*.65;
 ghost.name='BoxLab Curve original ghost';ghost.renderOrder=29;ghost.raycast=()=>{};
 ghost.visible=false;scene.add(ghost);
 function setSelected(index){
  dots.forEach((dot,i)=>dot.toggleAttribute('data-selected',i===index));
 }

 function projectHandles(){
  if(disposed)return;
  if(!isValid()){onInvalid();return;}
  const {camera}=state(),canvas=renderer.domElement.getBoundingClientRect(),bounds=svg.getBoundingClientRect();
  if(camera&&canvas.width&&canvas.height&&curve){
   const q=new THREE.Vector3();
   curve.points.forEach((p,i)=>{
    q.copy(world(p,placement)).project(camera);
    const g=dots[i];
    if(![q.x,q.y,q.z].every(Number.isFinite)||Math.abs(q.z)>1||Math.abs(q.x)>1.06||Math.abs(q.y)>1.06){g.setAttribute('display','none');return;}
    g.removeAttribute('display');
    g.setAttribute('transform',`translate(${canvas.left-bounds.left+(q.x+1)*canvas.width/2} ${canvas.top-bounds.top+(1-q.y)*canvas.height/2})`);
   });
  }
  frame=requestAnimationFrame(projectHandles);
 }
 function syncDots(count){
  while(dots.length>count)dots.pop().remove();
  while(dots.length<count){
   const g=document.createElementNS(NS,'g');g.dataset.curveWorldPoint=String(dots.length);g.setAttribute('display','none');
   for(const [klass,r] of [['curve-hit',17],['curve-dot',6]]){
    const c=document.createElementNS(NS,'circle');c.setAttribute('class',klass);c.setAttribute('r',r);g.append(c);
   }
   svg.append(g);dots.push(g);
  }
 }
 function render(profile,mesh){
  curve=profile;placement.fromArray(profile.placement);inverse.copy(placement).invert();
  syncDots(profile.points.length);
  const xyz=segmentPositions(mesh?.vertices||[],profile.closed);
  if(xyz.length){
   const g=new LineSegmentsGeometry().setPositions(xyz);
   stroke.geometry.dispose();stroke.geometry=g;
  }
  stroke.visible=xyz.length>0;
 }
 function hit(e,plane,camera,minimumDot=0){
  const r=renderer.domElement.getBoundingClientRect();
  if(!r.width||!r.height)return null;
  const ray=new THREE.Raycaster();
  ray.setFromCamera({x:(e.clientX-r.left)*2/r.width-1,y:1-(e.clientY-r.top)*2/r.height},camera);
  if(Math.abs(ray.ray.direction.dot(plane.normal))<minimumDot)return null;
  return ray.ray.intersectPlane(plane,new THREE.Vector3());
 }
 const claim=e=>{e.preventDefault();e.stopImmediatePropagation();};
 function down(e){
  const handle=e.target?.closest?.('[data-curve-world-point]');
  if(!svg.contains(handle)||!curve||gesture||!e.isPrimary||e.button>0)return;
  const index=Number(handle.dataset.curveWorldPoint),{camera,controls}=state();
  claim(e);onSelect(index);
  const kind=getPlane(),axis={xy:[0,0,1],xz:[0,1,0],yz:[1,0,0]}[kind];
  const normal=axis?new THREE.Vector3(...axis):camera.getWorldDirection(new THREE.Vector3());
  const start=world(curve.points[index],placement),plane=new THREE.Plane().setFromNormalAndCoplanarPoint(normal,start);
  const minimumDot=axis ? .12 : 0;
  const anchor=hit(e,plane,camera,minimumDot);
  if(!anchor){onEdgeOn(kind);return;}
  const target=e.target;
  try{target.setPointerCapture(e.pointerId);}catch{return;}
  gesture={id:e.pointerId,index,plane,camera,start,anchor,handle,target,minimumDot,controls,enabled:controls?.enabled,x:e.clientX,y:e.clientY,moved:false};
  if(controls)controls.enabled=false;
  handle.setAttribute('data-dragging','');
 }
 function move(e){
  const g=gesture;if(!g||e.pointerId!==g.id)return;
  claim(e);
  if(!g.moved&&Math.hypot(e.clientX-g.x,e.clientY-g.y)<3)return;
  const p=hit(e,g.plane,g.camera,g.minimumDot);
  if(!p)return;
  p.sub(g.anchor).add(g.start).applyMatrix4(inverse);
  if(p.toArray().every(n=>Number.isFinite(n)&&Math.abs(n)<1e7)){
   g.moved=true;onDrag(g.index,{x:p.x,y:p.y,z:p.z});
  }
 }
 function release(){
  const g=gesture;if(!g)return;gesture=null;
  if(g.controls)g.controls.enabled=g.enabled;
  g.handle.removeAttribute('data-dragging');
  try{g.target.releasePointerCapture(g.id);}catch{}
 }
 function end(e,cancelled=false){
  if(!gesture||e.pointerId!==gesture.id)return;
  claim(e);
  if(!cancelled)move(e);
  const moved=gesture.moved;
  release();onEnd(cancelled,moved);
 }
 const up=e=>end(e),cancel=e=>end(e,true);
 const entries=[['pointerdown',down],['pointermove',move],['pointerup',up],['pointercancel',cancel]];
 for(const [type,handler] of entries)window.addEventListener(type,handler,true);
 svg.addEventListener('lostpointercapture',e=>{if(e.target===gesture?.target)cancel(e);});
 frame=requestAnimationFrame(projectHandles);
 return {render,setSelected,get dragging(){return !!gesture;},showOriginal(value){ghost.visible=!!value;},close(){
  disposed=true;cancelAnimationFrame(frame);release();
  for(const [type,handler] of entries)window.removeEventListener(type,handler,true);
  svg.remove();scene.remove(stroke,ghost);stroke.geometry.dispose();material.dispose();ghostGeometry.dispose();ghostMaterial.dispose();
  globalThis.__boxlabRenderModes?.showCurveEdit();
 }};
}
