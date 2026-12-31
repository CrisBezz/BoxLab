import * as THREE from 'three';
import {pickScreenEdges} from './edge-screen-picking.js?v=0.36.18.1144';
import {createFacegroupBoundaryPreview} from './facegroup-boundary-preview.js?v=0.36.18.1191';
import {AUTO_UV_LIMITS,autoUVFingerprint,autoUnwrapSeams} from './auto-unwrap-core.js?v=0.36.18.1200';

// A stroke is a private set of shared edge IDs. The existing marked seam
// store remains authoritative, and existing Seam Unwrap owns UV creation.
export const surfaceSeamKey=([a,b])=>a<b?`${a}:${b}`:`${b}:${a}`;
export function updateSurfaceSeams(mesh,original,picked,mark){
 const shared=new Set(mesh.edges().filter(e=>e.faces.length===2).map(e=>surfaceSeamKey([e.a,e.b])));
 const result=new Map(original.filter(p=>shared.has(surfaceSeamKey(p))).map(p=>[surfaceSeamKey(p),p]));
 for(const p of picked){const k=surfaceSeamKey(p);if(!shared.has(k))continue;if(mark)result.set(k,p);else result.delete(k);}
 return [...result.values()];
}
export function seamSurfaceTargetError(object,mesh){
 if(!object||!mesh?.faces?.length||!mesh?.vertices?.length)return 'Choose a Base mesh';
 if(object.locked||object.kind==='reference'||object.visible===false||object.sourceId||object.booleanRecipe||object.arrayRecipe||object.curveProfile)return 'Choose one visible independent editable Base mesh';
 const s=object.settings||{};
 if(s.meshRelax>0||s.meshSmooth>0||s.subd||Object.values(s.mirror||{}).some(Boolean))return 'Bake or turn off live modifiers before drawing seams';
 if(mesh.faces.length>AUTO_UV_LIMITS.faces||mesh.vertices.length>AUTO_UV_LIMITS.vertices||mesh.faces.reduce((n,f)=>n+f.length,0)>AUTO_UV_LIMITS.corners)return 'Seam drawing supports up to 4096 faces and 20,000 corners/vertices';
 if(!mesh.edges().some(e=>e.faces.length===2))return 'No shared edges to mark';
 return null;
}

// Get the visible surface's actual polygon, then use the production Edge
// proximity owner on that polygon's real edges. This avoids scanning a dense
// mesh on every Pencil sample, and never picks triangulation diagonals.
export function createSurfaceSeamPicker(mesh,canvas){
 const edges=mesh.edges(),faceEdges=mesh.faces.map(()=>[]),triangleFaces=[];
 edges.forEach((edge,index)=>edge.faces.forEach(fi=>faceEdges[fi]?.push(index)));
 mesh.faces.forEach((face,fi)=>{for(let i=2;i<face.length;i++)triangleFaces.push(fi);});
 const ray=new THREE.Raycaster(),pointer=new THREE.Vector2(),proxies=[],material=new THREE.LineBasicMaterial();
 function proxy(i){if(!proxies[i]){const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(new Float32Array(6),3));const l=new THREE.Line(g,material);l.userData.kind='edge';l.matrixAutoUpdate=false;proxies[i]=l;}return proxies[i];}
 return {pick(event,camera,body){
  const r=canvas.getBoundingClientRect();
  if(!camera||!body?.isMesh||body.visible===false||!r.width||!r.height)return null;
  pointer.set((event.clientX-r.left)/r.width*2-1,1-(event.clientY-r.top)/r.height*2);
  if(Math.abs(pointer.x)>1||Math.abs(pointer.y)>1)return null;
  camera.updateWorldMatrix(true,false);body.updateWorldMatrix(true,false);ray.setFromCamera(pointer,camera);
  const hit=ray.intersectObject(body,false)[0],indices=faceEdges[triangleFaces[hit?.faceIndex]];
  if(!indices)return null;
  const candidates=indices.map((index,i)=>{const e=edges[index],l=proxy(i),p=l.geometry.getAttribute('position');
   p.setXYZ(0,...mesh.vertices[e.a].toArray());p.setXYZ(1,...mesh.vertices[e.b].toArray());l.userData.index=index;l.matrixWorld.copy(body.matrixWorld);return l;});
  const nearest=pickScreenEdges(event,camera,canvas,[...candidates,body],{through:false,firstOnly:true})[0];
  const edge=nearest&&edges[nearest.index];
  return edge?.faces.length===2?[edge.a,edge.b]:null;
 },dispose(){for(const p of proxies)p.geometry.dispose();material.dispose();}};
}

export function installSurfaceSeamWorkflow({document,host,getContext,getMarks,setMarks,beforeStart=()=>{},preview=()=>{},livePreview=()=>{},cancelPreview=()=>{},say=()=>{}}){
 const row=document.createElement('section');row.className='uv-menu-group';row.setAttribute('aria-label','Draw UV seams on model');
 row.innerHTML='<strong>3 · Refine seams on model</strong><button type="button" data-surface-seams="start">Draw UV seams</button><div data-surface-seams="tools" hidden><div class="outliner-actions" style="grid-template-columns:1fr 1fr"><button type="button" data-surface-seams="mark" aria-pressed="true">Mark</button><button type="button" data-surface-seams="erase" aria-pressed="false">Erase</button><button type="button" data-surface-seams="undo" disabled>Undo stroke</button><button type="button" data-surface-seams="done">Done</button></div><button type="button" data-surface-seams="clear">Clear all guides</button><label><input type="checkbox" data-surface-seams="live" checked> Live unwrap preview</label><button type="button" data-surface-seams="preview">Review updated unwrap</button><div class="boxlab-tool-session-subtitle">Pencil draws seams; fingers orbit and zoom. Cyan = stroke, magenta = guides, orange = UV borders. Live preview calculates after each stroke; Apply commits.</div><output data-surface-seams="status" role="status" aria-live="polite"></output></div>';
 host.prepend(row);
 const control=n=>row.querySelector(`[data-surface-seams="${n}"]`),start=control('start'),tools=control('tools'),mark=control('mark'),erase=control('erase'),undo=control('undo'),done=control('done'),clear=control('clear'),review=control('preview'),live=control('live'),status=control('status');
 const canvas=document.querySelector('#viewport');
 let session=null,stroke=null,drawMark=true,overlay=null,draftOverlay=null,existingOverlay=null,raf=null,lastCheck=0,previewTimer=null;
 const cancelScheduled=()=>{if(previewTimer!==null)clearTimeout(previewTimer);previewTimer=null;};
 const changed=()=>{cancelScheduled();cancelPreview();if(live.checked)previewTimer=setTimeout(()=>{previewTimer=null;if(session&&!stroke&&contextCurrent(true))livePreview();},220);};
 const message=t=>{status.textContent=t;say(t);};
 const same=(a,b)=>a.length===b.length&&a.every((p,i)=>surfaceSeamKey(p)===surfaceSeamKey(b[i]));
 const contextCurrent=(deep=false)=>{const c=getContext();return !!session&&!!c&&c.object===session.object&&c.mesh===session.mesh&&c.scene===session.scene&&c.body&&JSON.stringify(c.object.settings||{})===session.settings&&(!deep||autoUVFingerprint(c.mesh)===session.fingerprint)&&c.object.glbPassthrough===session.payload;};
 const sync=()=>{host.classList?.toggle('uv-drawing-seams',!!session);start.hidden=!!session;tools.hidden=!session;mark.setAttribute('aria-pressed',String(drawMark));erase.setAttribute('aria-pressed',String(!drawMark));undo.disabled=!session?.history.length||!!stroke;review.disabled=!!stroke;clear.disabled=!!stroke||!session?.marks.length;};
 const dispose=()=>{overlay?.dispose();draftOverlay?.dispose();existingOverlay?.dispose();overlay=draftOverlay=existingOverlay=null;};
 const refresh=()=>{
  if(!session)return;const c=getContext();if(!c?.body)return;
  dispose();const p={mesh:session.mesh,body:c.body,scene:session.scene};
  if(session.existing.length)existingOverlay=createFacegroupBoundaryPreview({...p,edges:session.existing,color:0xffb23e});
  if(session.marks.length)overlay=createFacegroupBoundaryPreview({...p,edges:session.marks,color:0xe879fa});
  if(stroke?.picked.size)draftOverlay=createFacegroupBoundaryPreview({...p,edges:[...stroke.picked.values()],color:stroke.mark?0x47d8ff:0xff663e});
  session.body=c.body;
 };
 function finish(cancel=false){
  if(!stroke)return;const d=stroke;stroke=null;
  if(d.controls)d.controls.enabled=d.enabled;
  try{canvas.releasePointerCapture(d.id);}catch{}
  if(!cancel&&contextCurrent(true)){
   const result=updateSurfaceSeams(session.mesh,session.marks,[...d.picked.values()],d.mark);
   if(!same(session.marks,result)){session.history.push(session.marks);if(session.history.length>24)session.history.shift();setMarks(session.object,session.mesh,result);session.marks=result;changed();}
   message(`${session.marks.length} marked shared edges · preview when ready`);
  }else if(session)message('Stroke cancelled · marks unchanged');
  refresh();sync();
 }
 function close(){
  cancelScheduled();finish(true);if(!session)return;
  session.picker.dispose();session=null;dispose();
  if(raf!==null)cancelAnimationFrame(raf);raf=null;sync();
 }
 function frame(){raf=null;if(!session)return;
  const now=performance.now(),deep=now-lastCheck>200;if(deep)lastCheck=now;
  if(!contextCurrent(deep)){close();say('UV seam target changed · open Draw UV seams again');return;}
  const c=getContext();if(c.body!==session.body)refresh();
  overlay?.update();draftOverlay?.update();existingOverlay?.update();
  raf=requestAnimationFrame(frame);
 }
 function open(){
  close();beforeStart();const c=getContext(),error=seamSurfaceTargetError(c?.object,c?.mesh);
  if((globalThis.__boxlabObjectSelection?.ids?.size??0)>1){say('Select one editable Base mesh before drawing seams');return false;}
  if(error||!c?.body||!c?.scene){say(error||'UV surface not ready');return false;}
  const p=c.object.glbPassthrough,uv=p?.uvCorners;
  let existing=[];
  if(p?.uvTopologySignature&&p.uvTopologySignature===c.owner?.topologySignature?.(c.mesh)&&Array.isArray(uv)&&uv.length===c.mesh.faces.length&&uv.every((f,i)=>f?.length===c.mesh.faces[i].length&&f.every(v=>v?.length===2&&v.every(Number.isFinite))))existing=autoUnwrapSeams(c.mesh,uv);
  session={...c,settings:JSON.stringify(c.object.settings||{}),fingerprint:autoUVFingerprint(c.mesh),payload:p,marks:updateSurfaceSeams(c.mesh,getMarks(c.object,c.mesh),[],true),existing,history:[],picker:createSurfaceSeamPicker(c.mesh,canvas)};
  lastCheck=0;drawMark=true;sync();refresh();message(`${session.marks.length} marked shared edges · draw along the model`);raf=requestAnimationFrame(frame);return true;
 }
 function refreshDraft(){
  draftOverlay?.dispose();draftOverlay=null;
  const c=getContext();if(stroke?.picked.size&&c?.body)draftOverlay=createFacegroupBoundaryPreview({mesh:session.mesh,body:c.body,scene:session.scene,edges:[...stroke.picked.values()],color:stroke.mark?0x47d8ff:0xff663e});
 }
 function sample(x,y){
  if(!stroke||!session)return;
  const c=getContext(),pair=session.picker.pick({clientX:x,clientY:y},globalThis.__boxlabBridgeState?.camera,c?.body);
  if(!pair)return;
  const k=surfaceSeamKey(pair);
  if(!stroke.picked.has(k)){stroke.picked.set(k,pair);stroke.changed=true;}
 }
 const consume=e=>{e.preventDefault();e.stopImmediatePropagation();};
 window.addEventListener('pointerdown',e=>{
  if(!session||e.target!==canvas||!contextCurrent())return;
  // A second finger/pen cancels the private stroke before navigation.
  if(stroke&&e.pointerId!==stroke.id){finish(true);return;}
  if(stroke||!e.isPrimary||!['pen','mouse'].includes(e.pointerType)||e.button!==0||e.pointerType==='pen'&&!(e.pressure>0||e.buttons&1))return;
  const controls=globalThis.__boxlabBridgeState?.controls;
  if(!controls||controls.enabled===false)return;
  cancelScheduled();cancelPreview();consume(e);stroke={id:e.pointerId,controls,enabled:controls.enabled,mark:drawMark,picked:new Map(),x:e.clientX,y:e.clientY,changed:false};controls.enabled=false;
  try{canvas.setPointerCapture(e.pointerId);}catch{}
  sample(e.clientX,e.clientY);refresh();sync();
 },true);
 window.addEventListener('pointermove',e=>{
  if(!stroke||stroke.id!==e.pointerId)return;consume(e);
  if(!contextCurrent()){close();return;}
  const d=stroke,dx=e.clientX-d.x,dy=e.clientY-d.y;
  // Bound catch-up work on extremely sparse/coalesced pointer events.
  const count=Math.min(64,Math.max(1,Math.ceil(Math.hypot(dx,dy)/6)));
  for(let i=1;i<=count;i++)sample(d.x+dx*i/count,d.y+dy*i/count);
  d.x=e.clientX;d.y=e.clientY;if(d.changed){d.changed=false;refreshDraft();}
 },true);
 for(const type of ['pointerup','pointercancel'])window.addEventListener(type,e=>{
  if(stroke?.id!==e.pointerId)return;consume(e);if(type==='pointerup')sample(e.clientX,e.clientY);finish(type!=='pointerup');
 },true);
 canvas.addEventListener('lostpointercapture',e=>{if(stroke?.id===e.pointerId)finish(true);});
 window.addEventListener('blur',()=>finish(true));
 window.addEventListener('pagehide',close);
 document.addEventListener('visibilitychange',()=>{if(document.hidden)finish(true);});
 window.addEventListener('keydown',e=>{if(session&&e.key==='Escape'){consume(e);close();}});
 function undoStroke(){if(!session?.history.length||stroke||!contextCurrent(true))return;session.marks=session.history.pop();setMarks(session.object,session.mesh,session.marks);changed();refresh();sync();message(`${session.marks.length} marked shared edges · stroke undone`);}
 start.addEventListener('click',open);done.addEventListener('click',()=>{close();say('Seam guides retained · review preview or Auto Unwrap');});
 mark.addEventListener('click',()=>{finish(true);drawMark=true;sync();});erase.addEventListener('click',()=>{finish(true);drawMark=false;sync();});undo.addEventListener('click',undoStroke);
 clear.addEventListener('click',()=>{
  if(stroke||!session?.marks.length||!contextCurrent(true))return;
  session.history.push(session.marks);if(session.history.length>24)session.history.shift();
  setMarks(session.object,session.mesh,[]);session.marks=[];changed();refresh();sync();message('Guides cleared · Undo stroke restores them');
 });
 live.addEventListener('change',()=>{if(live.checked)changed();else{cancelScheduled();cancelPreview();}});
 review.addEventListener('click',()=>{if(!session)return;close();preview();});
 // Any other UV command must dispose the drawing tool first.
 host.addEventListener('click',e=>{if(session&&!row.contains(e.target)&&e.target.closest?.('button,input,select')&&!e.target.closest?.('[data-uv-review]'))close();},true);
 return {open,close,get active(){return !!session;},get dragging(){return !!stroke;}};
}
