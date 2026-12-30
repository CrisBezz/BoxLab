// User-authored portable component files; sharing/reusing geometry never opens
// or replaces a project. Reuse native project validation and the batch add owner.
import {encodeBoxlabScene,decodeBoxlabScene} from './boxlab-project-codec.js?v=0.36.18.1478';
import {EditableMesh} from './mesh.js';
import {meshTopologySignature} from './mesh-topology-signature.js?v=0.36.18.939';
import {nativeModifierUVError} from './uv-native-modifier-payload.js?v=0.36.18.1469';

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
  if(o.colourPaint||o.roughnessPaint||o.metalnessPaint||o.opacityPaint||o.normalPaint||o.paint||o.materials||o.textures||m.materialSlots||m.uvs||m.faceUVs||m.uvLayers)throw Error('Painted/imported material resources are not supported in components yet.');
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
function install(){
 const menu=document.querySelector('#fileMenu .top-file-content');
 if(!menu||document.querySelector('#componentLibraryTools'))return;
 const box=document.createElement('section');box.id='componentLibraryTools';box.className='file-menu-section';
 box.innerHTML='<h3 style="margin:4px 0;font-size:12px">My components</h3><label style="display:block"><span style="font-size:11px">Component name</span><input id="componentLibraryName" maxlength="100" type="text" value="My Component" style="width:100%;min-width:0" /></label><button type="button" id="componentLibrarySave">Save selected component</button><button type="button" id="componentLibraryAdd">Add component from Files</button><input type="file" id="componentLibraryInput" hidden><small>Portable files retain mesh parts and placements. Added copies are independently editable and selected together. Native unpainted UVs supported; group names, quick sets and seam plans are not included.</small><output id="componentLibraryStatus" class="export-destination-note" role="status" style="display:block"></output>';
 const after=menu.querySelector('#fileProjectActions');
 if(after)after.after(box);else menu.append(box);
 const name=box.querySelector('#componentLibraryName'),save=box.querySelector('#componentLibrarySave'),add=box.querySelector('#componentLibraryAdd'),input=box.querySelector('#componentLibraryInput'),status=box.querySelector('#componentLibraryStatus');
 let reading=false;
 function message(text){status.textContent=text;}
 save.addEventListener('click',()=>{
  try{
   const error=blocked();if(error)throw Error(error);
   const m=globalThis.__boxlabObjectManager;m.saveActive?.();
   const selected=globalThis.__boxlabObjectSelection.ids;
   const data=encodeUserComponent(name.value.trim(),m.objects.filter(o=>selected.has(o.id)));
   const text=JSON.stringify(data),blob=new Blob([text],{type:'application/octet-stream'});
   decodeUserComponent(text,blob.size);
   const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;
   a.download=data.name.replace(/[^A-Za-z0-9 _.-]/g,'_').replace(/\.+$/,'')+'.boxlab-component';
   document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),60000);
   message('Component download requested · '+data.scene.objects.length+' parts.');
  }catch(error){message('Save refused · '+error.message);}
 });
 add.addEventListener('click',()=>{const error=blocked();if(error){message(error);return;}if(!reading)input.click();});
 input.addEventListener('change',async()=>{
  const file=input.files?.[0];input.value='';if(!file||reading)return;
  reading=true;save.disabled=add.disabled=true;
  try{
   const error=blocked();if(error)throw Error(error);
   if(!/\.boxlab-component(?:\.json)?$/i.test(file.name)||file.size>MAX_BYTES)throw Error('Choose .boxlab-component (or .boxlab-component.json), up to 32 MB.');
   const m=globalThis.__boxlabObjectManager,identity=m.projectIdentity;
   const component=decodeUserComponent(await file.text(),file.size);
   if(m.projectIdentity!==identity||blocked())throw Error('Current project or tool changed. Add the component again.');
   // No project replacement. Add exactly the saved world placements and fresh
   // object IDs via the normal import factory; commit one scene-history token.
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
   message('Added '+component.name+' · '+ids.length+' independent parts at saved placements. Undo removes the complete assembly.');
  }catch(error){message('Add refused · '+error.message);}
  finally{reading=false;save.disabled=add.disabled=false;}
 });
}
if(typeof document!=='undefined')install();
