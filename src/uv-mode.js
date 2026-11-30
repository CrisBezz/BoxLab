// UV dock entry. Original UV and Edge controls remain the only action owners.
const bar=document.querySelector('#selectionModes');
const button=document.createElement('button');
button.id='uvModeBtn';button.type='button';button.title='UV tools';button.setAttribute('aria-label','UV tools');button.setAttribute('aria-pressed','false');
button.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="2" fill="none" stroke="currentColor" stroke-width="1.7"/><path d="M3 11h18M11 3v18M11 11l10 10" fill="none" stroke="currentColor" stroke-width="1.7"/></svg><span class="mode-label">UV</span>';
bar?.append(button);
let active=false,previousMode='object';
function sync(){button.setAttribute('aria-pressed',String(active));button.classList.toggle('active',active);bar?.classList.toggle('uv-mode-active',active);}
function leave({restoreMode=true}={}){if(!active)return;active=false;sync();globalThis.__boxlabMeshHealth?.close?.();if(restoreMode&&previousMode!=='object')document.querySelector(`#selectionModes button[data-mode="${previousMode}"]`)?.click();}
function enter(){
 const mode=document.querySelector('#selectionModes button[data-mode].active')?.dataset.mode||'object';
 if(mode==='edge'){
  const seam=document.querySelector('#markUVSeamsBtn');
  seam?.scrollIntoView?.({block:'nearest',behavior:'smooth'});
  seam?.focus?.({preventScroll:true});
  return;
 }
 const manager=globalThis.__boxlabObjectManager,object=manager?.objects?.find(o=>o.id===manager.activeId);
 if(!object||object.locked||object.kind==='reference')return;
 previousMode=mode;
 document.querySelector('#selectionModes button[data-mode="object"]')?.click();
 document.querySelector('#uvToolsBtn')?.click();
 if(globalThis.__boxlabToolSession?.current?.()?.id!=='uv-tools')return;
 active=true;sync();
}
button.addEventListener('click',()=>active?leave():enter());
document.querySelectorAll('#selectionModes button[data-mode]').forEach(b=>b.addEventListener('click',()=>{if(active)leave({restoreMode:false});}));
window.addEventListener('boxlab-tool-session-change',event=>{if(active&&event.detail?.id==='uv-tools'&&!event.detail.active){active=false;sync();if(previousMode!=='object'&&document.querySelector('#selectionModes button[data-mode].active')?.dataset.mode==='object')document.querySelector(`#selectionModes button[data-mode="${previousMode}"]`)?.click();}});
const style=document.createElement('style');style.textContent=`#selectionModes.uv-mode-active [data-mode].active{background:rgba(30,34,42,.92);color:#eef1f7}#selectionModes #uvModeBtn[aria-pressed=true]{background:#eef1f7;color:#15171b}`;
document.head.append(style);
globalThis.__boxlabUVMode={get active(){return active;},enter,leave};
