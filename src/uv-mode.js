// Dedicated UV workspace entry. Existing mesh-health UV controls own every action.
const bar=document.querySelector('#selectionModes');
const viewport=document.querySelector('#viewportWrap');
const button=document.createElement('button');
button.id='uvModeBtn';button.type='button';button.title='UV mode';button.setAttribute('aria-label','UV mode');button.setAttribute('aria-pressed','false');
button.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="2" fill="none" stroke="currentColor" stroke-width="1.7"/><path d="M3 11h18M11 3v18M11 11l10 10" fill="none" stroke="currentColor" stroke-width="1.7"/></svg><span class="mode-label">UV</span>';
bar?.append(button);
const radial=document.createElement('div');radial.id='uvModeRadial';radial.hidden=true;radial.setAttribute('role','group');radial.setAttribute('aria-label','UV tools');
const actions=[['Editor','#meshHealthUVOpen'],['Auto atlas','#meshHealthUVCoplanarAtlas'],['Face atlas','#meshHealthUVFaceAtlas'],['Box','#meshHealthUVBox'],['Cylinder','#meshHealthUVCylinder'],['Sphere','#meshHealthUVSphere'],['Torus','#meshHealthUVTorus'],['Planar XY','#meshHealthUVPlanarXY'],['Planar XZ','#meshHealthUVPlanarXZ'],['Planar YZ','#meshHealthUVPlanarYZ'],['Facegroup','#uvRefineFacegroupBtn']];
const seamActions=[['Mark Seams','#markUVSeamsBtn'],['Clear Seams','#clearUVSeamsBtn'],['Cut UVs','#cutUVEdgesBtn'],['Stitch UVs','#stitchUVEdgeBtn']];
radial.innerHTML='<button type="button" class="uv-mode-centre" data-uv-exit="true" title="Close UV mode">Done</button>'+actions.map(([label,selector],index)=>`<button type="button" data-uv-scope="object" data-uv-target="${selector}" style="--angle:${index*360/actions.length}deg" title="${label}">${label}</button>`).join('')+seamActions.map(([label,selector],index)=>`<button type="button" data-uv-scope="edge" data-uv-target="${selector}" style="--angle:${index*90}deg" title="${label}">${label}</button>`).join('');
viewport?.append(radial);
let active=false,previousMode='object',scope='object';
function hide(){radial.hidden=true;}
function show(){for(const item of radial.querySelectorAll('[data-uv-scope]'))item.hidden=item.dataset.uvScope!==scope;radial.hidden=false;}
function sync(){button.setAttribute('aria-pressed',String(active));button.classList.toggle('active',active);bar?.classList.toggle('uv-mode-active',active);}
function leave({restoreMode=true}={}){if(!active)return;active=false;hide();sync();globalThis.__boxlabMeshHealth?.close?.();if(restoreMode&&previousMode!=='object')document.querySelector(`#selectionModes button[data-mode="${previousMode}"]`)?.click();}
function enter(){scope=document.querySelector('#selectionModes button[data-mode].active')?.dataset.mode==='edge'?'edge':'object';if(scope==='edge'){previousMode='edge';active=true;sync();show();return;}const object=globalThis.__boxlabObjectManager?.objects?.find(o=>o.id===globalThis.__boxlabObjectManager?.activeId);if(!object||object.locked||object.kind==='reference')return;previousMode=document.querySelector('#selectionModes button[data-mode].active')?.dataset.mode||'object';document.querySelector('#selectionModes button[data-mode="object"]')?.click();document.querySelector('#uvToolsBtn')?.click();if(globalThis.__boxlabToolSession?.current?.()?.id!=='uv-tools')return;active=true;sync();show();}
button.addEventListener('click',()=>{if(active){if(radial.hidden)show();else hide();}else enter();});
radial.addEventListener('click',event=>{if(event.target.closest('[data-uv-exit]')){leave();return;}const action=event.target.closest('button[data-uv-target]');if(!action)return;const target=document.querySelector(action.dataset.uvTarget);if(!target||target.disabled)return;target.click();hide();});
button.addEventListener('pointerdown',event=>event.stopPropagation(),true);
document.querySelectorAll('#selectionModes button[data-mode]').forEach(b=>b.addEventListener('click',()=>{if(active)leave({restoreMode:false});}));
window.addEventListener('boxlab-tool-session-change',event=>{if(active&&event.detail?.id==='uv-tools'&&!event.detail.active){active=false;hide();sync();if(previousMode!=='object'&&document.querySelector('#selectionModes button[data-mode].active')?.dataset.mode==='object')document.querySelector(`#selectionModes button[data-mode="${previousMode}"]`)?.click();}});
window.addEventListener('pointerdown',event=>{if(!radial.hidden&&!event.target.closest?.('#uvModeRadial,#uvModeBtn'))hide();},true);
const style=document.createElement('style');style.textContent=`
#selectionModes.uv-mode-active [data-mode].active{background:rgba(30,34,42,.92);color:#eef1f7}
#selectionModes #uvModeBtn[aria-pressed=true]{background:#eef1f7;color:#15171b}
#uvModeRadial[hidden],#uvModeRadial button[hidden]{display:none!important}
#uvModeRadial{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);width:360px;height:360px;z-index:140;pointer-events:none}
#uvModeRadial .uv-mode-centre{pointer-events:auto;position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);width:72px;height:72px;border-radius:50%;display:grid;place-items:center;background:#eef1f7;color:#15171b;font-weight:750;box-shadow:0 0 0 5px #12151bcc}
#uvModeRadial button{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%) rotate(var(--angle)) translateY(-138px) rotate(calc(-1 * var(--angle)));width:74px;min-height:48px;padding:4px;font-size:11px;line-height:1.1;pointer-events:auto;box-shadow:0 3px 12px #000a}
@media(max-width:650px){#uvModeRadial{transform:translate(-50%,-50%) scale(.8)}}`;
document.head.append(style);
globalThis.__boxlabUVMode={get active(){return active;},enter,leave};
