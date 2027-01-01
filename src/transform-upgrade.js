import * as THREE from 'three';

const canvas=document.querySelector('#viewport');
const status=document.querySelector('#selectionStatus');
const strip=document.querySelector('#transformStrip');
const toolButtons=[...document.querySelectorAll('#toolModes button')];
const axisSnapToggle=document.querySelector('#axisSnapToggle');
const inferenceSnapToggle=document.querySelector('#inferenceSnapToggle');
const quickSnap=document.querySelector('.quick-snap');
const DRAG_THRESHOLD=8;
const REF_VERTEX_PX=18;
const REF_EDGE_PX=16;
let gesture=null,constraint='free',angleSnap=true,refMarker=null,refGuide=null;

const precision=document.createElement('div');
precision.id='transformPrecision';
precision.innerHTML='<button type="button" data-constraint="free">Free</button><button type="button" data-constraint="x">X</button><button type="button" data-constraint="y">Y</button><button type="button" data-constraint="z">Z</button><button type="button" data-constraint="auto">Auto</button><button type="button" id="transformSnapBtn">15°</button><input id="transformValue" inputmode="decimal" placeholder="Value" aria-label="Transform numeric value" />';
strip?.append(precision);
const valueInput=precision.querySelector('#transformValue'),snapButton=precision.querySelector('#transformSnapBtn');

if(quickSnap) quickSnap.style.display='';
if(inferenceSnapToggle) inferenceSnapToggle.disabled=false;

function state(){return globalThis.__boxlabBridgeState;}
function bridge(){return globalThis.__boxlabSelectionBridge;}
function mode(){return bridge()?.mode?.()||document.querySelector('#selectionModes button.active')?.dataset?.mode||'face';}
function gestureDebug(stage,detail=null){globalThis.__boxlabGestureDebug?.log?.(stage,detail);}
function multiObjectTransformActive(){const s=globalThis.__boxlabObjectSelection;return mode()==='object'&&(s?.ids?.size||0)>1;}
function activeToolButton(){return document.querySelector('#toolModes button.active');}
function tool(){return globalThis.__boxlabTransformArming?.tool?.()||activeToolButton()?.dataset?.tool||null;}
function directFaceToolActive(){return !!document.querySelector('#extrudeBtn.active,#insetBtn.active');}
function selected(){return [...new Set(bridge()?.indices?.()||[])];}
function render(){document.querySelector('#cageToggle')?.dispatchEvent(new Event('change',{bubbles:true}));}
function axisVector(axis,g=null){const v=new THREE.Vector3(axis==='x'?1:0,axis==='y'?1:0,axis==='z'?1:0);return g?.localFrame?v.applyQuaternion(g.localFrame.quaternion):v;}
function pivotFrame(){return globalThis.__boxlabLocalPivot?.frame?.()||null;}
function scalePoint(v,c,axis,factor,frame){if(frame&&globalThis.__boxlabLocalPivot?.scale)return globalThis.__boxlabLocalPivot.scale(v,c,axis,factor,frame);v.sub(c);if(axis)v[axis]*=factor;else v.multiplyScalar(factor);return v.add(c);}
function moveTargets(mesh,indices,delta,weights){
  if(weights){for(const [i,w] of weights)mesh.vertices[i].addScaledVector(delta,w);}
  else indices.forEach(i=>mesh.vertices[i].add(delta));
}
function scaleTargets(mesh,indices,g,axis,factor,weights){
  if(weights){for(const [i,w] of weights)scalePoint(mesh.vertices[i],g.center,axis,1+(factor-1)*w,g.localFrame);}
  else indices.forEach(i=>scalePoint(mesh.vertices[i],g.center,axis,factor,g.localFrame));
}
function rotateTargets(mesh,indices,center,axis,angle,rotation,weights){
  if(weights){
    const q=new THREE.Quaternion();
    for(const [i,w] of weights)mesh.vertices[i].sub(center).applyQuaternion(q.setFromAxisAngle(axis,angle*w)).add(center);
  }else indices.forEach(i=>mesh.vertices[i].sub(center).applyQuaternion(rotation).add(center));
}
function explicitAxis(){const gizmo=globalThis.__boxlabTotalGizmo?.activeConstraint?.();if(['x','y','z'].includes(gizmo))return gizmo;return ['x','y','z'].includes(constraint)?constraint:null;}
function activeGizmoSpec(){return globalThis.__boxlabActiveGizmoDrag||globalThis.__boxlabTotalGizmo?.activeDragSpec?.()||null;}
function softAngleDetent(deg){
  const targets=[0,5,15,30,45,60,90,120,135,180];
  const sign=deg<0?-1:1,abs=Math.abs(deg);
  let best=targets[0];
  for(const target of targets)if(Math.abs(target-abs)<Math.abs(best-abs))best=target;
  return Math.abs(best-abs)<=5?{value:sign*best,snapped:true,target:best}:{value:deg,snapped:false,target:null};
}
function softScaleDetent(factor){
  const targets=[.25,.5,.75,1,1.25,1.5,2,3,4];
  let best=targets[0];
  for(const target of targets)if(Math.abs(Math.log(target/factor))<Math.abs(Math.log(best/factor)))best=target;
  return Math.abs(Math.log(best/factor))<=.065?{value:best,snapped:true,target:best}:{value:factor,snapped:false,target:null};
}
function constraintLabel(){return constraint==='free'?'Free':constraint==='auto'?'Auto':constraint.toUpperCase();}
function axisSnapOn(){return !!axisSnapToggle?.checked;}
function inferenceSnapOn(){return !!inferenceSnapToggle?.checked;}
function syncPrecision(){const armed=globalThis.__boxlabTransformArming?.active?.()??!!tool();const armedConstraint=globalThis.__boxlabTransformArming?.constraint?.()||constraint;if(armed)constraint=armedConstraint||'free';precision.querySelectorAll('[data-constraint]').forEach(b=>b.classList.toggle('active',armed&&b.dataset.constraint===constraint));const t=tool();if(snapButton){snapButton.classList.toggle('active',angleSnap);snapButton.hidden=t!=='rotate';}if(valueInput){valueInput.placeholder=t==='move'?'Distance':t==='scale'?'Scale':t==='rotate'?'Degrees':'Transform';valueInput.classList.toggle('with-snap',t==='rotate');}}
function selectionVertices(mesh,m,ids){if(!mesh)return[];if(m==='object')return mesh.vertices.map((_,i)=>i);const out=new Set();if(m==='vertex')ids.forEach(i=>{if(mesh.vertices[i])out.add(i);});else if(m==='edge'){const edges=mesh.edges();ids.forEach(i=>{const e=edges[i];if(e){out.add(e.a);out.add(e.b);}});}else if(m==='face')ids.forEach(i=>(mesh.faces[i]||[]).forEach(v=>out.add(v)));return [...out];}
function center(mesh,indices){const c=new THREE.Vector3();indices.forEach(i=>c.add(mesh.vertices[i]));return indices.length?c.multiplyScalar(1/indices.length):c;}
function screenPoint(v,camera){const p=v.clone().project(camera),r=canvas.getBoundingClientRect();return new THREE.Vector2(r.left+(p.x*.5+.5)*r.width,r.top+(-p.y*.5+.5)*r.height);}
function screenAxes(c,camera,localFrame=null){const origin=screenPoint(c,camera),axes={};for(const[name,dir]of Object.entries({x:new THREE.Vector3(1,0,0),y:new THREE.Vector3(0,1,0),z:new THREE.Vector3(0,0,1)}))axes[name]=screenPoint(c.clone().add(localFrame?dir.applyQuaternion(localFrame.quaternion):dir),camera).sub(origin);return axes;}
function chooseAxis(delta,axes){if(delta.lengthSq()<1)return null;const d=delta.clone().normalize();let best=null;for(const[axis,v]of Object.entries(axes)){if(v.lengthSq()<4)continue;const score=Math.abs(d.dot(v.clone().normalize()));if(!best||score>best.score)best={axis,score};}return best?.axis||null;}
function hitSelectedIndex(event,m,ids){const s=state(),camera=s?.camera;if(!camera)return null;const p=new THREE.Vector2(event.clientX,event.clientY);if(m==='vertex'){let best=null;for(const i of ids){const v=s.mesh.vertices[i];if(!v)continue;const d=screenPoint(v,camera).distanceTo(p);if(d<=22&&(!best||d<best.d))best={i,d};}return best?.i??null;}if(m==='edge'){const edges=s.mesh.edges();let best=null;for(const i of ids){const e=edges[i];if(!e)continue;const a=screenPoint(s.mesh.vertices[e.a],camera),b=screenPoint(s.mesh.vertices[e.b],camera),ab=b.clone().sub(a),l=ab.lengthSq();if(l<1)continue;const q=a.clone().addScaledVector(ab,THREE.MathUtils.clamp(p.clone().sub(a).dot(ab)/l,0,1)),d=p.distanceTo(q);if(d<=18&&(!best||d<best.d))best={i,d};}return best?.i??null;}if(m==='face'){const ray=new THREE.Raycaster(),r=canvas.getBoundingClientRect(),ndc=new THREE.Vector2((event.clientX-r.left)/r.width*2-1,-((event.clientY-r.top)/r.height*2-1));ray.setFromCamera(ndc,camera);let best=null;for(const fi of ids){const f=s.mesh.faces[fi];if(!f)continue;const pos=[];for(let i=1;i<f.length-1;i++)for(const vi of[f[0],f[i],f[i+1]]){const v=s.mesh.vertices[vi];pos.push(v.x,v.y,v.z);}const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));const mat=new THREE.MeshBasicMaterial({side:THREE.DoubleSide}),obj=new THREE.Mesh(geo,mat),hit=ray.intersectObject(obj,false)[0];geo.dispose();mat.dispose();if(hit&&(!best||hit.distance<best.distance))best={i:fi,distance:hit.distance};}return best?.i??null;}return m==='object'?0:null;}
function planePoint(event,plane,camera){const r=canvas.getBoundingClientRect(),p=new THREE.Vector2((event.clientX-r.left)/r.width*2-1,-((event.clientY-r.top)/r.height*2-1)),ray=new THREE.Raycaster(),out=new THREE.Vector3();ray.setFromCamera(p,camera);return ray.ray.intersectPlane(plane,out)?out:null;}
function restore(g){for(const[i,v]of g.original)g.mesh.vertices[i].copy(v);}
function axisAmount(g,d){const rail=g.axes[g.axis];if(rail&&rail.lengthSq()>=4)return d.dot(rail)/rail.lengthSq();const dominant=Math.abs(d.x)>=Math.abs(d.y)?d.x:-d.y;return dominant*.01;}
function numeric(){const n=Number(valueInput?.value);return Number.isFinite(n)&&valueInput?.value.trim()!==''?n:null;}
function clearRefVisual(){refMarker?.remove();refGuide?.remove();refMarker=refGuide=null;}
function showRefVisual(ref,inferred,camera){clearRefVisual();if(!ref)return;const p=screenPoint(ref.point,camera),q=screenPoint(inferred,camera);const mark=document.createElement('div');mark.style.cssText='position:fixed;pointer-events:none;width:12px;height:12px;border-radius:50%;border:2px solid white;background:#ffe14a;box-shadow:0 0 0 2px #0008;z-index:10000;transform:translate(-50%,-50%)';mark.style.left=`${p.x}px`;mark.style.top=`${p.y}px`;document.body.appendChild(mark);refMarker=mark;const line=document.createElement('div'),dx=q.x-p.x,dy=q.y-p.y;line.style.cssText='position:fixed;pointer-events:none;height:2px;background:#ffe14a;transform-origin:0 50%;z-index:9999;box-shadow:0 0 4px #0008';line.style.left=`${p.x}px`;line.style.top=`${p.y}px`;line.style.width=`${Math.hypot(dx,dy)}px`;line.style.transform=`rotate(${Math.atan2(dy,dx)}rad)`;document.body.appendChild(line);refGuide=line;}
function referenceUnderPointer(g,event){if(!inferenceSnapOn())return null;const mesh=g.before,camera=g.camera,p=new THREE.Vector2(event.clientX,event.clientY),selectedSet=new Set(g.indices);let bestV=null;mesh.vertices.forEach((v,i)=>{if(selectedSet.has(i))return;const d=screenPoint(v,camera).distanceTo(p);if(d<=REF_VERTEX_PX&&(!bestV||d<bestV.d))bestV={type:'Vertex',index:i,point:v.clone(),d};});if(bestV)return bestV;let bestE=null;const edges=mesh.edges();edges.forEach((e,i)=>{if(selectedSet.has(e.a)&&selectedSet.has(e.b))return;const a=screenPoint(mesh.vertices[e.a],camera),b=screenPoint(mesh.vertices[e.b],camera),ab=b.clone().sub(a),l=ab.lengthSq();if(l<1)return;const t=THREE.MathUtils.clamp(p.clone().sub(a).dot(ab)/l,0,1),q=a.clone().addScaledVector(ab,t),d=p.distanceTo(q);if(d<=REF_EDGE_PX&&(!bestE||d<bestE.d))bestE={type:'Edge',index:i,point:mesh.vertices[e.a].clone().lerp(mesh.vertices[e.b],t),d};});if(bestE)return bestE;const r=canvas.getBoundingClientRect(),ndc=new THREE.Vector2((event.clientX-r.left)/r.width*2-1,-((event.clientY-r.top)/r.height*2-1)),ray=new THREE.Raycaster();ray.setFromCamera(ndc,camera);let bestF=null;mesh.faces.forEach((f,fi)=>{if(f.some(i=>selectedSet.has(i)))return;const pos=[];for(let i=1;i<f.length-1;i++)for(const vi of[f[0],f[i],f[i+1]]){const v=mesh.vertices[vi];pos.push(v.x,v.y,v.z);}if(!pos.length)return;const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));const mat=new THREE.MeshBasicMaterial({side:THREE.DoubleSide}),obj=new THREE.Mesh(geo,mat),hit=ray.intersectObject(obj,false)[0];geo.dispose();mat.dispose();if(hit&&(!bestF||hit.distance<bestF.distance))bestF={type:'Face',index:fi,point:hit.point.clone(),distance:hit.distance};});return bestF;}
function referenceAlongAxis(g,delta,dir){
  const pixelsPerUnit=g.axes[g.axis]?.length()??0;
  if(pixelsPerUnit<2)return null;
  const selectedSet=new Set(g.indices),candidate=delta.dot(dir);
  let best=null,nearest=12/pixelsPerUnit;
  g.before.vertices.forEach((point,index)=>{
    if(selectedSet.has(index))return;
    const amount=(point.x-g.center.x)*dir.x+(point.y-g.center.y)*dir.y+(point.z-g.center.z)*dir.z;
    const distance=Math.abs(amount-candidate);
    if(distance>nearest||(best&&distance===nearest))return;
    best={type:'Vertex',index,point};
    nearest=distance;
  });
  return best;
}
function objectMoveScene(m,t){
 if(m!=='object'||t!=='move'||!inferenceSnapOn()||!globalThis.__boxlabLocalPivot?.pickMoveGeometry)return null;
 const owner=globalThis.__boxlabObjectHistory,before=owner?.capture?.();
 return before&&owner?.checkpointSnapshot?{owner,before}:null;
}
function objectMoveInference(g,delta){
 if(!inferenceSnapOn()||!g.objectSnapAnchor){clearRefVisual();return {delta,snap:null};}
 // Probe the raw moving source, not the previous snapped position or the
 // offset axis handle. Moving away naturally releases the snap.
 const raw=g.objectSnapAnchor.clone().add(delta),p=screenPoint(raw,g.camera);
 const ref=globalThis.__boxlabLocalPivot?.pickMoveGeometry?.({clientX:p.x,clientY:p.y});
 if(!ref){clearRefVisual();return {delta,snap:null};}
 let snapped=ref.point.clone().sub(g.objectSnapAnchor);
 if(g.axis){const dir=axisVector(g.axis,g);snapped=dir.multiplyScalar(snapped.dot(dir));}
 else if(g.planeConstraint){const normal=g.plane.normal;snapped.addScaledVector(normal,-snapped.dot(normal));}
 showRefVisual(ref,g.objectSnapAnchor.clone().add(snapped),g.camera);
 return {delta:snapped,snap:ref};
}
function applyReferenceInference(g,delta,event){
  if(g.m==='object'&&g.objectSnapAnchor)return objectMoveInference(g,delta);
  const dir=g.axis?axisVector(g.axis,g):delta.clone().normalize();
  if(!inferenceSnapOn()||(!g.axis&&delta.lengthSq()<1e-10)){
    clearRefVisual();
    return{delta,snap:null};
  }
  const ref=referenceUnderPointer(g,event)||(g.axis?referenceAlongAxis(g,delta,dir):null);
  if(!ref){
    clearRefVisual();
    return{delta,snap:null};
  }
  const amount=ref.point.clone().sub(g.center).dot(dir);
  const inferred=g.center.clone().addScaledVector(dir,amount);
  showRefVisual(ref,inferred,g.camera);
  return{delta:dir.multiplyScalar(amount),snap:ref};
}
function applyExactTransform(requestedTool,requestedConstraint,value,spec=null){
  const n=Number(value),s=state(),mesh=s?.mesh,m=mode(),ids=selected(),indices=selectionVertices(mesh,m,ids);
  const t=requestedTool||tool(),axis=['x','y','z'].includes(requestedConstraint)?requestedConstraint:explicitAxis();
  if(!Number.isFinite(n)||!mesh||!indices.length||!['move','scale','rotate'].includes(t)||directFaceToolActive())return false;
  const before=mesh.clone(),localFrame=pivotFrame(),c=localFrame?.center.clone()||center(mesh,indices),g={m,center:c,localFrame,originState:globalThis.__boxlabLocalPivot?.capture?.()};
  const weights=globalThis.__boxlabGizmoFalloff?.weights?.(mesh,indices,t);
  globalThis.__boxlabHistory?.push(before);
  if(t==='move'){
    const d=axis?axisVector(axis,g).multiplyScalar(n):new THREE.Vector3(n,0,0);
    moveTargets(mesh,indices,d,weights);globalThis.__boxlabLocalPivot?.update?.(g,{delta:d});
  }else if(t==='scale'){
    scaleTargets(mesh,indices,g,axis,n,weights);globalThis.__boxlabLocalPivot?.update?.(g,{factor:n,axis});
  }else{
    const av=axis?axisVector(axis,g):spec?.kind==='screen'?s.camera.getWorldDirection(new THREE.Vector3()):axisVector('y',g);
    const angle=THREE.MathUtils.degToRad(n),q=new THREE.Quaternion().setFromAxisAngle(av,angle);
    rotateTargets(mesh,indices,c,av,angle,q,weights);globalThis.__boxlabLocalPivot?.update?.(g,{rotation:q});
  }
  render();
  if(status)status.textContent=`${t[0].toUpperCase()+t.slice(1)} exact • ${axis?axis.toUpperCase():'Free'} • ${n}${t==='rotate'?'°':t==='scale'?'×':''}`;
  if(valueInput)valueInput.value='';
  return true;
}
function applyNumeric(){const n=numeric();if(n===null)return;applyExactTransform(tool(),explicitAxis()||constraint,n);}

axisSnapToggle?.addEventListener('change',()=>{if(status)status.textContent=`Axis Snap ${axisSnapOn()?'ON':'OFF'}${inferenceSnapOn()?' • Inference ON':''}`;});
inferenceSnapToggle?.addEventListener('change',()=>{if(status)status.textContent=`Inference Snap ${inferenceSnapOn()?'ON':'OFF'}`;});
precision.querySelectorAll('[data-constraint]').forEach(b=>b.addEventListener('click',e=>{e.preventDefault();e.stopPropagation();globalThis.__boxlabTotalGizmo?.resetTransient?.({hideFloat:true});constraint=b.dataset.constraint;globalThis.__boxlabTransformArming?.setConstraint?.(constraint);syncPrecision();if(status)status.textContent=`${constraintLabel()} constraint • ${tool()||'no transform'}`;}));
snapButton?.addEventListener('click',e=>{e.preventDefault();e.stopPropagation();angleSnap=!angleSnap;syncPrecision();if(status)status.textContent=`Rotation snap ${angleSnap?'15° ON':'OFF'}`;});
valueInput?.addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();applyNumeric();}else if(e.key==='Escape'){valueInput.value='';valueInput.blur();}});

function focusTransformValue(){
  if(!valueInput)return;
  try{valueInput.focus({preventScroll:true});}catch{valueInput.focus();}
}
valueInput?.addEventListener('pointerdown',event=>{
  event.stopPropagation();
  if(event.pointerType!=='mouse')focusTransformValue();
},{capture:true});
valueInput?.addEventListener('touchstart',event=>{
  event.stopPropagation();
  focusTransformValue();
},{capture:true,passive:true});
valueInput?.addEventListener('click',event=>{event.stopPropagation();focusTransformValue();});


function startGesture(event){
  if(event.target!==canvas||!event.isPrimary||event.pointerType==='touch'||directFaceToolActive()||globalThis.__boxlabSweepPath?.editing||globalThis.__boxlabEdgeExtrude?.isArmed?.()||globalThis.__boxlabSymmetryBisect?.active)return;
  const s=state(),mesh=s?.mesh,camera=s?.camera,m=mode(),ids=selected(),gizmo=activeGizmoSpec();
  if(m==='object'&&!gizmo&&globalThis.__boxlabObjectSelection?.multi)return;
  if(m==='object'&&!gizmo){const hit=globalThis.__boxlabObjectManager?.pickObject?.(event);if(!hit||hit.inactive)return;}
  // Component viewport drags remain owned by main.js. transform-upgrade owns
  // component transforms only when Total Gizmo explicitly launched the gesture.
  if(['vertex','edge','face'].includes(m)&&!gizmo)return;
  const armedTool=gizmo?.tool||tool();
  const directObjectSnap=m==='object'&&!gizmo&&!armedTool&&inferenceSnapOn()&&
    globalThis.__boxlabTotalGizmo?.hubState?.()==='transform'&&globalThis.__boxlabTotalGizmo?.visible?.()&&
    !globalThis.__boxlabLocalPivot?.editing?.()&&!globalThis.__boxlabToolSession?.current?.()&&
    !globalThis.__boxlabViewportPaint?.active&&!globalThis.__boxlabVertexPaint?.active&&!globalThis.__boxlabRetopo?.active;
  const t=armedTool||(directObjectSnap?'move':null);
  if(!mesh||!camera||!['move','scale','rotate'].includes(t))return;
  if(m==='object'&&directObjectSnap){const o=globalThis.__boxlabObjectManager?.activeObject?.();if(!o||o.kind==='reference'||o.locked&&!o.vertexPaint)return;}
  const indices=selectionVertices(mesh,m,ids);
  if(!indices.length)return;
  const gizmoConstraint=gizmo?.constraint||null;
  const axis=['x','y','z'].includes(gizmoConstraint)?gizmoConstraint:explicitAxis();
  const hitIndex=gizmo?(ids[0]??0):(t==='rotate'?ids[0]??0:hitSelectedIndex(event,m,ids));
  if(!gizmo&&t!=='rotate'&&m!=='object'&&!Number.isInteger(hitIndex))return;
  const localFrame=gizmo?pivotFrame():null,c=localFrame?.center.clone()||center(mesh,indices),normal=new THREE.Vector3();
  camera.getWorldDirection(normal).normalize();
  const objectAnchor=m==='object'&&t==='move'&&inferenceSnapOn()?globalThis.__boxlabLocalPivot?.pickMoveGeometry?.(event,{source:true})?.point:null;
  const plane=new THREE.Plane().setFromNormalAndCoplanarPoint(normal,objectAnchor||c),start=planePoint(event,plane,camera);
  if(!start)return;
  const cs=screenPoint(c,camera);
  gesture={
    id:event.pointerId,mesh,camera,m,ids,indices,hitIndex,t,
    center:c,centerScreen:cs,start,startX:event.clientX,startY:event.clientY,
    startVector:new THREE.Vector2(event.clientX,event.clientY).sub(cs),
    localFrame,originState:globalThis.__boxlabLocalPivot?.capture?.(),plane,axes:screenAxes(c,camera,localFrame),axis,
    auto:gizmoConstraint==='auto'||(!gizmo&&constraint==='auto'),
    gizmoOwned:!!gizmo,
    screenRotate:t==='rotate'&&gizmo?.kind==='screen',
    gizmoConstraint:gizmoConstraint||null,
    original:new Map(indices.map(i=>[i,mesh.vertices[i].clone()])),
    before:mesh.clone(),changed:false,snap:null,
    objectSnapAnchor:m==='object'&&t==='move'?(objectAnchor||c.clone()):null,objectSnapScene:objectMoveScene(m,t)
  };
  event.preventDefault();
  event.stopImmediatePropagation();
  canvas.setPointerCapture?.(event.pointerId);
}
function beginGizmoGesture(spec,event){
  gestureDebug('OWNER REQUEST',{mode:mode(),tool:spec?.tool||'none',constraint:spec?.constraint||'none',pid:event?.pointerId});
  // A semantic handle press may be touch/Pencil/mouse. Canvas touch drags still
  // use the separate navigation gate in startGesture; never replay components.
  if(!spec||!event||directFaceToolActive()||globalThis.__boxlabSweepPath?.editing||globalThis.__boxlabEdgeExtrude?.isArmed?.()||globalThis.__boxlabSymmetryBisect?.active){gestureDebug('OWNER REJECT EARLY');return false;}
  const s=state(),mesh=s?.mesh,camera=s?.camera,m=mode(),ids=selected();
  if(!['object','vertex','edge','face'].includes(m)||!mesh||!camera||multiObjectTransformActive()){gestureDebug('OWNER REJECT STATE',{mode:m,multi:multiObjectTransformActive()});return false;}
  const t=spec.tool,axis=['x','y','z'].includes(spec.constraint)?spec.constraint:null;
  if(!['move','scale','rotate'].includes(t)){return false;}
  const indices=selectionVertices(mesh,m,ids);
  if(!indices.length){gestureDebug('OWNER REJECT EMPTY',{mode:m});return false;}
  const localFrame=pivotFrame(),c=localFrame?.center.clone()||center(mesh,indices),planeConstraint=['xy','xz','yz'].includes(spec.constraint)?spec.constraint:null;
  let plane;
  if(planeConstraint){
    const normal=axisVector(planeConstraint==='xy'?'z':planeConstraint==='xz'?'y':'x',{localFrame});
    plane=new THREE.Plane().setFromNormalAndCoplanarPoint(normal,c);
  }else{
    const normal=new THREE.Vector3();
    camera.getWorldDirection(normal).normalize();
    plane=new THREE.Plane().setFromNormalAndCoplanarPoint(normal,c);
  }
  const start=planePoint(event,plane,camera);
  if(!start){return false;}
  const slide=t==='move'&&spec.kind==='free'&&spec.constraint==='free'?
    globalThis.__boxlabRetopoSurfaceMove?.begin?.(mesh,indices,camera,canvas.getBoundingClientRect()):null;
  if(slide?.reason)return false;
  const cs=screenPoint(c,camera),weights=slide?null:globalThis.__boxlabGizmoFalloff?.weights?.(mesh,indices,t);
  globalThis.__boxlabGizmoFalloff?.close?.();
  gesture={
    id:event.pointerId,mesh,camera,m,ids,indices,hitIndex:ids[0]??0,t,
    center:c,centerScreen:cs,start,startX:event.clientX,startY:event.clientY,
    startVector:new THREE.Vector2(event.clientX,event.clientY).sub(cs),
    localFrame,originState:globalThis.__boxlabLocalPivot?.capture?.(),plane,axes:screenAxes(c,camera,localFrame),axis,planeConstraint,
    auto:spec.constraint==='auto',
    gizmoOwned:true,
    screenRotate:t==='rotate'&&spec.kind==='screen',
    gizmoConstraint:spec.constraint||'free',
    weights,slide,history:globalThis.__boxlabHistory,
    original:new Map((weights?[...weights.keys()]:indices).map(i=>[i,mesh.vertices[i].clone()])),
    before:mesh.clone(),changed:false,snap:null,
    objectSnapAnchor:m==='object'&&t==='move'?c.clone():null,objectSnapScene:objectMoveScene(m,t)
  };
  if(status)status.textContent=`Component Gizmo • ${t[0].toUpperCase()+t.slice(1)} • ${axis?axis.toUpperCase():spec.constraint==='free'?'Free':spec.constraint}`;
  gestureDebug('OWNER BEGIN',{mode:m,tool:t,constraint:spec.constraint,pid:event.pointerId});
  return true;
}
document.addEventListener('pointerdown',startGesture,true);

document.addEventListener('pointermove',event=>{const g=gesture;if(!g||g.id!==event.pointerId)return;event.preventDefault();event.stopImmediatePropagation();const dx=event.clientX-g.startX,dy=event.clientY-g.startY,d=new THREE.Vector2(dx,dy);if((g.weights||g.slide)&&(state()?.mesh!==g.mesh||g.history!==globalThis.__boxlabHistory||g.slide&&!g.slide.valid())){
  finish({type:'pointercancel',pointerId:g.id,preventDefault(){},stopImmediatePropagation(){}});return;
}
if(g.slide){
  if(!g.changed&&d.length()<DRAG_THRESHOLD)return;
  const positions=g.slide.proposal(dx,dy);
  if(!positions){if(status)status.textContent='Follow Reference · edge, fold or invalid landing';return;}
  for(const [i,p] of positions)g.mesh.vertices[i].copy(p);
  g.changed=[...g.original].some(([i,v])=>!g.mesh.vertices[i].equals(v));
  render();if(status)status.textContent='Move · Following Reference';
  return;
}
if(!g.changed&&d.length()<DRAG_THRESHOLD)return;if(!g.changed){g.changed=true;if(!g.weights&&!g.objectSnapScene)globalThis.__boxlabHistory?.push(g.before);if(!g.screenRotate&&(g.auto||(!g.gizmoOwned&&axisSnapOn())))g.axis=chooseAxis(d,g.axes);}restore(g);if(g.t==='move'){let delta;if(g.axis)delta=axisVector(g.axis,g).multiplyScalar(axisAmount(g,d));else{const now=planePoint(event,g.plane,g.camera);if(!now)return;delta=now.sub(g.start);}const gridAmount=g.axis&&g.gizmoOwned&&['x','y','z'].includes(g.gizmoConstraint)
  ?globalThis.__boxlabProjectGrid?.snapAmount?.(axisAmount(g,d)):null;
const gridSnapped=Number.isFinite(gridAmount);
const inferred=gridSnapped?{delta:axisVector(g.axis,g).multiplyScalar(gridAmount),snap:null}:applyReferenceInference(g,delta,event);
if(gridSnapped)clearRefVisual();delta=inferred.delta;g.snap=inferred.snap;moveTargets(g.mesh,g.indices,delta,g.weights);globalThis.__boxlabLocalPivot?.update?.(g,{delta});g.moveStatus=`Move • ${g.axis?g.axis.toUpperCase():g.planeConstraint?g.planeConstraint.toUpperCase():g.auto||axisSnapOn()?'Auto':'Free'}${gridSnapped?' • Grid increment':g.snap?` • Reference ${g.snap.name?g.snap.name+' ':''}${g.snap.type}`:''}`;if(status)status.textContent=g.moveStatus;}else if(g.t==='scale'){
  clearRefVisual();
  let gestureAmount;
  if(g.gizmoOwned&&g.axis){
    const rail=g.axes[g.axis];
    const unit=rail?.lengthSq()>=4?rail.clone().normalize():new THREE.Vector2(1,0);
    gestureAmount=d.dot(unit);
  }else{
    gestureAmount=g.gizmoOwned?new THREE.Vector2(event.clientX,event.clientY).sub(g.centerScreen).length()-g.startVector.length():dx-dy;
  }
  let factor=THREE.MathUtils.clamp(Math.exp(gestureAmount*(g.gizmoOwned&&g.axis?0.012:0.006)),.05,20);
  const detent=g.gizmoOwned?softScaleDetent(factor):{value:factor,snapped:false};
  factor=detent.value;
  scaleTargets(g.mesh,g.indices,g,g.axis,factor,g.weights);globalThis.__boxlabLocalPivot?.update?.(g,{factor,axis:g.axis});
  if(status)status.textContent=`Scale • ${g.axis?g.axis.toUpperCase():g.auto?'Auto → Uniform':'Uniform'} • ${factor.toFixed(2)}×${detent.snapped?' • detent':''}`;
}else{clearRefVisual();const cv=new THREE.Vector2(event.clientX,event.clientY).sub(g.centerScreen);let angle;if(g.startVector.length()>18&&cv.length()>18){const a=g.startVector.clone().normalize(),b=cv.clone().normalize();angle=Math.atan2(a.x*b.y-a.y*b.x,THREE.MathUtils.clamp(a.dot(b),-1,1));}else angle=dx*.012;if(g.gizmoOwned&&g.axis&&axisVector(g.axis,g).dot(g.camera.getWorldDirection(new THREE.Vector3()))<0)angle=-angle;const giz=activeGizmoSpec();let deg=THREE.MathUtils.radToDeg(angle),detent={value:deg,snapped:false};if(giz?.tool==='rotate'){detent=softAngleDetent(deg);deg=detent.value;angle=THREE.MathUtils.degToRad(deg);}else if(angleSnap){deg=Math.round(deg/15)*15;angle=THREE.MathUtils.degToRad(deg);}const av=g.axis?axisVector(g.axis,g):(()=>{const a=new THREE.Vector3();g.camera.getWorldDirection(a);return a.normalize();})(),q=new THREE.Quaternion().setFromAxisAngle(av,angle);rotateTargets(g.mesh,g.indices,g.center,av,angle,q,g.weights);globalThis.__boxlabLocalPivot?.update?.(g,{rotation:q});if(status)status.textContent=`Rotate • ${g.axis?g.axis.toUpperCase():g.auto?'Auto → View':'View'} • ${deg.toFixed(1)}°${detent.snapped?' • detent':''}`;}render();if(g.m==='object'&&g.t==='move'&&inferenceSnapOn()&&g.moveStatus&&status)status.textContent=g.moveStatus;},true);
function finish(event){const g=gesture;if(!g||g.id!==event.pointerId)return;event.preventDefault();event.stopImmediatePropagation();clearRefVisual();
if((g.weights||g.slide)&&(state()?.mesh!==g.mesh||g.history!==globalThis.__boxlabHistory||g.slide&&!g.slide.valid()))event={...event,type:'pointercancel'};
// The drag owner distinguishes a relaxed tap from a zero-result drag.
const tappedAxis=g.gizmoOwned&&!g.slide&&!g.changed&&event.type==='pointerup'&&event.isPrimary!==false&&
  ['x','y','z'].includes(g.gizmoConstraint)&&Math.hypot(event.clientX-g.startX,event.clientY-g.startY)<DRAG_THRESHOLD&&
  state()?.mesh===g.mesh&&mode()===g.m&&!multiObjectTransformActive()&&selected().join(',')===g.ids.join(',');
if(g.objectSnapScene&&event.type==='pointerup'&&g.changed){
  if(![...g.original].some(([i,v])=>!g.mesh.vertices[i].equals(v))){g.changed=false;globalThis.__boxlabLocalPivot?.restore?.(g);}
  else if(!g.objectSnapScene.owner.checkpointSnapshot(g.objectSnapScene.before,g.before))event={...event,type:'pointercancel'};
}
if((g.weights||g.slide)&&event.type==='pointerup'&&g.changed){
  if([...g.original].some(([i,v])=>!g.mesh.vertices[i].equals(v)))g.history?.push(g.before);
  else {g.changed=false;globalThis.__boxlabLocalPivot?.restore?.(g);}
}
if(event.type==='pointercancel'&&g.changed){restore(g);globalThis.__boxlabLocalPivot?.restore?.(g);render();}else if(event.type==='pointerup'&&!g.changed&&!g.gizmoOwned&&g.m!=='object'&&Number.isInteger(g.hitIndex)){const current=selected();bridge()?.set?.(g.m,current.filter(i=>i!==g.hitIndex));if(status)status.textContent=`${g.m[0].toUpperCase()+g.m.slice(1)} selection toggled • ${g.t[0].toUpperCase()+g.t.slice(1)} still armed`;}g.slide?.dispose();if(g.gizmoOwned&&(g.slide||event.type==='pointercancel'||!g.changed))globalThis.__boxlabTotalGizmo?.resetTransient?.({hideFloat:true});gesture=null;
if(tappedAxis){
  globalThis.__boxlabTotalGizmo?.completeExactEntry?.({tool:g.t,constraint:g.gizmoConstraint,owner:'transform-upgrade',tap:true});
  return;
}
if(g.changed&&status&&(!g.slide||event.type==='pointerup'))status.textContent=g.slide?'Move · Follow Reference committed':`${g.t[0].toUpperCase()+g.t.slice(1)} committed${g.snap?` • reference ${g.snap.type}`:''} • ${g.axis?g.axis.toUpperCase():g.auto||axisSnapOn()?'auto':'free'} • selection preserved`;if(g.changed&&!g.slide&&event.type==='pointerup'){
  if(g.t==='rotate'&&g.m==='object'){
    globalThis.__boxlabTotalGizmo?.completeExactEntry?.({
      tool:'rotate',
      constraint:g.axis||g.constraint||'free',
      pointerId:event.pointerId,
      owner:'transform-upgrade'
    });
  }else{
    window.dispatchEvent(new CustomEvent('boxlab-transform-end',{detail:{tool:g.t,constraint:g.axis||g.constraint||'free',pointerId:event.pointerId,owner:'transform-upgrade'}}));
  }
}}
window.addEventListener('pointerup',finish,true);window.addEventListener('pointercancel',finish,true);
// Mode changes commit the current preview and close its gesture before the
// scene manager saves placement; reused Pencil IDs must not revive old drags.
window.addEventListener('click',event=>{
  const next=event.target?.closest?.('#selectionModes button')?.dataset?.mode;
  if(gesture&&next&&next!==gesture.m)finish({type:'pointerup',pointerId:gesture.id,preventDefault(){},stopImmediatePropagation(){}});
},true);
toolButtons.forEach(b=>b.addEventListener('click',()=>{globalThis.__boxlabTotalGizmo?.resetTransient?.({hideFloat:true});queueMicrotask(()=>{constraint=globalThis.__boxlabTransformArming?.constraint?.()||'free';render();syncPrecision();});},true));syncPrecision();


function setTransformContext(toolName,constraintName='free'){
  if(['move','scale','rotate'].includes(toolName)){
    globalThis.__boxlabTransformArming?.setTool?.(toolName);
  }
  if(['free','x','y','z','auto'].includes(constraintName)){
    constraint=constraintName;
    globalThis.__boxlabTransformArming?.setConstraint?.(constraintName);
  }
  syncPrecision();
  toolButtons.forEach(button=>button.classList.toggle('active',button.dataset.tool===toolName));
  if(valueInput){
    valueInput.disabled=false;
    valueInput.placeholder=toolName==='move'?'Distance':toolName==='scale'?'Scale factor':toolName==='rotate'?'Degrees':'Transform';
  }
  window.dispatchEvent(new CustomEvent('boxlab-transform-context',{detail:{tool:toolName,constraint:constraintName}}));
  return true;
}

globalThis.__boxlabTransformUpgrade={
  ...(globalThis.__boxlabTransformUpgrade||{}),
  selectionVertices,
  ownsObjectGeometrySnap:()=>!!globalThis.__boxlabLocalPivot?.pickMoveGeometry,
  surfaceMoveActive:()=>!!gesture?.slide,
  applyExact:(toolName,constraintName,value,spec)=>applyExactTransform(toolName,constraintName,value,spec),
  setContext:(toolName,constraintName)=>setTransformContext(toolName,constraintName),
  beginGizmoGesture:(spec,event)=>beginGizmoGesture(spec,event),
  cancelGizmoGesture:pointerId=>{
    if(!Number.isInteger(pointerId)||gesture?.id!==pointerId||!gesture.gizmoOwned)return false;
    finish({type:'pointercancel',pointerId,preventDefault(){},stopImmediatePropagation(){}});
    return true;
  },
  focusValue:()=>{
    if(!valueInput)return false;
    try{valueInput.focus({preventScroll:true});}catch{valueInput.focus();}
    return true;
  }
};
