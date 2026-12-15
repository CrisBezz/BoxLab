import {matchingSelectedFacegroup} from './selection-facegroup.js?v=0.36.18.1302';
import {assignSelectedFacegroup} from './facegroup-authoring.js?v=0.36.18.995';
const signature=mesh=>JSON.stringify([mesh?.vertices,mesh?.faces,mesh?.faceGroups]);
// The existing selection-brush event owner supplies hits and pointer completion.
export function createFacegroupStroke({context,notify=()=>{},onPickState=()=>{},onPreview=()=>{}}){
 let name=null,armed=false,stroke=null,selecting=false,pick=null;
 const say=message=>notify(`Facegroups · ${message}`);
 function cancel(){if(!stroke)return false;stroke.controls.enabled=stroke.enabled;stroke=null;onPreview();say('stroke cancelled');return true;}
 function arm(value){cancel();stopPick();const text=value===null?null:String(value??'').trim();if(text!==null&&(!text||text.length>64||/[\x00-\x1f\x7f]/.test(text))){armed=false;name=null;say('use a group name of 1–64 characters');return false;}name=text;armed=true;say(name===null?'Pencil erases group colour live':`Pencil paints ${name} live`);return true;}
 function stopPick(){pick=null;if(selecting){selecting=false;onPickState();}}
 function stop(){cancel();stopPick();armed=false;name=null;}
 function togglePick(){
  const next=!selecting;stop();
  if(next){selecting=true;onPickState();say('tap a painted face to select its whole group');}
 }
 function pickContext(c){
  const o=c.manager?.objects?.find(o=>o.id===c.manager.activeId);
  return selecting&&c.look==='facegroups'&&c.selection?.mode?.()==='face'&&
    c.mesh?.faces?.length&&o&&!o.locked&&o.kind!=='reference'&&!c.session?.isActive?.();
 }
 function beginPick(event,index){
  pick=null;
  const c=context();
  if(!event.isPrimary||event.button>0||!pickContext(c)||!Number.isInteger(index)||!c.mesh.faces[index])return;
  const group=c.mesh.faceGroups?.[index]??null;
  pick={id:event.pointerId,x:event.clientX,y:event.clientY,mesh:c.mesh,objectId:c.manager.activeId,group};
 }
 function trackPick(event){
  if(pick?.id===event.pointerId&&Math.hypot(event.clientX-pick.x,event.clientY-pick.y)>6)pick=null;
 }
 function cancelPick(pointerId){
  if(pointerId===undefined||pick?.id===pointerId)pick=null;
 }
 function finishPick(event,index){
  if(pick?.id!==event.pointerId)return;
  trackPick(event);const seed=pick;pick=null;
  const c=context();
  if(!seed||event.type!=='pointerup'||!pickContext(c)||seed.mesh!==c.mesh||seed.objectId!==c.manager.activeId||
     !Number.isInteger(index)||!c.mesh.faces[index]||(c.mesh.faceGroups?.[index]??null)!==seed.group)return;
  const result=matchingSelectedFacegroup(c.mesh,{mode:()=> 'face',indices:()=>[index]});
  if(!result.ok){say('tap a painted face; selection unchanged');return;}
  c.selection.set?.('face',result.indices,index);
  stopPick();say(`${result.name} · ${result.indices.length} faces selected`);
 }
 function begin(pointerId,index){
  const c=context(),o=c.manager?.objects?.find(o=>o.id===c.manager.activeId);
  if(!armed||stroke||c.selection?.mode?.()!=='face'||c.look!=='facegroups'||c.session?.isActive?.()||!c.controls||!c.mesh?.clone||!o||o.locked||o.sourceId||o.kind==='reference'||o.arrayRecipe||o.booleanRecipe||o.curveProfile||!c.history?.capture||!c.history?.checkpointSnapshot||!c.manager?.replaceActiveMesh)return false;
  if(!Number.isInteger(index)||index<0||index>=c.mesh.faces.length)return false;
  stroke={pointerId,objectId:o.id,mesh:c.mesh,signature:signature(c.mesh),ids:new Set([index]),controls:c.controls,enabled:c.controls.enabled};c.controls.enabled=false;onPreview();say('1 face · lift to keep');return true;
 }
 function add(pointerId,index){
  if(stroke?.pointerId!==pointerId)return false;
  if(Number.isInteger(index)&&index>=0&&index<stroke.mesh.faces.length&&!stroke.ids.has(index)){
   stroke.ids.add(index);onPreview();say(`${stroke.ids.size} faces · lift to keep`);
  }
  return true;
 }
 // A render-only projection. Do not alter stored labels, export, or undo until lift.
 function previewMesh(mesh,objectId){
  if(!stroke||stroke.mesh!==mesh||stroke.objectId!==objectId)return mesh;
  const faceGroups=mesh.faces.map((_,i)=>stroke.ids.has(i)?name:mesh.faceGroups?.[i]??null);
  const preview=Object.create(mesh);preview.faceGroups=faceGroups;return preview;
 }
 function finish(pointerId){
  if(stroke?.pointerId!==pointerId)return false;
  const current=stroke;stroke=null;current.controls.enabled=current.enabled;onPreview();
  const c=context();
  if(c.manager?.activeId!==current.objectId||c.mesh!==current.mesh||signature(c.mesh)!==current.signature||c.look!=='facegroups'||c.selection?.mode?.()!=='face'){say('context changed · stroke discarded');return true;}
  const result=assignSelectedFacegroup({...c,name,selection:{mode:()=> 'face',indices:()=>[...current.ids]}});
  say(result.ok?(result.changed?(name===null?`${result.count} faces cleared`:`${result.count} faces assigned to ${name}`):'no change needed'):result.reason);return true;
 }
 return {arm,stop,cancel,begin,add,finish,previewMesh,togglePick,beginPick,trackPick,cancelPick,finishPick,get selecting(){return selecting;},get pickPointerId(){return pick?.id??null;},get armed(){return armed;},get group(){return name;},get pointerId(){return stroke?.pointerId??null;}};
}
