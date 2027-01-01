// Bounded surface placement over authored Base mesh sites. The scene manager
// owns all object creation, linking, native project metadata and history.
import * as THREE from 'three';
import {surfaceAlignmentQuaternion} from './surface-transform-core.js?v=0.36.18.437';
import {arrayNativeUVSource} from './array-native-uv.js?v=0.36.18.1502';
import {openComponentGallery} from './component-gallery-store.js?v=0.36.18.1482';
import {decodeUserComponent} from './component-library.js?v=0.36.18.1516';

const LIMIT=32, MAX_VERTICES=100000, MAX_CORNERS=200000;
const finite=v=>[v.x,v.y,v.z].every(Number.isFinite);
const key=(a,b)=>a<b?a+':'+b:b+':'+a;
function random(seed){let n=seed>>>0;return()=>{n=(n+0x6D2B79F5)>>>0;let t=n;t=Math.imul(t^(t>>>15),t|1);t^=t+Math.imul(t^(t>>>7),t|61);return ((t^(t>>>14))>>>0)/4294967296;};}
export function distributionSites(mesh,mode){
 if(!['face','edge','vertex'].includes(mode)||!mesh?.vertices?.length||!mesh.faces?.length||mesh.vertices.length>MAX_VERTICES||mesh.faces.reduce((n,f)=>n+f.length,0)>MAX_CORNERS)throw Error('Target requires a bounded Base surface.');
 const vertices=mesh.vertices,edges=new Map(),verts=new Map(),sites=[];
 for(let fi=0;fi<mesh.faces.length;fi++){
  const face=mesh.faces[fi],n=mesh.faceNormal(fi),point=mesh.faceCenter(fi);
  if(face.length<3||!finite(n)||n.lengthSq()<1e-12||!finite(point))continue;
  n.normalize();let total=0,valid=true;
  for(let j=0;j<face.length;j++){
   const a=face[j],b=face[(j+1)%face.length],length=vertices[a]?.distanceTo(vertices[b]);
   if(!Number.isFinite(length)||length<1e-8){valid=false;break;}total+=length;
  }
  if(!valid)continue;
  const size=total/face.length;
  sites.push({id:fi,point,normal:n,size});
  for(let j=0;j<face.length;j++){
   const a=face[j],b=face[(j+1)%face.length],length=vertices[a].distanceTo(vertices[b]),k=key(a,b);
   if(!edges.has(k))edges.set(k,{id:k,point:vertices[a].clone().lerp(vertices[b],.5),normal:new THREE.Vector3(),size:length,count:0});
   const e=edges.get(k);e.normal.add(n);e.count++;
   if(!verts.has(a))verts.set(a,{id:a,point:vertices[a].clone(),normal:new THREE.Vector3(),size:0,count:0});
   const v=verts.get(a);v.normal.add(n);v.size+=(length+vertices[a].distanceTo(vertices[face[(j+face.length-1)%face.length]]))*.5;v.count++;
  }
 }
 if(mode==='face')return sites;
 return [...(mode==='edge'?edges:verts).values()].filter(s=>s.normal.lengthSq()>1e-12&&!(mode==='edge'&&s.count>2)).map(s=>({...s,normal:s.normal.normalize(),size:mode==='vertex'?s.size/s.count:s.size}));
}
export function distributionPlan(source,target,{mode='face',count=12,seed=1,normal=true,relative=false,size=100,roll=0}={}){
 if(!Number.isInteger(count)||count<1||count>LIMIT||!Number.isInteger(seed)||seed<0||seed>999999||!Number.isFinite(size)||size<5||size>200||!Number.isFinite(roll)||roll<0||roll>180)throw Error('Invalid placement settings.');
 const box=new THREE.Box3().setFromPoints(source.vertices),span=box.getSize(new THREE.Vector3()),anchor=box.getCenter(new THREE.Vector3());anchor.y=box.min.y;
 const extent=Math.max(span.x,span.y,span.z);
 if(!finite(anchor)||!Number.isFinite(extent)||extent<1e-8)throw Error('Source has no usable geometry.');
 const sites=distributionSites(target,mode),rng=random(seed);
 // Deterministic sample without replacement, then independent roll stream.
 for(let i=0;i<Math.min(count,sites.length);i++){const j=i+Math.floor(rng()*(sites.length-i));[sites[i],sites[j]]=[sites[j],sites[i]];}
 const result=sites.slice(0,count).map(site=>{
  const axis=normal?site.normal:new THREE.Vector3(0,1,0);
  const scale=(relative?site.size/extent:1)*size/100;
  if(!Number.isFinite(scale)||scale<.0001||scale>10000)throw Error('Placement scale outside safe bounds.');
  const rotate=new THREE.Quaternion().setFromAxisAngle(axis,(rng()*2-1)*THREE.MathUtils.degToRad(roll)).multiply(surfaceAlignmentQuaternion(axis));
  const s=new THREE.Vector3(scale,scale,scale),position=site.point.clone().sub(anchor.clone().multiplyScalar(scale).applyQuaternion(rotate));
  return {...site,matrix:new THREE.Matrix4().compose(position,rotate,s)};
 });
 if(!result.length)throw Error('No valid placement sites.');
 if(result.length*source.vertices.length>MAX_VERTICES||result.length*source.faces.reduce((n,f)=>n+f.length,0)>MAX_CORNERS)throw Error('Reduce count or use a lighter source mesh.');
 return result;
}
function distributionUV(o){
 const p=o.glbPassthrough;if(!p)return {payload:null,unmapped:false};
 try{return {payload:arrayNativeUVSource(o,o.mesh),unmapped:false};}
 catch(e){
  // An edited Base can retain a stale native UV channel. The source is untouched;
  // allow geometry-only independent copies, never losing a valid texture resource.
  if(p?.version===1&&p.source==='boxlab'&&Object.keys(p).every(k=>['version','source','uvTopologySignature','uvCorners'].includes(k)))return {payload:null,unmapped:true};
  throw e;
 }
}
export function distributionSourceError(o,linked){
 if(!o?.mesh?.faces?.length||(o.kind!=null&&o.kind!=='editable')||o.locked||o.visible===false||o.booleanRecipe||o.arrayRecipe||o.curveProfile||o.retopoReferenceId||o.sourceId&&!linked)return 'Choose a visible, editable Base mesh; bake live recipes first.';
 if(o.settings?.subd||o.settings?.meshRelax>0||o.settings?.meshSmooth>0||Object.values(o.settings?.mirror||{}).some(Boolean))return 'Bake or turn off live modifiers first.';
 if(o.vertexPaint||o.colourPaint||o.roughnessPaint||o.metalnessPaint||o.opacityPaint||o.normalPaint||o.paint||o.materials||o.textures||o.mesh.uvs||o.mesh.faceUVs||o.mesh.uvLayers||o.mesh.materialSlots)return 'Painted/imported resources are not supported.';
 // Architectural parameters are provenance, not evaluated geometry. Keep the
 // original editable recipe independent; transformed copies are ordinary Base meshes.
 if(o.architectureRecipe&&linked)return 'Architectural shapes require independent copies.';
 if(o.glbPassthrough){if(linked)return 'Native UVs require independent copies.';try{distributionUV(o);}catch(e){return e.message.replace(/\bArray\b/g,'Distribution');}}
 return null;
}
const g=globalThis,manager=()=>g.__boxlabObjectManager,history=()=>g.__boxlabObjectHistory,tools=()=>g.__boxlabToolSession;
const objectMode=()=>g.__boxlabSelectionBridge?.mode?.()==='object';
const busy=()=>g.__boxlabViewportPaint?.active||g.__boxlabVertexPaint?.active||g.__boxlabRetopo?.active||g.__boxlabUVWorkspace?.active||g.__boxlabMeshHealth?.active||g.__boxlabActiveGizmoDrag||g.__boxlabMainDirectTool?.ownsModellingGesture?.()||g.__boxlabFaceDirect?.active?.()||g.__boxlabVertexTweak?.active;
function targetAllowed(o){return o?.mesh?.faces?.length&&o.visible!==false&&!o.arrayRecipe&&!o.booleanRecipe&&!o.curveProfile&&!o.settings?.subd&&!o.settings?.meshRelax&&!o.settings?.meshSmooth&&!Object.values(o.settings?.mirror||{}).some(Boolean);}
function stamp(o){return JSON.stringify([o.id,o.settings,o.mesh.vertices.map(v=>v.toArray()),o.mesh.faces]);}
function install(){
 const container=document.querySelector('.mode-tools[data-mode-tools="object"]');if(!container)return;
 const row=document.createElement('div');row.className='outliner-actions';row.innerHTML='<button type="button" id="surfaceDistributionLaunchBtn">Surface Distribution</button>';container.append(row);
 const panel=document.createElement('div');panel.className='boxlab-tool-session-shell';panel.id='surfaceDistributionSession';panel.hidden=true;container.append(panel);
 panel.innerHTML=`<div class="boxlab-tool-session-title">Surface Distribution</div><small>Copies use source Base (+Y upward) on target Base. Preview is not saved until Apply.</small>
 <label class="range-row"><span>Source</span><select id="distributionSource"><option value="scene">Selected object</option></select></label>
 <label class="range-row"><span>Target</span><select id="distributionTarget"></select></label>
 <small id="distributionSourceHelp" aria-live="polite">Choose Source, then tap a target in the viewport or use the Target list.</small>
 <details id="distributionHelp"><summary>Workflow &amp; My Components</summary><small>Choose faces, edges or vertices for sites. Count caps the number of repeatable random sites; Scale and Roll shape the teal preview. Linked updates geometry together; use independent copies for native UVs. Save a one-mesh asset via File → My Components → Save selected to gallery.</small><button type="button" id="distributionOpenGallery">Cancel preview &amp; open My Components</button></details>
 <label class="range-row"><span>Sites</span><select id="distributionMode"><option value="face">Face centres</option><option value="edge">Edge centres</option><option value="vertex">Vertices</option></select></label>
 <label class="range-row"><span>Count cap</span><input id="distributionCount" type="range" min="1" max="32" value="12"><output id="distributionCountOut">12</output></label>
 <label class="range-row"><span>Seed</span><input id="distributionSeed" type="number" min="0" max="999999" value="1" inputmode="numeric"></label>
 <label class="toggle-row"><input id="distributionNormals" type="checkbox" checked>Align to surface normal</label>
 <label class="range-row"><span>Size</span><select id="distributionRelative"><option value="constant">Constant</option><option value="relative">Relative to site</option></select></label>
 <label class="range-row"><span>Scale</span><input id="distributionSize" type="range" min="5" max="200" value="100"><output id="distributionSizeOut">100%</output></label>
 <label class="range-row"><span>Random roll</span><input id="distributionRoll" type="range" min="0" max="180" value="0"><output id="distributionRollOut">0°</output></label>
 <label class="toggle-row"><input id="distributionLinked" type="checkbox" checked>Linked copies</label><small id="distributionCopyHelp" aria-live="polite"></small>
 <output class="drawer-hint" id="distributionStatus" role="status"></output>
 <div class="outliner-actions" style="grid-template-columns:repeat(2,1fr)"><button type="button" id="distributionCancel">Cancel</button><button type="button" id="distributionApply" class="boxlab-tool-session-primary" disabled>Apply</button></div>`;
 for(const select of panel.querySelectorAll('select'))Object.assign(select.style,{gridColumn:'2 / -1',width:'100%',minWidth:'0',minHeight:'40px'});
 Object.assign(panel.querySelector('#distributionSeed').style,{gridColumn:'2 / -1',minWidth:'0'});Object.assign(panel.querySelector('#distributionHelp > summary').style,{minHeight:'40px',lineHeight:'40px',cursor:'pointer'});Object.assign(panel.querySelector('#distributionOpenGallery').style,{width:'100%',minHeight:'44px',marginTop:'5px'});row.style.gridTemplateColumns='1fr';
 const el=id=>panel.querySelector('#distribution'+id),notice=t=>el('Status').textContent=t,siteStatus=t=>{const s=document.querySelector('#selectionStatus');if(s)s.textContent=t;};
 const option=(value,name)=>{const o=document.createElement('option');o.value=value;o.textContent=name;return o;};
 const galleryStore=openComponentGallery(g.indexedDB);
 let state=null,preview=null,plan=null,source=null,token=0,records=new Map(),committing=false;
 function clearPreview(){if(preview){preview.removeFromParent();preview.geometry.dispose();preview.material.dispose();preview=null;}plan=null;el('Apply').disabled=true;}
 function stop(){token++;clearPreview();state=null;records.clear();panel.hidden=true;tools()?.end?.('surface-distribution');}
 function readOptions(){return {mode:el('Mode').value,count:+el('Count').value,seed:+el('Seed').value,normal:el('Normals').checked,relative:el('Relative').value==='relative',size:+el('Size').value,roll:+el('Roll').value};}
 function valid(){return state&&manager()?.projectIdentity===state.identity&&objectMode()&&!busy()&&manager()?.activeId===state.id&&!(g.__boxlabObjectSelection?.ids?.size>1)&&tools()?.isActive?.('surface-distribution');}
 const sceneId=()=>el('Source').value==='scene'?state?.id:el('Source').value.startsWith('scene:')?Number(el('Source').value.slice(6)):null;
 const visible=o=>o.visible!==false&&(manager()?.soloId==null||manager()?.soloId===o.id);
 function targetOptions(preferred=null){
  const old=el('Target').value,sourceId=sceneId(),targets=manager().objects.filter(o=>targetAllowed(o)&&visible(o)&&o.id!==sourceId);
  const placeholder=option('','Choose target');placeholder.disabled=true;
  el('Target').replaceChildren(placeholder,...targets.map(o=>option(String(o.id),o.name)));
  const match=targets.find(o=>String(o.id)===String(preferred??old))||targets[0];el('Target').value=match?String(match.id):'';
 }
 function copyMode(s){
  const linkedError=distributionSourceError(s,true),independentError=distributionSourceError(s,false);
  const onlyIndependent=!!linkedError&&!independentError,onlyLinked=!!independentError&&!linkedError;
  const linked=onlyIndependent?false:onlyLinked?true:state.preferLinked;
  el('Linked').checked=linked;el('Linked').disabled=onlyIndependent||onlyLinked||!!(linkedError&&independentError);
  el('CopyHelp').textContent=onlyIndependent?(distributionUV(s).unmapped?'Source UVs no longer match. New copies have no UVs; original unchanged.':s.architectureRecipe?'Original shape parameters retained with independent copies.':'Native UVs retained with independent copies.'):onlyLinked?'Linked source uses linked copies.':'';
  return {linked,error:linkedError&&independentError?independentError:(linked?linkedError:independentError)};
 }
 async function refresh(){
  const request=++token;clearPreview();source=null;
  el('CountOut').textContent=el('Count').value;el('SizeOut').textContent=el('Size').value+'%';el('RollOut').textContent=el('Roll').value+'°';
  if(!valid())return;
  try{
   const m=manager(),id=sceneId(),fromGallery=id==null;
   let s=m.objects.find(o=>o.id===id);
   if(fromGallery){const record=records.get(el('Source').value);if(!record)throw Error('Choose a saved single-part component.');notice('Loading component…');const latest=(await galleryStore.list()).find(r=>r.id===record.id);if(latest?.revision!==record.revision)throw Error('Component changed; reopen distribution.');const decoded=decodeUserComponent(await latest.blob.text(),latest.blob.size);if(decoded.name!==latest.name||decoded.objects.length!==latest.parts)throw Error('Invalid saved component.');if(request!==token||!valid())return;if(decoded.objects.length!==1)throw Error('Distribution supports single-part components only.');s=decoded.objects[0];s={...s,name:decoded.name};}
   const {linked,error}=copyMode(s);if(error)throw Error(error);
   const target=m.objects.find(o=>String(o.id)===el('Target').value);
   if(!targetAllowed(target)||!visible(target))throw Error('Choose a different visible target Base without live modifiers. Exit Solo if needed.');
   if(!fromGallery&&s.id===target.id)throw Error('Pick a different target, or choose a saved My Component as Source.');
   const result=distributionPlan(s.mesh,target.mesh,readOptions());
   const scene=g.__boxlabBridgeState?.scene;if(!scene)throw Error('Viewport not ready.');
   const geometry=s.mesh.triangulatedGeometry();if(!geometry)throw Error('Source preview unavailable.');
   preview=new THREE.InstancedMesh(geometry,new THREE.MeshBasicMaterial({color:0x5cdcc7,transparent:true,opacity:.66,depthWrite:false,side:THREE.DoubleSide}),result.length);
   result.forEach((p,i)=>preview.setMatrixAt(i,p.matrix));preview.instanceMatrix.needsUpdate=true;preview.frustumCulled=false;preview.userData.boxlabSurfaceDistributionPreview=true;scene.add(preview);
   source={object:s,fromGallery,targetId:target.id,targetStamp:stamp(target),sourceStamp:fromGallery?null:stamp(s),linked};plan=result;
   notice(result.length+(result.length===1?' placement · ':' placements · ')+(linked?'linked geometry':'independent copies')+' · teal draft');el('Apply').disabled=false;
  }catch(e){if(request===token&&valid())notice(e.message);}
 }
 async function start(){
  if(!objectMode()||busy()||tools()?.isActive?.()||g.__boxlabObjectSelection?.ids?.size>1){siteStatus('Finish the active tool and select one object.');return;}
  const m=manager();if(!m||!history()?.capture)return;
  m.saveActive?.();const s=m.objects.find(o=>o.id===m.activeId);
  if(!s)return;
  state={identity:m.projectIdentity,id:s.id,targetTouched:false,sourceValue:'scene',preferLinked:el('Linked').disabled?true:el('Linked').checked};
  el('Source').replaceChildren(option('scene','Selected · '+s.name),...m.objects.filter(o=>o.id!==s.id&&visible(o)&&o.kind!=='reference'&&o.mesh?.faces?.length).map(o=>option('scene:'+o.id,'Scene · '+o.name)));
  targetOptions();el('SourceHelp').textContent='Choose Source and tap a target in the viewport or use the Target list. Loading local gallery…';
  panel.hidden=false;if(!tools()?.begin?.({id:'surface-distribution',title:'Surface Distribution',node:panel,modifierDock:true})){stop();return;}
  g.__boxlabTransformArming?.disarm?.();
  refresh();
  const capture=state;
  try{const rows=await galleryStore.list();if(state!==capture||!valid())return;
   for(const r of rows.filter(r=>r.parts===1)){records.set('gallery:'+r.id,r);el('Source').append(option('gallery:'+r.id,'My component · '+r.name));}
   el('SourceHelp').textContent='Tap a target in the viewport or use Target list. '+(records.size?records.size+' saved single-part '+(records.size===1?'asset':'assets')+' under Source.':'No saved single-part assets yet. Expand Workflow & My Components for gallery.');
  }catch{if(state===capture&&valid())el('SourceHelp').textContent='Local gallery unavailable. You can still use a scene source and different target.';}
 }
 function apply(){
  if(!valid()||!plan||!source)return;
  const m=manager(),h=history(),s=source.object,target=m.objects.find(o=>o.id===source.targetId);
  if(!targetAllowed(target)||(m.soloId!=null&&m.soloId!==target.id)||stamp(target)!==source.targetStamp||(!source.fromGallery&&(!m.objects.find(o=>o.id===s.id)||stamp(m.objects.find(o=>o.id===s.id))!==source.sourceStamp))){notice('Scene changed; reopen distribution.');return;}
  const liveSource=source.fromGallery?s:m.objects.find(o=>o.id===s.id);const sourceError=distributionSourceError(liveSource,source.linked);if(sourceError){notice(sourceError);return;}
  const before=h.capture(),old=g.__boxlabBridgeState?.mesh?.clone?.();if(!before||!old)return;
  committing=true;const placements=plan;clearPreview();let created=[];
  try{
   if(source.linked){
    let sourceId=s.id,baseInverse=new THREE.Matrix4(),startIndex=0;
    if(source.fromGallery){
     const first=s.mesh.clone();first.vertices.forEach(v=>v.applyMatrix4(placements[0].matrix));
     const seed=m.addMesh(first,s.name,{settings:s.settings,enterObjectMode:false,origin:s.origin?new THREE.Vector3().copy(s.origin).applyMatrix4(placements[0].matrix):null});
     if(!seed)throw Error('Could not add component.');created.push(seed);sourceId=seed.id;baseInverse=placements[0].matrix.clone().invert();startIndex=1;
    }
    for(let i=startIndex;i<placements.length;i++){
     const copy=m.linkedDuplicateObject(sourceId,{enterObjectMode:false,worldTransform:placements[i].matrix.clone().multiply(baseInverse)});
     if(!copy)throw Error('Linked placement could not be created.');created.push(copy);
    }
    if(!m.validateBasicProjectLinks(m.objects))throw Error('Linked placements failed project validation.');
   }else{
    const payload=distributionUV(s).payload;
    created=m.addImportedMeshes(placements.map(({matrix})=>{const mesh=s.mesh.clone();mesh.vertices.forEach(v=>v.applyMatrix4(matrix));return {mesh,name:s.name,options:{settings:s.settings,enterObjectMode:false,origin:s.origin?new THREE.Vector3().copy(s.origin).applyMatrix4(matrix):null,...(payload?{glbPassthrough:{...payload,uvCorners:payload.uvCorners.map(f=>f.map(p=>[...p]))}}:{})}};}));
   }
   if(created?.length!==placements.length||!h.checkpointSnapshot(before,old))throw Error('Could not commit placement history.');
   stop();const ids=created.map(o=>o.id);if(ids.length>1)g.__boxlabObjectSelection?.select(ids);else g.__boxlabObjectSelection?.single(ids[0]);siteStatus('Surface Distribution · '+ids.length+(ids.length===1?' copy':' copies')+' · one Undo');
  }catch(e){h.restore(before);stop();siteStatus('Distribution refused · '+e.message);}finally{committing=false;}
 }
 function chooseTarget(id){
  if(!valid())return false;
  const choice=manager().objects.find(o=>o.id===id);
  state.targetTouched=true;
  if(!targetAllowed(choice)||!visible(choice)||id===sceneId()){
   token++;clearPreview();source=null;el('Target').value='';notice(id===sceneId()?'Pick a different target from Source.':'Target must be visible Base geometry without live modifiers.');return true;
  }
  targetOptions(id);refresh();return true;
 }
 g.__boxlabSurfaceDistribution={get active(){return !!state;},cancel:()=>{stop();return true;},chooseTarget};
 function settingsChanged(event){
  if(!state)return;
  if(event.target===el('Target'))state.targetTouched=true;
  if(event.target===el('Linked')&&!el('Linked').disabled)state.preferLinked=el('Linked').checked;
  if(event.target===el('Source')&&el('Source').value!==state.sourceValue){
   state.sourceValue=el('Source').value;
   // Deliberate target remains selected if compatible with the new source.
   // Gallery defaults to launch target; scene sources need a different Base.
   targetOptions(!state.targetTouched?(sceneId()==null?state.id:null):null);
  }
  refresh();
 }
 row.querySelector('button').addEventListener('click',start);panel.addEventListener('input',settingsChanged);panel.addEventListener('change',settingsChanged);el('Apply').addEventListener('click',apply);el('Cancel').addEventListener('click',stop);
 el('OpenGallery').addEventListener('click',()=>{
  const library=g.__boxlabComponentLibrary;
  if(!library?.openGallery){notice('Gallery not ready. Open File → My Components.');return;}
  stop();library.openGallery();
 });
 window.addEventListener('boxlab-tool-session-change',()=>{if(state&&!committing&&!tools()?.isActive?.('surface-distribution'))stop();});
 // Mode or project changes invalidate draft even if tool owner has not closed yet.
 function monitor(){if(state&&!committing&&!valid())stop();requestAnimationFrame(monitor);}requestAnimationFrame(monitor);
}
if(typeof document!=='undefined')install();
