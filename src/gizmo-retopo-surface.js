import {beginRetopoSurfaceSlide} from './retopo-surface.js?v=0.36.18.1330';

// Only the linked, visible retopo reference can drive the centre-puck gesture.
// This setting is not saved into a project and does not arm a canvas tool.
const armed=new WeakMap();
const activeEdit=()=>globalThis.__boxlabObjectManager?.activeObject?.();
const componentMode=()=>['edge','face'].includes(globalThis.__boxlabSelectionBridge?.mode?.());
const nativeBase=o=>!!o?.mesh&&!o.sourceId&&!o.instanceMatrix&&!o.settings?.subd&&
  !Object.values(o.settings?.mirror||{}).some(Boolean)&&!o.curveProfile&&!o.arrayRecipe&&!o.booleanRecipe;
const say=text=>{const status=document.querySelector('#selectionStatus');if(status)status.textContent=text;};
function context(){
  const m=globalThis.__boxlabObjectManager,edit=m?.activeObject?.(),mesh=globalThis.__boxlabBridgeState?.mesh;
  const ref=m?.getObject?.(edit?.retopoReferenceId);
  if(!componentMode()||!globalThis.__boxlabSelectionBridge?.indices?.().length||globalThis.__boxlabRetopo?.active||
    globalThis.__boxlabObjectSelection?.multi||!nativeBase(edit)||!nativeBase(ref)||edit===ref||!mesh||
    edit.kind==='reference'||edit.locked||edit.visible===false||ref.visible===false||m.soloId&&m.soloId!==ref.id||
    mesh.uvs||mesh.faceUVs||mesh.uvLayers||mesh.materialSlots||edit.textures||edit.materials||
    edit.colourPaint||edit.roughnessPaint||edit.metalnessPaint||edit.opacityPaint||edit.normalPaint)return null;
  return {edit,ref,mesh};
}
function enabled(){return componentMode()&&armed.has(activeEdit());}
globalThis.__boxlabRetopoSurfaceMove={
  available:()=>enabled()||!!context(),enabled,
  toggle(){
    const edit=activeEdit();
    if(enabled())armed.delete(edit);
    else {const c=context();if(!c)return;armed.set(c.edit,c.ref);}
    globalThis.__boxlabTotalGizmo?.resetTransient?.({hideFloat:true});
    say(enabled()?'Follow Reference on · drag the centre puck':'Follow Reference off · normal Move');
  },
  begin(mesh,ids,camera,rect){
    if(!enabled())return null;
    const c=context();
    if(!c||mesh!==c.mesh||armed.get(c.edit)!==c.ref){
      const reason='Show the linked Base reference or turn Follow Reference off';
      say('Follow Reference · '+reason);return {reason};
    }
    const reference=c.ref.mesh,slide=beginRetopoSurfaceSlide(mesh,reference,ids,camera,rect);
    if(slide.reason){say('Follow Reference · '+slide.reason);return slide;}
    return {...slide,valid:()=>{
      const now=context();
      return !!now&&armed.get(now.edit)===now.ref&&now.mesh===mesh&&now.ref.mesh===reference;
    }};
  }
};
