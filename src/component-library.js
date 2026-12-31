// User-authored portable component files; sharing/reusing geometry never opens
// or replaces a project. Reuse native project validation and the batch add owner.
import {encodeBoxlabScene,decodeBoxlabScene} from './boxlab-project-codec.js?v=0.36.18.1502';
import {EditableMesh} from './mesh.js';
import {meshTopologySignature} from './mesh-topology-signature.js?v=0.36.18.939';
import {nativeModifierUVError} from './uv-native-modifier-payload.js?v=0.36.18.1502';

import {createAddShapeCard} from './add-object-preview.js?v=0.36.18.1355';
import {openComponentGallery,COMPONENT_GALLERY_LIMITS} from './component-gallery-store.js?v=0.36.18.1482';

const MAX_BYTES=32*1024*1024, MAX_PARTS=128, MAX_CORNERS=500000, MAX_VERTICES=250000;
const validName=n=>typeof n==='string'&&n.trim()===n&&n.length>0&&n.length<=100&&!/[\x00-\x1f]/.test(n);
const plainSettings=()=>({mirror:{x:false,y:false,z:false},subd:false,subdLevel:1,cage:true});
function checkedParts(objects){
 if(!Array.isArray(objects)||!objects.length||objects.length>MAX_PARTS)throw Error('Select 1–128 editable mesh parts.');
 let vertices=0,corners=0;
 for(const o of objects){
  const m=o.mesh,s=o.settings||{};
  if(!validName(o.name)||!m?.vertices?.length||!m?.faces?.length||o.kind!=='editable'||o.locked||o.visible===false||o.sourceId||o.instanceMatrix||o.booleanRecipe||o.arrayRecipe||o.curveProfile||o.retopoReferenceId)throw Error('Components require visible, unlocked independent meshes. Bake live recipes and detach references/instances first.');
  if(s.subd||s.meshRelax>0||s.meshSmooth>0||Object.values(s.mirror||{}).some(Boolean))throw Error('Bake or turn off live modifiers before saving components.');
  if(o.vertexPaint||o.colourPaint||o.roughnessPaint||o.metalnessPaint||o.opacityPaint||o.normalPaint||o.paint||o.materials||o.textures||m.materialSlots||m.uvs||m.faceUVs||m.uvLayers)throw Error('Painted/imported material resources are not supported in components yet.');
  if(o.glbPassthrough){
   const error=nativeModifierUVError(o,m,meshTopologySignature,{retainNativeUVs:true});
   if(error)throw Error('Component UVs: '+error);
  }
  if(o.origin&&(![o.origin.x,o.origin.y,o.origin.z].every(Number.isFinite)||Object.keys(o.origin).some(k=>!['x','y','z'].includes(k))))throw Error('Invalid component origin.');
  const count=m.vertices.length;
  const edge=key=>typeof key==='string'&&/^\d+:\d+$/.test(key)&&key.split(':').map(Number).every(i=>Number.isInteger(i)&&i>=0&&i<count)&&Number(key.split(':')[0])<Number(key.split(':')[1]);
  if([...m.creases||[]].some(([k,v])=>!edge(k)||!Number.isFinite(v)||v<0)||[...m.looseEdges||[]].some(k=>!edge(k))||[...m.looseVertices||[]].some(i=>!Number.isInteger(i)||i<0||i>=count))throw Error('Invalid component edge or vertex metadata.');
  vertices+=count;corners+=m.faces.reduce((n,f)=>n+f.length,0);
 }
 if(vertices>MAX_VERTICES||corners>MAX_CORNERS)throw Error('Component exceeds 250,000 vertices or 500,000 face corners.');
}
export function encodeUserComponent(name,objects){
 if(!validName(name))throw Error('Enter a component name (1–100 characters).');
 checkedParts(objects);
 const parts=objects.map((o,i)=>({id:i+1,name:o.name,mesh:o.mesh,kind:'editable',visible:true,locked:false,settings:plainSettings(),origin:o.origin?{...o.origin}:null,...(o.glbPassthrough?{glbPassthrough:o.glbPassthrough}:{})}));
 const scene=encodeBoxlabScene({objects:parts,activeId:1,selected:parts.map(o=>o.id),multi:parts.length>1,groups:{names:[],collapsed:[]}});
 return {format:'boxlab-component',version:1,name,scene};
}
export function decodeUserComponent(text,size){
 if(!Number.isFinite(size)||size>MAX_BYTES||size<1)throw Error('Component file exceeds 32 MB.');
 const data=JSON.parse(text);
 if(data?.format!=='boxlab-component'||data.version!==1||!validName(data.name)||!Array.isArray(data.scene?.objects)||data.scene.objects.length>MAX_PARTS)throw Error('Choose a valid .boxlab-component file.');
 // Refuse resource pools/recipes before the codec can allocate their data.
 const projectKeys=['format','version','activeId','selected','multi','groups','objects'];
 if(data.scene.version!==1||Object.keys(data.scene).some(k=>!projectKeys.includes(k))||data.scene.objects.some(o=>o?.sourceId||o?.instanceMatrix||o?.arrayRecipe||o?.booleanRecipe||o?.curveProfile||Object.keys(o||{}).some(k=>/paint|material|texture/i.test(k))))throw Error('Component contains unsupported resources or recipes.');
 const decoded=decodeBoxlabScene(data.scene,(v,f,c,g)=>new EditableMesh(v,f,c,g));
 // Re-encode the bounded canonical component subset: unknown fields, resources,
 // groups/links, IDs, selections or unrecognised metadata cannot silently vanish.
 const canonical=encodeUserComponent(data.name,decoded.objects);
 if(JSON.stringify(canonical)!==JSON.stringify(data))throw Error('Component data failed exact validation.');
 return {name:data.name,objects:decoded.objects};
}

function blocked(){
 const g=globalThis;
 if(g.__boxlabSelectionBridge?.mode?.()!=='object')return 'Switch to Object mode first.';
 if(g.__boxlabViewportPaint?.active||g.__boxlabRetopo?.active||g.__boxlabUVWorkspace?.active||g.__boxlabMeshHealth?.active||g.__boxlabToolSession?.isActive?.()||g.__boxlabActiveGizmoDrag||g.__boxlabMainDirectTool?.ownsModellingGesture?.()||g.__boxlabFaceDirect?.active?.()||g.__boxlabVertexTweak?.active)return 'Finish the active tool before working with components.';
 if(!g.__boxlabObjectManager?.addImportedMeshes||!g.__boxlabObjectHistory?.capture||!g.__boxlabObjectHistory?.checkpointSnapshot||!g.__boxlabObjectSelection)return 'Object history is not ready.';
 return null;
}
// These operations are shared by Files and the gallery, never a second scene owner.
function selectedComponent(name){
 const error=blocked();if(error)throw Error(error);
 const m=globalThis.__boxlabObjectManager;m.saveActive?.();
 const selected=globalThis.__boxlabObjectSelection.ids;
 const data=encodeUserComponent(name,m.objects.filter(o=>selected.has(o.id)));
 const text=JSON.stringify(data),blob=new Blob([text],{type:'application/octet-stream'});
 const component=decodeUserComponent(text,blob.size);
 return {data,blob,component};
}
function downloadComponent(name,blob){
 const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;
 a.download=(name.replace(/[^A-Za-z0-9 _.-]/g,'_').replace(/\.+$/,'')||'Component')+'.boxlab-component';
 document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),60000);
}
function addComponent(component,identity){
 const m=globalThis.__boxlabObjectManager;
 if(m.projectIdentity!==identity||blocked())throw Error('Current project or tool changed. Add the component again.');
 const h=globalThis.__boxlabObjectHistory,before=h.capture(),old=globalThis.__boxlabBridgeState?.mesh?.clone?.();
 if(!before||!old)throw Error('Scene history is not ready.');
 const entries=component.objects.map(o=>({mesh:o.mesh,name:o.name,options:{kind:'editable',locked:false,visible:true,enterObjectMode:true,settings:o.settings,origin:o.origin,glbPassthrough:o.glbPassthrough}}));
 let created;
 try{
  created=m.addImportedMeshes(entries);
  if(created?.length!==entries.length||created.some(o=>!o?.id))throw Error('Component could not be added.');
  if(!h.checkpointSnapshot(before,old))throw Error('Component history could not be committed.');
 }catch(error){h.restore(before);throw error;}
 const selection=globalThis.__boxlabObjectSelection,ids=created.map(o=>o.id);
 if(ids.length>1)selection.select(ids);else selection.single(ids[0]);
 return 'Added '+component.name+' · '+ids.length+' independent parts at saved placements. Undo removes the complete assembly.';
}
// Use the actual existing Add shape projection on the complete saved assembly.
// Very dense assemblies get a metadata card instead of expensive or misleading imagery.
export function componentPreviewMesh(objects){
 let vertices=0,faces=0,corners=0;
 for(const o of objects){vertices+=o.mesh.vertices.length;faces+=o.mesh.faces.length;corners+=o.mesh.faces.reduce((n,f)=>n+f.length,0);}
 if(vertices>12000||faces>4000||corners>16000)return null;
 const mesh={vertices:[],faces:[],faceGroups:[]};
 for(const o of objects){
  const offset=mesh.vertices.length;
  mesh.vertices.push(...o.mesh.vertices);
  for(const f of o.mesh.faces)mesh.faces.push(f.map(i=>i+offset));
  mesh.faceGroups.push(...o.mesh.faceGroups);
 }
 return mesh;
}
function thumbnailFor(component){
 try{
  const mesh=componentPreviewMesh(component.objects);
  if(!mesh)return null;
  const data=createAddShapeCard(mesh).toDataURL('image/png');
  return data.length<=COMPONENT_GALLERY_LIMITS.thumbnail?data:null;
 }catch{return null;}
}
function install(){
 const fileMenu=document.querySelector('#fileMenu'),menu=fileMenu?.querySelector('.top-file-content');
 if(!menu||document.querySelector('#componentLibraryTools'))return;
 const box=document.createElement('section');box.id='componentLibraryTools';box.className='file-menu-section';
 box.innerHTML='<h3 style="margin:4px 0;font-size:12px">My Components</h3><small>Your reusable mesh assets. Select meshes in Object mode, name them, then save to the local gallery. Single-part assets appear in Surface Distribution.</small><label style="display:block"><span style="font-size:11px">Component name</span><input id="componentLibraryName" maxlength="100" type="text" value="My Component" style="width:100%;min-width:0" /></label><button type="button" id="componentLibrarySave">Save selected component</button><button type="button" id="componentLibraryAdd">Add component from Files</button><input type="file" id="componentLibraryInput" hidden><small>Portable files retain mesh parts and placements. Added copies are independently editable and selected together. Native unpainted UVs supported. This is a mesh snapshot, not live Nomad or architectural parameters, group names, quick sets or seam plans. To keep the full model, save a .boxlab project.</small><output id="componentLibraryStatus" class="export-destination-note" role="status" style="display:block"></output><details id="componentGallery"><summary style="padding:8px 0;cursor:pointer;font-weight:650">Local component gallery</summary><button type="button" id="componentGallerySave">Save selected to gallery</button><button type="button" id="componentGalleryImport">Import to gallery from Files</button><input type="file" id="componentGalleryFile" hidden><div id="componentGalleryRows" style="display:grid;gap:6px;margin-top:6px"></div><output id="componentGalleryStatus" class="panel-note" role="status"></output><small style="display:block">Only on this device · up to 24 components / 48 MB. Browsers may clear them. Back up each component to Files.</small></details>';
 const after=menu.querySelector('#workflowGuide')||menu.querySelector('#fileProjectActions');
 if(after)after.after(box);else menu.append(box);
 const name=box.querySelector('#componentLibraryName'),save=box.querySelector('#componentLibrarySave'),add=box.querySelector('#componentLibraryAdd'),input=box.querySelector('#componentLibraryInput'),status=box.querySelector('#componentLibraryStatus');
 const gallery=box.querySelector('#componentGallery'),rows=box.querySelector('#componentGalleryRows'),notice=box.querySelector('#componentGalleryStatus'),gallerySave=box.querySelector('#componentGallerySave'),galleryImport=box.querySelector('#componentGalleryImport'),galleryFile=box.querySelector('#componentGalleryFile');
 const storage=openComponentGallery(globalThis.indexedDB);
 let busy=false,revision=0;
 function message(text){status.textContent=text;}
 function setBusy(value){busy=value;for(const b of box.querySelectorAll('button'))b.disabled=value;}
 const getFile=file=>{
  if(!/\.boxlab-component(?:\.json)?$/i.test(file.name)||file.size>MAX_BYTES)throw Error('Choose .boxlab-component (or .boxlab-component.json), up to 32 MB.');
  return file;
 };
 save.addEventListener('click',()=>{
  if(busy)return;
  try{const {data,blob}=selectedComponent(name.value.trim());downloadComponent(data.name,blob);message('Component download requested · '+data.scene.objects.length+' parts.');}
  catch(error){message('Save refused · '+error.message);}
 });
 add.addEventListener('click',()=>{const error=blocked();if(error){message(error);return;}if(!busy)input.click();});
 input.addEventListener('change',async()=>{
  const file=input.files?.[0];input.value='';if(!file||busy)return;
  setBusy(true);
  try{
   const error=blocked();if(error)throw Error(error);
   const identity=globalThis.__boxlabObjectManager.projectIdentity;
   const component=decodeUserComponent(await getFile(file).text(),file.size);
   message(addComponent(component,identity));
  }catch(error){message('Add refused · '+error.message);}
  finally{setBusy(false);}
 });
 async function readComponent(row){
  const latest=(await storage.list()).find(r=>r.id===row.id);
  if(latest?.revision!==row.revision)throw Error('Component changed in another tab; reopen the gallery.');
  const component=decodeUserComponent(await latest.blob.text(),latest.blob.size);
  if(component.name!==latest.name||component.objects.length!==latest.parts)throw Error('Stored component failed validation.');
  return {component,latest};
 }
 async function saveLocal(component,blob){
  const row={id:globalThis.crypto?.randomUUID?.()||Date.now()+'-'+Math.random().toString(36).slice(2),name:component.name,revision:1,updated:Date.now(),parts:component.objects.length,blob,thumbnail:thumbnailFor(component)};
  await storage.write(row,0);
  return 'Saved '+row.name+' locally · '+row.parts+' parts.';
 }
 function action(label,fn){
  const b=document.createElement('button');b.type='button';b.textContent=label;
  b.addEventListener('click',()=>{if(!busy)void operate(fn);});return b;
 }
 async function operate(fn){setBusy(true);try{notice.textContent=await fn();}catch(e){notice.textContent='Gallery refused · '+e.message;}finally{await refresh();setBusy(false);}}
 async function refresh(){
  const token=++revision;
  try{
   const list=await storage.list();if(token!==revision)return;
   rows.replaceChildren();
   if(!list.length){const label=document.createElement('small');label.textContent='No local components yet.';const hint=document.createElement('small');hint.textContent='Select an editable mesh in Object mode, enter a name above and tap Save selected to gallery.';rows.append(label,hint);}
   for(const row of list){
    const card=document.createElement('div');card.dataset.componentId=row.id;card.style.cssText='border:1px solid #424852;border-radius:8px;padding:5px;display:grid;gap:4px';
    const header=document.createElement('div');header.style.cssText='display:flex;align-items:center;gap:6px;min-width:0';
    if(row.thumbnail){const img=document.createElement('img');img.src=row.thumbnail;img.alt='Saved geometry preview';img.style.cssText='width:79px;height:49px;object-fit:contain;background:#161b23;border-radius:6px';header.append(img);}
    const label=document.createElement('strong');label.textContent=row.name+' · '+row.parts+' part'+(row.parts===1?'':'s');label.style.cssText='overflow-wrap:anywhere;min-width:0';header.append(label);
    const grid=document.createElement('div');grid.style.cssText='display:grid;grid-template-columns:1fr 1fr;gap:4px';
    const rename=document.createElement('input');rename.type='text';rename.maxLength=100;rename.value=row.name;rename.setAttribute('aria-label','Rename '+row.name);rename.style.cssText='width:100%;min-width:0;grid-column:1/-1';
    grid.append(action('Add',async()=>{const error=blocked();if(error)throw Error(error);const identity=globalThis.__boxlabObjectManager.projectIdentity;const {component}=await readComponent(row);return addComponent(component,identity);}),
      action('Back up to Files',async()=>{const {latest}=await readComponent(row);downloadComponent(latest.name,latest.blob);return 'Backup download requested · check Files.';}),
      rename,
      action('Rename',async()=>{const {component,latest}=await readComponent(row);const next=encodeUserComponent(rename.value.trim(),component.objects),text=JSON.stringify(next),blob=new Blob([text],{type:'application/octet-stream'});decodeUserComponent(text,blob.size);await storage.write({...latest,name:next.name,revision:latest.revision+1,updated:Date.now(),blob},latest.revision);return 'Renamed to '+next.name+'.';}),
      action('Delete',async()=>{if(!globalThis.confirm('Delete '+row.name+' from the local gallery? Any Files backup and existing scene copies will remain.'))return 'Delete cancelled.';await storage.remove(row);return 'Local component deleted.';}));
    card.append(header,grid);rows.append(card);
   }
   if(busy)for(const b of rows.querySelectorAll('button'))b.disabled=true;
  }catch(e){if(token===revision){rows.replaceChildren();notice.textContent='Gallery unavailable · '+e.message+' Save to Files instead.';}}
 }
 // Shortcuts open the existing File section instead of duplicating storage,
 // scene actions or a second gallery. Read-only navigation leaves selection
 // untouched; the original action guards still enforce mode/session safety.
 globalThis.__boxlabComponentLibrary={
  openGallery(){
   fileMenu.open=true;gallery.open=true;
   const offset=box.getBoundingClientRect().top-menu.getBoundingClientRect().top;
   menu.scrollTop+=offset;
   if(!busy)void refresh();
   message(blocked()||'');
   return true;
  }
 };
 gallery.addEventListener('toggle',()=>{if(gallery.open&&!busy)void refresh();});
 gallerySave.addEventListener('click',()=>{if(!busy)void operate(async()=>{const {blob,component}=selectedComponent(name.value.trim());return saveLocal(component,blob);});});
 galleryImport.addEventListener('click',()=>{if(!busy)galleryFile.click();});
 galleryFile.addEventListener('change',()=>{const file=galleryFile.files?.[0];galleryFile.value='';if(file&&!busy)void operate(async()=>{const text=await getFile(file).text(),component=decodeUserComponent(text,file.size);return saveLocal(component,new Blob([text],{type:'application/octet-stream'}));});});
}
if(typeof document!=='undefined')install();
