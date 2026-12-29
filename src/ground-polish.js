import {projectUnit,displayLength,lengthUnitLabel} from './project-units.js?v=0.36.18.1470';
import {fitViewportGrid,viewportGridIntervals} from './viewport-grid.js?v=0.36.18.1470';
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
  grid.position.copy(original.position);grid.quaternion.copy(original.quaternion);
  if(!camera?.isOrthographicCamera&&viewFloor)fitViewportGrid(grid,viewFloor);
  if(camera?.isOrthographicCamera){
    camera.updateMatrixWorld();
    const e=camera.matrixWorld.elements,x=Math.abs(e[8]),y=Math.abs(e[9]),z=Math.abs(e[10]);
    if(x>y&&x>z){grid.rotation.set(0,0,Math.PI/2);grid.position.set(0,0,0);}
    else if(z>y){grid.rotation.set(Math.PI/2,0,0);grid.position.set(0,0,0);}
  }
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
  return `minor ${displayLength(viewportGridIntervals.minor,unit)} ${lengthUnitLabel(unit)} · major ${displayLength(viewportGridIntervals.major,unit)} ${lengthUnitLabel(unit)}`;
}
function syncButton(){
  const button=document.querySelector('#floorToggleBtn');if(!button)return;
  if(!button.dataset.groundBound){button.dataset.groundBound='true';button.addEventListener('click',event=>{event.preventDefault();event.stopPropagation();cycle();if(ground==='grid'){const status=document.querySelector('#selectionStatus');if(status)status.textContent='Grid · '+gridSizeDescription()+' · visual reference only';}});}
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
window.addEventListener('boxlab-project-unit-change',syncButton);
[0,120,500,1200].forEach(delay=>setTimeout(apply,delay));

syncButton();
globalThis.__boxlabGroundPolish={version:VERSION,apply,syncFloor(floor){viewFloor=floor;syncGridCamera();},get ground(){return ground;},setGround,cycle};
