import {applyVertexPaintMaterial} from './vertex-paint-material.js?v=0.36.18.1501';
import * as THREE from 'three';
import {startAutoUnwrapJob} from './auto-unwrap-job.js?v=0.36.18.1491';
import {vertexUVBakeStage,vertexUVBakeCurrent,buildVertexUVMaterial,commitVertexUVMaterial} from './vertex-uv-bake.js?v=0.36.18.1508';
import {vertexPaintDraft,vertexPaintBlock,validateVertexPaint,vertexPaintFan,vertexPaintGraph,brushVertices,brushVertexChannel} from './vertex-paint-core.js?v=0.36.18.1501';
export function installVertexPaint(){
 const canvas=document.querySelector('#viewport'),bar=document.querySelector('#selectionModes');if(!canvas||!bar)return;
 const manager=()=>globalThis.__boxlabObjectManager,bridge=()=>globalThis.__boxlabBridgeState,tools=()=>globalThis.__boxlabToolSession,target=()=>manager()?.activeObject?.();
 const body=()=>bridge()?.root?.children.find(x=>x.userData?.kind==='body');
 const status=document.querySelector('#selectionStatus'),say=t=>{if(status)status.textContent=t;hint.textContent=t;};
 const panel=document.createElement('section');panel.id='boxlabVertexPaint';panel.hidden=true;panel.style.cssText='display:none;flex-direction:column;gap:8px;padding:8px;color:#eef1f7';
 panel.innerHTML='<strong>Vertex Paint · Material</strong><small id="vertexPaintHint">Paint the surface without UV textures. Resolution follows vertex density.</small><label>Channel <select id="vertexPaintChannel"><option value="rgb">Colour</option><option value="roughness">Roughness</option><option value="metalness">Metalness</option></select></label><label id="vertexPaintColourRow">Colour <input id="vertexPaintColour" type="color" value="#ef643f"></label><label id="vertexPaintScalarRow" hidden>Value <input id="vertexPaintScalar" type="range" min="0" max="100" value="65"><output id="vertexPaintScalarOut">65%</output></label><label>Brush radius <input id="vertexPaintRadius" type="range" min="16" max="180" value="75"></label><label>Strength <input id="vertexPaintStrength" type="range" min="5" max="100" value="100"></label><label><input id="vertexPaintPressure" type="checkbox" checked> Pencil pressure</label><div style="display:flex;gap:6px;flex-wrap:wrap"><button id="vertexPaintFill" type="button">Fill</button><button id="vertexPaintClear" type="button">Clear paint</button><button id="vertexPaintDone" type="button">Done</button></div><small>Move, Scale and Rotate remain available after Done. Clear paint before adding or removing vertices/faces. Base NOM preserves all channels. Direct GLB is colour-only; bake UV material to transfer all channels.</small><div style="display:flex;gap:6px;flex-wrap:wrap"><label>UV bake <select id="vertexBakeSize"><option value="512">512 px</option><option value="1024">1024 px</option></select></label><button type="button" id="vertexBakePrepare" disabled>Bake UV material</button></div><div id="vertexBakeReview" hidden><small id="vertexBakeStatus" role="status"></small><div id="vertexBakeMaps" style="display:flex;gap:6px;flex-wrap:wrap"></div><div style="display:flex;gap:6px"><button type="button" id="vertexBakeApply" disabled>Apply bake</button><button type="button" id="vertexBakeCancel">Cancel bake</button></div></div>';
 document.querySelector('#viewportWrap').append(panel);
 const q=id=>panel.querySelector('#'+id),hint=q('vertexPaintHint'),button=document.createElement('button');button.type='button';button.id='vertexPaintBtn';button.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 4h16v16H4zM4 4l16 16M4 20L20 4"/><circle cx="12" cy="12" r="2" fill="currentColor"/></svg><span class="mode-label">V Paint</span>';button.setAttribute('aria-label','Vertex Paint');button.title='Paint native vertex colour without UV textures';button.setAttribute('aria-pressed','false');bar.append(button);
 let session=null,stroke=null,contact=null,raf=0,bake=null;
 const touches=new Set(),palms=new Set(),cancelled=new Set(),ray=new THREE.Raycaster(),v2=new THREE.Vector2();
 function refresh(){const b=body();if(b)globalThis.__boxlabRenderModes?.apply?.(b);}
 function live(){return session&&target()===session.object&&bridge()?.mesh===session.mesh&&tools()?.isActive?.('vertex-paint');}
 function release(){const id=contact;contact=null;if(stroke&&bridge()?.controls)bridge().controls.enabled=stroke.enabled;stroke=null;if(id!==null)try{canvas.releasePointerCapture(id);}catch{}}
 function cancel(){if(!stroke)return;cancelled.add(contact);release();refresh();say('Vertex paint stroke cancelled.');}
 function close(){cancelAnimationFrame(raf);cancel();cancelBake();session=null;panel.hidden=true;panel.style.display='none';button.setAttribute('aria-pressed','false');tools()?.end('vertex-paint');}
 function tick(){if(!session)return;if(!live()||globalThis.__boxlabRenderModes?.paintVisible?.()===false){close();return;}if(stroke&&body()!==stroke.body){cancel();return close();}raf=requestAnimationFrame(tick);}
 function open(){
  if(session)return;
  const object=target(),mesh=bridge()?.mesh;
  const reason=vertexPaintBlock(object,mesh);
  if(reason)return say(reason);
  try{if(object.vertexPaint)validateVertexPaint(object,mesh);if(tools()?.isActive?.())throw Error('Finish the current tool first.');
   if(globalThis.__boxlabObjectSelection?.ids?.size>1)throw Error('Select one object.');
   document.querySelector('#selectionModes [data-mode="object"]')?.click();manager()?.saveActive?.();
   document.querySelector('#viewportRenderLooks [data-render="studio"]')?.click();globalThis.__boxlabTransformArming?.disarm?.();globalThis.__boxlabTotalGizmo?.resetTransient?.({hideFloat:true});
   if(!tools()?.begin?.({id:'vertex-paint',title:'Vertex Paint',node:panel}))throw Error('Tool session unavailable.');
   session={object,mesh,graph:vertexPaintGraph(mesh)};panel.hidden=false;panel.style.display='flex';button.setAttribute('aria-pressed','true');say('Vertex paint · Pencil paints, fingers navigate. Radius follows visible mesh.');syncBakeButtons();raf=requestAnimationFrame(tick);
  }catch(e){close();say(e.message);}
 }
 function channel(){return q('vertexPaintChannel').value;}
 function rgb(){const col=new THREE.Color(q('vertexPaintColour').value);return col.toArray().map(x=>Math.round(x*255));}
 function value(k){return k==='rgb'?rgb():Math.round(Number(q('vertexPaintScalar').value)*255/100);}
 function channelChanged(){const k=channel();q('vertexPaintColourRow').hidden=k!=='rgb';q('vertexPaintScalarRow').hidden=k==='rgb';q('vertexPaintScalar').value=k==='metalness'?'0':'65';q('vertexPaintScalarOut').value=q('vertexPaintScalar').value+'%';}
 q('vertexPaintChannel').addEventListener('change',channelChanged);q('vertexPaintScalar').addEventListener('input',()=>q('vertexPaintScalarOut').value=q('vertexPaintScalar').value+'%');
 function commit(candidate){
  if(!live())throw Error('Object changed; paint was not saved.');
  const object=session.object;if(candidate)validateVertexPaint({...object,locked:true,vertexPaint:candidate},session.mesh);const history=globalThis.__boxlabObjectHistory,before=history?.capture?.();
  if(!before||!history?.checkpointSnapshot?.(before,session.mesh))throw Error('Scene history is unavailable.');
  if(candidate){object.vertexPaint=candidate;object.locked=true;}
  else{delete object.vertexPaint;object.locked=false;}
  manager()?.refreshOutliner?.();refresh();say(candidate?'Vertex material committed · Move, Scale, Rotate available after Done · topology protected.':'Vertex paint cleared · geometry editable.');
  window.dispatchEvent(new CustomEvent('boxlab-core-mesh-published'));
  syncBakeButtons();
 }
 function syncBakeButtons(){
  const active=!!bake;
  for(const id of ['vertexPaintChannel','vertexPaintColour','vertexPaintScalar','vertexPaintRadius','vertexPaintStrength','vertexPaintPressure','vertexPaintFill','vertexPaintClear','vertexBakeSize'])q(id).disabled=active;
  q('vertexBakePrepare').disabled=active||!session?.object?.vertexPaint;
  q('vertexBakeApply').disabled=!bake?.candidate;
 }
 function cancelBake(message=false){
  const pending=bake;bake=null;pending?.job?.cancel?.();
  for(const url of pending?.urls||[])URL.revokeObjectURL(url);
  q('vertexBakeMaps').replaceChildren();q('vertexBakeReview').hidden=true;
  syncBakeButtons();if(message)say('UV material bake cancelled · original vertex paint and UVs unchanged.');
 }
 function bakeStatus(t){q('vertexBakeStatus').textContent=t;say(t);}
 async function prepareBake(){
  if(!live()||stroke||bake)return;
  let stage;
  try{
   if(globalThis.__boxlabObjectSelection?.ids?.size>1)throw Error('Select one independent object.');
   stage=vertexUVBakeStage(session.object,session.mesh,globalThis.__boxlabExportAs,Number(q('vertexBakeSize').value));
  }catch(error){say(error.message);return;}
  const work={stage,job:null,candidate:null,urls:[]};bake=work;syncBakeButtons();
  q('vertexBakeReview').hidden=false;
  bakeStatus(stage.uvCorners?'Preparing maps · existing UVs retained.':'Creating a private native UV atlas…');
  try{
   let uv=stage.uvCorners;
   if(!uv){work.job=startAutoUnwrapJob(stage.input,{onStage:t=>{if(bake===work)bakeStatus(t+' · vertex paint unchanged');}});uv=(await work.job.promise).uvCorners;work.job=null;}
   if(bake!==work||!live()||!vertexUVBakeCurrent(stage))throw Error('Object changed; bake not applied.');
   bakeStatus('Baking linear vertex material to '+stage.size+'px maps…');
   // Give the progress message a chance to paint before the bounded raster.
   await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
   if(bake!==work)return;if(!live()||!vertexUVBakeCurrent(stage))throw Error('Object changed; bake not applied.');
   const result=await buildVertexUVMaterial(stage,uv);
   if(bake!==work)return;if(!live()||!vertexUVBakeCurrent(stage))throw Error('Object changed; bake not applied.');
   work.candidate=result;
   for(const [key,label] of [['color','Colour'],['roughness','Roughness'],['metalness','Metalness']]){
    const url=URL.createObjectURL(new Blob([result.maps[key].data],{type:'image/png'}));work.urls.push(url);
    const tile=document.createElement('div');tile.style.cssText='display:grid;gap:3px;font-size:10px;text-align:center';const img=document.createElement('img');img.alt=label+' baked map';img.style.cssText='width:52px;height:52px;object-fit:contain';img.src=url;const text=document.createElement('span');text.textContent=label;tile.append(img,text);q('vertexBakeMaps').append(tile);
   }
   bakeStatus('Maps ready · '+(result.createdUV?'new native UV atlas':'original UVs retained')+' · Apply replaces vertex channels with editable PBR maps; Undo restores vertex paint.');
   syncBakeButtons();
  }catch(error){if(bake===work){cancelBake();say(error.message);}}
 }
 q('vertexBakePrepare').addEventListener('click',prepareBake);
 q('vertexBakeCancel').addEventListener('click',()=>cancelBake(true));
 q('vertexBakeApply').addEventListener('click',()=>{
  const work=bake;if(!work?.candidate||!live())return;
  const result=commitVertexUVMaterial(work.stage,work.candidate,globalThis.__boxlabObjectHistory);
  if(!result.ok){bakeStatus(result.reason);return;}
  manager()?.refreshOutliner?.();refresh();close();
  say('Vertex material baked to PBR maps · UV Paint and GLB available · Undo restores vertex paint.');
  window.dispatchEvent(new CustomEvent('boxlab-core-mesh-published'));
 });

 function cursor(e){const r=canvas.getBoundingClientRect();return {x:e.clientX,y:e.clientY,r};}
 function hitAt(x,y,r,b){ray.setFromCamera(v2.set((x-r.left)/r.width*2-1,1-(y-r.top)/r.height*2),bridge().camera);return ray.intersectObject(b,false)[0];}
 function draw(x,y,r,p){
  if(!stroke||!live())return;const b=stroke.body,camera=bridge().camera,h=hitAt(x,y,r,b);if(!h)return;
  const ndc=h.point.clone().project(camera),worldOffset=ndc.clone().add(new THREE.Vector3(Number(q('vertexPaintRadius').value)*2/r.width,0,0)).unproject(camera);
  const point=b.worldToLocal(h.point.clone()),radius=b.worldToLocal(worldOffset).distanceTo(point);if(!(radius>0))return;
  const weighted=brushVertices(session.mesh,session.graph,h.faceIndex,point,radius).filter(({i})=>{
   const wp=b.localToWorld(session.mesh.vertices[i].clone()),nd=wp.clone().project(camera);
   if(Math.abs(nd.x)>1||Math.abs(nd.y)>1||Math.abs(nd.z)>1)return false;
   ray.setFromCamera(v2.set(nd.x,nd.y),camera);const nearest=ray.intersectObject(b,false)[0];
   return !nearest||nearest.point.distanceTo(wp)<Math.max(1e-5,radius*.035);
  });
  const strength=Number(q('vertexPaintStrength').value)/100*(q('vertexPaintPressure').checked?p:1);
  if(!brushVertexChannel(stroke.draft,stroke.channel,weighted,stroke.value,strength))return;
  if(!applyVertexPaintMaterial(b,session.mesh,stroke.draft,session.object)){cancel();return;}stroke.changed=true;
 }
 const swallow=e=>{e.preventDefault();e.stopImmediatePropagation();};
 function down(e){
  cancelled.delete(e.pointerId);if(e.target!==canvas)return;
  if(e.pointerType==='touch'){if(session&&contact!==null){palms.add(e.pointerId);swallow(e);}else touches.add(e.pointerId);return;}
  if(!live()||e.button!==0||touches.size||contact!==null)return;
  if(bake){swallow(e);return;}
  const b=body(),p=cursor(e),h=b&&hitAt(p.x,p.y,p.r,b);if(!h)return;
  const old=session.object.vertexPaint,k=channel(),draft=vertexPaintDraft(session.mesh,old,k,session.object);
  const colors=vertexPaintFan(session.mesh,draft.rgb,b.geometry);if(!colors)return;
  swallow(e);stroke={body:b,draft,channel:k,value:value(k),enabled:bridge().controls.enabled,changed:false,last:p};contact=e.pointerId;bridge().controls.enabled=false;
  try{canvas.setPointerCapture(contact);}catch{}
  draw(p.x,p.y,p.r,e.pointerType==='pen'?Math.max(0,Math.min(1,e.pressure||0)):1);
 }
 function move(e){if(cancelled.has(e.pointerId)||palms.has(e.pointerId)){swallow(e);return;}if(contact!==e.pointerId)return;swallow(e);if(!stroke||body()!==stroke.body)return cancel();if(e.pointerType==='pen'&&!e.buttons&&!(e.pressure>0))return;
  const p=cursor(e),a=stroke.last,n=Math.min(4,Math.max(1,Math.ceil(Math.hypot(p.x-a.x,p.y-a.y)/Math.max(4,Number(q('vertexPaintRadius').value)*.18))));
  for(let i=1;i<=n&&stroke;i++)draw(a.x+(p.x-a.x)*i/n,a.y+(p.y-a.y)*i/n,p.r,e.pointerType==='pen'?Math.max(0,Math.min(1,e.pressure||0)):1);
  if(stroke)stroke.last=p;
 }
 function up(e){touches.delete(e.pointerId);if(cancelled.delete(e.pointerId)){swallow(e);return;}if(palms.delete(e.pointerId)){swallow(e);return;}if(contact!==e.pointerId)return;swallow(e);if(e.type==='pointercancel')return cancel();
  const s=stroke;release();if(s?.changed)try{commit(s.draft);}catch(error){refresh();say(error.message);}else refresh();
 }
 q('vertexPaintFill').addEventListener('click',()=>{if(!live()||stroke||bake)return;const k=channel(),v=value(k),d=vertexPaintDraft(session.mesh,session.object.vertexPaint,k,session.object);if(k==='rgb'){for(let i=0;i<d.rgb.length;i+=3)for(let c=0;c<3;c++)d.rgb[i+c]=v[c];}else d[k].fill(v);try{commit(d);}catch(e){say(e.message);}});
 q('vertexPaintClear').addEventListener('click',()=>{if(!live()||stroke||bake||!session.object.vertexPaint||!confirm('Clear all vertex material channels and allow topology edits? One Undo restores the paint.'))return;try{commit(null);}catch(e){say(e.message);}});
 q('vertexPaintDone').addEventListener('click',close);button.addEventListener('click',()=>session?close():open());
 for(const [name,fn] of [['pointerdown',down],['pointermove',move],['pointerup',up],['pointercancel',up]])window.addEventListener(name,fn,{capture:true,passive:false});
 canvas.addEventListener('lostpointercapture',e=>{if(contact===e.pointerId)cancel();});
 window.addEventListener('blur',()=>{touches.clear();palms.clear();cancel();});
 window.addEventListener('keydown',e=>{if(session&&e.key==='Escape'){if(stroke)cancel();else if(bake)cancelBake(true);else close();swallow(e);}},{capture:true});
 globalThis.__boxlabVertexPaint={open,close,get active(){return !!session;},beforeHistory(){if(!session)return null;const id=manager()?.activeId;close();return ()=>{if(manager()?.activeId===id)open();};}};
}
