import {projectUnit,setProjectUnit,displayLength,sceneLength,lengthUnitLabel,projectGrid,setProjectGrid} from './project-units.js?v=0.36.18.1478';
import {fitViewportGrid,setViewportGridSpacing} from './viewport-grid.js?v=0.36.18.1478';
// BoxLab v0.36.18.188 — viewport ground/grid presentation polish.
// Visual only: floor/grid/off preference; Clean View still hides grid and axes.
const VERSION='0.36.18.188';
let clean=false;
let mode='studio';
let ground='plane';
const gridTransforms=new WeakMap();
let viewGrid=null,viewControls=null,viewFloor=null;
function syncGridCamera(){
  const grid=viewGrid,camera=bridge()?.camera;if(!grid)return;
  const original=gridTransforms.get(grid);if(!original)return;
  const oldStep=grid.geometry?.userData?.minor;
  grid.position.copy(original.position);grid.quaternion.copy(original.quaternion);
  if(!camera?.isOrthographicCamera&&viewFloor)fitViewportGrid(grid,viewFloor,projectGrid().step);
  else setViewportGridSpacing(grid,projectGrid().step);
  if(camera?.isOrthographicCamera){
    camera.updateMatrixWorld();
    const e=camera.matrixWorld.elements,x=Math.abs(e[8]),y=Math.abs(e[9]),z=Math.abs(e[10]);
    if(x>y&&x>z){grid.rotation.set(0,0,Math.PI/2);grid.position.set(0,0,0);}
    else if(z>y){grid.rotation.set(Math.PI/2,0,0);grid.position.set(0,0,0);}
  }
  if(oldStep!==grid.geometry?.userData?.minor){syncButton();syncPrecisionUI();}
}
function bindGridCamera(grid){
  if(!gridTransforms.has(grid))gridTransforms.set(grid,{position:grid.position.clone(),quaternion:grid.quaternion.clone()});
  viewGrid=grid;
  const controls=bridge()?.controls;
  if(controls!==viewControls){viewControls?.removeEventListener?.('change',syncGridCamera);viewControls=controls;viewControls?.addEventListener?.('change',syncGridCamera);}
  syncGridCamera();
}
const groundIcons={
  plane:'<path d="M3 13 12 5 21 13 12 21Z" fill="#cbd0d8"/>',
  grid:'<path d="M3 13 12 5 21 13 12 21Z"/><path d="m6 10.3 9 8m-6-10.6 9 8m-3-8-9 8m12-5.4-9 8"/>',
  off:'<path d="M3 13 12 5 21 13 12 21Z"/>'
};

function gridSizeDescription(){
  const unit=projectUnit();
  const step=projectGrid().step,shown=viewGrid?.geometry?.userData?.minor??step;
  const format=n=>Number(displayLength(n,unit).toPrecision(12));
  return `minor ${format(step)} ${lengthUnitLabel(unit)} · major ${format(step*10)} ${lengthUnitLabel(unit)}`+(shown>step?` · display every ${Math.round(shown/step)} cells`:'');
}
function syncButton(){
  const button=document.querySelector('#floorToggleBtn');if(!button)return;
  if(!button.dataset.groundBound){button.dataset.groundBound='true';button.addEventListener('click',event=>{event.preventDefault();event.stopPropagation();cycle();if(ground==='grid'){const status=document.querySelector('#selectionStatus');if(status)status.textContent='Grid · '+gridSizeDescription()+(projectGrid().snap?' · axis Move snap ON':' · visual reference only');}});}
  if(button.dataset.floorState!==ground){
    button.dataset.floorState=ground;
    button.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true">'+groundIcons[ground]+'</svg>';
  }
  const label={plane:'Floor: Plane — show grid',grid:'Floor: Grid — turn off · '+gridSizeDescription(),off:'Floor: Off — show plane'}[ground];
  button.title=label;button.setAttribute('aria-label',label);
}
function setGround(next){
  if(!Object.hasOwn(groundIcons,next))return ground;
  ground=next;apply();return ground;
}
function cycle(){return setGround({plane:'grid',grid:'off',off:'plane'}[ground]);}

function bridge(){return globalThis.__boxlabBridgeState||null;}
function materials(object){return Array.isArray(object?.material)?object.material:[object?.material].filter(Boolean);}
function setOpacity(object,opacity){
  for(const material of materials(object)){
    material.transparent=true;
    material.opacity=opacity;
    material.depthWrite=false;
    material.needsUpdate=true;
  }
}
function helpers(){
  const scene=bridge()?.scene;
  if(!scene)return{};
  let grid=null,axes=null,floor=null,contact=null;
  scene.traverse(object=>{
    if(!grid&&object?.type==='GridHelper')grid=object;
    if(!axes&&object?.type==='AxesHelper')axes=object;
    if(object?.userData?.boxlabStudioFloor)floor=object;
    if(object?.userData?.boxlabStudioPolish)contact=object;
  });
  return{grid,axes,floor,contact};
}
function apply(){
  syncButton();
  const {grid,axes,floor,contact}=helpers();
  if(!grid&&!axes&&!floor&&!contact)return false;
  const cleanNow=globalThis.__boxlabCleanView?.enabled??clean;
  if(grid){
    viewFloor=floor||viewFloor;
    bindGridCamera(grid);
    grid.visible=ground==='grid'&&!cleanNow;
    if(grid.visible)setOpacity(grid,mode==='studio'?.5:.65);
  }
  if(floor)floor.visible=ground==='plane';
  if(contact)contact.visible=ground==='plane'&&mode==='studio';
  if(axes){
    axes.visible=!cleanNow;
    if(!cleanNow)setOpacity(axes,mode==='studio'?.72:.9);
  }
  return true;
}
function schedule(){requestAnimationFrame(apply);}

document.addEventListener('boxlab-clean-view-change',event=>{clean=!!event.detail?.enabled;schedule();});
document.addEventListener('boxlab-render-mode-change',event=>{mode=event.detail?.mode||mode;schedule();});
window.addEventListener('boxlab-bridge-state',schedule);
function syncPrecisionUI(){
 const el=document.querySelector('#projectGridControls');if(!el)return;
 const current=projectGrid(),unit=projectUnit();
 el.querySelector('[data-grid-unit]').value=unit;
 el.querySelector('[data-grid-step]').value=Number(displayLength(current.step,unit).toPrecision(12));
 el.querySelector('[data-grid-step]').min=displayLength(.001,unit);
 el.querySelector('[data-grid-step]').max=displayLength(100,unit);
 el.querySelector('[data-grid-step]').setAttribute('aria-label','Grid spacing ('+lengthUnitLabel(unit)+')');
 el.querySelector('[data-grid-snap]').checked=current.snap;
 el.querySelector('[data-grid-description]').textContent=gridSizeDescription();
}
function mountPrecisionUI(){
 const host=document.querySelector('#viewModesScroll');if(!host||document.querySelector('#projectGridControls'))return;
 const el=document.createElement('div');el.id='projectGridControls';el.className='viewport-menu-section';
 el.innerHTML='<div class="viewport-menu-label">Grid precision</div><label class="toggle-row">Units <select data-grid-unit aria-label="Project length unit"><option value="model">Model units</option><option value="mm">mm</option><option value="cm">cm</option><option value="m">m</option></select></label><label class="toggle-row">Cell spacing <input type="number" step="any" inputmode="decimal" data-grid-step style="width:120px;min-height:34px"></label><label class="toggle-row"><span>Snap axis Move to increments</span><input type="checkbox" data-grid-snap></label><p data-grid-description style="font-size:11px;margin:4px 0"></p><small style="font-size:11px">Single object / component axis handles only. Exact entry, free/plane moves and Multi retain their original behavior.</small>';
 host.append(el);syncPrecisionUI();
 el.querySelector('[data-grid-unit]').addEventListener('change',e=>setProjectUnit(e.target.value));
 const field=el.querySelector('[data-grid-step]');
 field.addEventListener('change',()=>{const value=sceneLength(Number(field.value));try{setProjectGrid({...projectGrid(),step:value});}catch{syncPrecisionUI();const status=document.querySelector('#selectionStatus');if(status)status.textContent='Grid spacing outside supported range';}});
 field.addEventListener('keydown',e=>{if(e.key==='Enter'){field.blur();}});
 el.querySelector('[data-grid-snap]').addEventListener('change',e=>setProjectGrid({...projectGrid(),snap:e.target.checked}));
}
window.addEventListener('boxlab-project-unit-change',()=>{syncButton();syncPrecisionUI();});
window.addEventListener('boxlab-project-grid-change',()=>{apply();syncButton();syncPrecisionUI();});
[0,120,500].forEach(delay=>setTimeout(mountPrecisionUI,delay));
[0,120,500,1200].forEach(delay=>setTimeout(apply,delay));

syncButton();
globalThis.__boxlabGroundPolish={version:VERSION,apply,syncFloor(floor){viewFloor=floor;syncGridCamera();},get ground(){return ground;},setGround,cycle};
