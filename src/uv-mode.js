// Materials dock entry (UV and PBR). Original UV and Edge controls remain the only action owners.
const bar=document.querySelector('#selectionModes');
const button=document.createElement('button');
button.id='uvModeBtn';button.type='button';button.title='Materials · UV editing and PBR';button.setAttribute('aria-label','Materials');button.setAttribute('aria-pressed','false');
button.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="2" fill="none" stroke="currentColor" stroke-width="1.7"/><path d="M3 11h18M11 3v18M11 11l10 10" fill="none" stroke="currentColor" stroke-width="1.7"/></svg><span class="mode-label">Materials</span>';
bar?.append(button);
let active=false,previousMode='object',previousEdges=null,previousFaces=null;
function sync(){button.setAttribute('aria-pressed',String(active));button.classList.toggle('active',active);bar?.classList.toggle('uv-mode-active',active);}
function restorePreviousMode(){
 if(previousMode!=='object')document.querySelector(`#selectionModes button[data-mode="${previousMode}"]`)?.click();
 const saved=previousEdges;previousEdges=null;previousFaces=null;
 const mesh=globalThis.__boxlabBridgeState?.mesh;
 if(saved&&globalThis.__boxlabSelectionBridge?.mode?.()==='edge'&&mesh?.vertices?.length===saved.vertices&&JSON.stringify(mesh.faces)===saved.faces){
  const count=mesh.edges().length;
  globalThis.__boxlabSelectionBridge.set?.('edge',saved.indices.filter(i=>Number.isInteger(i)&&i>=0&&i<count));
 }
}
function leave({restoreMode=true}={}){if(!active)return;active=false;sync();globalThis.__boxlabMeshHealth?.close?.();if(restoreMode)restorePreviousMode();else previousEdges=previousFaces=null;}
function enter(){
 const mode=document.querySelector('#selectionModes button[data-mode].active')?.dataset.mode||'object';
 const manager=globalThis.__boxlabObjectManager,object=manager?.objects?.find(o=>o.id===manager.activeId);
 if(!object||object.locked||object.kind==='reference')return;
 previousMode=mode;
 const mesh=globalThis.__boxlabBridgeState?.mesh,indices=globalThis.__boxlabSelectionBridge?.indices?.()||[];
 previousEdges=mode==='edge'&&mesh&&indices.length?{indices:[...indices],vertices:mesh.vertices.length,faces:JSON.stringify(mesh.faces)}:null;
 previousFaces=mode==='face'&&mesh&&indices.length?{id:object.id,indices:[...new Set(indices)].filter(i=>Number.isInteger(i)&&i>=0&&i<mesh.faces.length),vertices:mesh.vertices.length,faces:JSON.stringify(mesh.faces)}:null;
 document.querySelector('#selectionModes button[data-mode="object"]')?.click();
 document.querySelector('#uvToolsBtn')?.click();
 if(globalThis.__boxlabToolSession?.current?.()?.id!=='uv-tools'){previousEdges=previousFaces=null;return;}
 active=true;sync();
}
button.addEventListener('click',()=>active?leave():enter());
document.querySelectorAll('#selectionModes button[data-mode]').forEach(b=>b.addEventListener('click',()=>{if(active)leave({restoreMode:false});}));
window.addEventListener('boxlab-tool-session-change',event=>{if(active&&event.detail?.id==='uv-tools'&&!event.detail.active){active=false;sync();if(document.querySelector('#selectionModes button[data-mode].active')?.dataset.mode==='object')restorePreviousMode();else previousEdges=previousFaces=null;}});
const style=document.createElement('style');style.textContent=`#selectionModes.uv-mode-active [data-mode].active{background:rgba(30,34,42,.92);color:#eef1f7}#selectionModes #uvModeBtn[aria-pressed=true]{background:#eef1f7;color:#15171b}`;
document.head.append(style);
// Captured Face selection is a read-only material target, never a second
// selection or gesture owner. Reject stale/reordered topology or other objects.
function selectedFacesFor(object,mesh){
 const p=previousFaces;if(!p||object?.id!==p.id||mesh?.vertices?.length!==p.vertices||JSON.stringify(mesh.faces)!==p.faces)return [];
 return [...p.indices];
}
globalThis.__boxlabUVMode={get active(){return active;},enter,leave,selectedFacesFor};
