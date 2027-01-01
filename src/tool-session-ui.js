import { placeToolSessionPanel } from './tool-session-panel-position.js?v=0.36.18.963';
const drawer=document.querySelector('#editDrawer');
const contentRoot=drawer?.querySelector(':scope > .drawer-content')||drawer?.querySelector('.drawer-content');
const summary=drawer?.querySelector(':scope > summary')||drawer?.querySelector('summary');

const host=document.createElement('div');
host.id='boxlabToolSessionHost';
host.className='boxlab-tool-session-host';
host.hidden=true;
contentRoot?.prepend(host);

const style=document.createElement('style');
style.id='boxlabToolSessionStyle';
style.textContent=`
#editDrawer[data-tool-session-active="true"]>.drawer-content>:not(#boxlabToolSessionHost){display:none!important}
#boxlabToolSessionHost[hidden]{display:none!important}
#boxlabToolSessionHost[popover]{color:inherit}
#boxlabToolSessionHost[popover]::backdrop{background:transparent;pointer-events:none}
#boxlabToolSessionHost{display:block!important}
#boxlabToolSessionHost[data-viewport-dock="true"]{width:310px;padding:12px;border-radius:12px;background:rgba(22,25,31,.96);border:1px solid rgba(255,255,255,.2);box-shadow:0 8px 28px #0005;pointer-events:auto}
#boxlabToolSessionHost[data-viewport-dock="true"] .outliner-actions{display:grid;gap:5px}
#boxlabToolSessionHost[data-viewport-dock="true"] button{min-height:34px}
#boxlabToolSessionHost[data-viewport-dock="true"] .range-row{display:grid;grid-template-columns:70px 1fr 42px;gap:5px;align-items:center}
.boxlab-tool-session-shell[hidden]{display:none!important}
.boxlab-tool-session-shell{display:flex;flex-direction:column;gap:7px}
.boxlab-tool-session-title{display:flex;align-items:center;justify-content:space-between;gap:8px;font-size:12px;font-weight:700;letter-spacing:.4px;text-transform:uppercase;padding:1px 1px 3px}
.boxlab-tool-session-subtitle{font-size:10px;font-weight:400;opacity:.58;text-transform:none;letter-spacing:0}
.boxlab-tool-session-tabs{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:4px}
.boxlab-tool-session-tabs button{min-height:34px;font-size:11px;padding:5px 4px}
.boxlab-tool-session-tabs button.active{box-shadow:inset 0 0 0 1px rgba(115,183,255,.75);background:rgba(74,134,205,.2)}
.boxlab-tool-session-panel[hidden]{display:none!important}
.boxlab-tool-session-panel{display:flex;flex-direction:column;gap:6px}
.boxlab-tool-session-panel .outliner-actions{margin:0}
.boxlab-tool-session-section{font-size:9.5px;opacity:.58;text-transform:uppercase;letter-spacing:.45px;margin-top:2px}
.boxlab-tool-session-primary{min-height:36px;font-weight:650}
#precisionVertexSlideRow,#precisionVertexSlideReadout,#precisionVertexBevelRow,#precisionVertexBevelRow + div,.vertex-bevel-options{display:none!important}
.mode-tools[data-mode-tools="vertex"]:has(#vertexSlideBtn.active) #precisionVertexSlideRow{display:grid!important}
.mode-tools[data-mode-tools="vertex"]:has(#vertexSlideBtn.active) #precisionVertexSlideReadout{display:block!important}
.mode-tools[data-mode-tools="vertex"]:has(#vertexBevelBtn.active) #precisionVertexBevelRow{display:grid!important}
.mode-tools[data-mode-tools="vertex"]:has(#vertexBevelBtn.active) #precisionVertexBevelRow + div{display:block!important}
.mode-tools[data-mode-tools="vertex"]:has(#vertexBevelBtn.active) .vertex-bevel-options{display:grid!important}

.mode-tools[data-mode-tools="edge"] .loop-cut-option,
.mode-tools[data-mode-tools="edge"] .loop-slide-option,
.mode-tools[data-mode-tools="edge"] .bevel-option > .range-row,
.mode-tools[data-mode-tools="edge"] .crease-options,
.mode-tools[data-mode-tools="edge"] #precisionEdgeBevelRow,
.mode-tools[data-mode-tools="edge"] #precisionEdgeBevelRow + div,
.mode-tools[data-mode-tools="edge"] #precisionEdgeSlideRow,
.mode-tools[data-mode-tools="edge"] #precisionEdgeSlideReadout,
.mode-tools[data-mode-tools="edge"] #precisionOffsetLoopRow,
.mode-tools[data-mode-tools="edge"] #precisionOffsetLoopReadout,
.mode-tools[data-mode-tools="edge"] .offset-option{display:none!important}
.mode-tools[data-mode-tools="edge"]:has(#loopCutBtn.active) .loop-cut-option,
.mode-tools[data-mode-tools="edge"]:has(#loopCutBtn.active) .loop-slide-option{display:grid!important}
.mode-tools[data-mode-tools="edge"]:has(#bevelBtn.active) .bevel-option > .range-row{display:grid!important}
.mode-tools[data-mode-tools="edge"]:has(#bevelBtn.active) #precisionEdgeBevelRow{display:grid!important}
.mode-tools[data-mode-tools="edge"]:has(#bevelBtn.active) #precisionEdgeBevelRow + div{display:block!important}
.mode-tools[data-mode-tools="edge"]:has(#applyCreaseBtn.active) .crease-options{display:block!important}
.mode-tools[data-mode-tools="edge"]:has(#edgeSlideBtn.active) #precisionEdgeSlideRow{display:grid!important}
.mode-tools[data-mode-tools="edge"]:has(#edgeSlideBtn.active) #precisionEdgeSlideReadout{display:block!important}
.mode-tools[data-mode-tools="edge"]:has(#offsetLoopBtn.active) #precisionOffsetLoopRow{display:grid!important}
.mode-tools[data-mode-tools="edge"]:has(#offsetLoopBtn.active) #precisionOffsetLoopReadout{display:block!important}
.mode-tools[data-mode-tools="edge"]:has(#offsetLoopBtn.active) .offset-option{display:grid!important}

.mode-tools[data-mode-tools="face"] #precisionFaceRow,
.mode-tools[data-mode-tools="face"] #precisionFaceReadout,
.mode-tools[data-mode-tools="face"] #repeatFacePreviousRow{display:none!important}
.mode-tools[data-mode-tools="face"]:has(#extrudeBtn.active) #precisionFaceRow,
.mode-tools[data-mode-tools="face"]:has(#extrudeBtn.active) #precisionFaceReadout,
.mode-tools[data-mode-tools="face"]:has(#extrudeBtn.active) #repeatFacePreviousRow,
.mode-tools[data-mode-tools="face"]:has(#insetBtn.active) #precisionFaceRow,
.mode-tools[data-mode-tools="face"]:has(#insetBtn.active) #precisionFaceReadout,
.mode-tools[data-mode-tools="face"]:has(#insetBtn.active) #repeatFacePreviousRow{display:grid!important}
.mode-tools[data-mode-tools="face"]:has(#extrudeBtn.active) #precisionFaceReadout,
.mode-tools[data-mode-tools="face"]:has(#insetBtn.active) #precisionFaceReadout{display:block!important}

.mode-tools[data-mode-tools="edge"] .edge-compact-row{margin:2px 0!important;display:grid!important;grid-template-columns:repeat(3,minmax(0,1fr))!important;gap:4px!important}
.mode-tools[data-mode-tools="edge"] .edge-compact-row button{min-height:31px!important;padding:4px 4px!important;font-size:10px!important;line-height:1.1!important;white-space:normal!important}
.mode-tools[data-mode-tools="edge"] .edge-section-label{display:none!important}
.mode-tools[data-mode-tools="edge"] .crease-button-row{display:none!important}
.mode-tools[data-mode-tools="edge"] .edge-move-actions:empty,
.mode-tools[data-mode-tools="edge"] .sweep-selection-launch-row:empty,
.mode-tools[data-mode-tools="edge"] .outliner-actions:empty{display:none!important}

.mode-tools[data-mode-tools="face"] .face-compact-row{margin:2px 0!important;display:grid!important;grid-template-columns:repeat(3,minmax(0,1fr))!important;gap:4px!important}
.mode-tools[data-mode-tools="face"] .face-compact-row button{min-height:31px!important;padding:4px 4px!important;font-size:10px!important;line-height:1.1!important;white-space:normal!important}
.mode-tools[data-mode-tools="face"] .sweep-selection-launch-row:empty{display:none!important}
`;
document.head.appendChild(style);

function ensureEdgeCompactRow(edgeTools,id){
  let row=document.querySelector('#'+id);
  if(row)return row;
  row=document.createElement('div');
  row.id=id;
  row.className='outliner-actions edge-compact-row';
  row.style.gridTemplateColumns='repeat(3,minmax(0,1fr))';
  row.style.gap='4px';
  return row;
}
function installEdgeControlOrder(){
  const edgeTools=document.querySelector('.mode-tools[data-mode-tools="edge"]');
  const title=edgeTools?.querySelector(':scope > .panel-title');
  if(!edgeTools)return false;

  const row1=ensureEdgeCompactRow(edgeTools,'edgeCompactRow1');
  const row2=ensureEdgeCompactRow(edgeTools,'edgeCompactRow2');
  const row3=ensureEdgeCompactRow(edgeTools,'edgeCompactRow3');
  const row4=ensureEdgeCompactRow(edgeTools,'edgeCompactRow4');
  const row5=ensureEdgeCompactRow(edgeTools,'edgeCompactRow5');

  const loop=document.querySelector('#loopCutBtn');
  const bevel=document.querySelector('#bevelBtn');
  const crease=document.querySelector('#applyCreaseBtn');
  const split=document.querySelector('#faceSplitBtn');
  const extrude=document.querySelector('#edgeExtrudeBtn');
  const sweep=document.querySelector('.sweep-selection-launch[data-sweep-selection-mode="edge"]');
  const slide=document.querySelector('#edgeSlideBtn');
  const offset=document.querySelector('#offsetLoopBtn');
  const uncrease=document.querySelector('#clearCreaseBtn');
  const bridge=document.querySelector('#bridgeEdgesBtn');
  const fill=document.querySelector('#fillFaceBtn');
  const dissolveLoop=document.querySelector('#dissolveLoopBtn');
  const dissolveEdge=document.querySelector('#dissolveEdgeBtn');
  const del=document.querySelector('#deleteEdgeBtn');
  const circle=document.querySelector('#componentCircleBtn');

  for(const button of [loop,bevel,crease])moveButtonToRow(button,row1);
  for(const button of [split,extrude,sweep])moveButtonToRow(button,row2);
  for(const button of [slide,offset,uncrease])moveButtonToRow(button,row3);
  for(const button of [bridge,fill,dissolveLoop])moveButtonToRow(button,row4);
  for(const button of [dissolveEdge,del,circle])moveButtonToRow(button,row5);

  let cursor=title;
  for(const row of [row1,row2,row3,row4,row5]){
    if(!cursor)break;
    if(row.parentElement!==edgeTools||cursor.nextElementSibling!==row)cursor.insertAdjacentElement('afterend',row);
    cursor=row;
  }

  const loops=edgeTools.querySelector('.loop-cut-option');
  const bevelOptions=edgeTools.querySelector('.bevel-option');
  const loopSlide=edgeTools.querySelector('.loop-slide-option');
  const offsetOptions=edgeTools.querySelector('.offset-option');

  if(loops&&row1.nextElementSibling!==loops)row1.insertAdjacentElement('afterend',loops);
  if(loops&&loopSlide&&loops.nextElementSibling!==loopSlide)loops.insertAdjacentElement('afterend',loopSlide);
  const primaryOptionAnchor=loopSlide||loops||row1;
  if(bevelOptions&&primaryOptionAnchor.nextElementSibling!==bevelOptions)primaryOptionAnchor.insertAdjacentElement('afterend',bevelOptions);
  let actionAnchor=bevelOptions||primaryOptionAnchor;
  for(const row of [row2,row3]){
    if(actionAnchor.nextElementSibling!==row)actionAnchor.insertAdjacentElement('afterend',row);
    actionAnchor=row;
  }
  for(const node of [offsetOptions]){
    if(!node)continue;
    if(actionAnchor.nextElementSibling!==node)actionAnchor.insertAdjacentElement('afterend',node);
    actionAnchor=node;
  }
  for(const row of [row4,row5]){
    if(actionAnchor.nextElementSibling!==row)actionAnchor.insertAdjacentElement('afterend',row);
    actionAnchor=row;
  }

  return true;
}
[0,80,250,600,900,1200,1800,2200,2600].forEach(delay=>setTimeout(installEdgeControlOrder,delay));
window.addEventListener('boxlab-bridge-state',()=>queueMicrotask(installEdgeControlOrder));
document.querySelectorAll('#selectionModes button').forEach(button=>button.addEventListener('click',()=>queueMicrotask(installEdgeControlOrder)));
globalThis.__boxlabEdgeToolLayout={version:'0.36.18.515',sync:installEdgeControlOrder};

function ensureFaceCompactRow(faceTools,id){
  let row=document.querySelector('#'+id);
  if(row)return row;
  row=document.createElement('div');
  row.id=id;
  row.className='outliner-actions face-compact-row';
  row.style.gridTemplateColumns='repeat(3,minmax(0,1fr))';
  row.style.gap='4px';
  return row;
}
function moveButtonToRow(button,row){
  if(!button||!row)return false;
  if(button.parentElement!==row)row.appendChild(button);
  button.style.minWidth='0';
  button.style.width='100%';
  return true;
}
function installFaceControlOrder(){
  const faceTools=document.querySelector('.mode-tools[data-mode-tools="face"]');
  const title=faceTools?.querySelector(':scope > .panel-title');
  const primary=document.querySelector('#extrudeBtn')?.closest('.outliner-actions');
  const value=document.querySelector('#precisionFaceRow');
  const readout=document.querySelector('#precisionFaceReadout');
  const repeat=document.querySelector('#repeatFacePreviousRow');
  const sweep=document.querySelector('.sweep-selection-launch[data-sweep-selection-mode="face"]');
  const join=document.querySelector('#joinSelectedCoplanarFacesBtn');
  const extract=document.querySelector('#extractFacesBtn');
  const duplicate=document.querySelector('#duplicateFacesBtn');
  const bridge=document.querySelector('#bridgeFacesBtn');
  const del=document.querySelector('#deleteFaceBtn');
  const shell=document.querySelector('#shellFacesBtn');
  const poke=document.querySelector('#pokeFacesBtn');
  const circle=document.querySelector('#componentCircleBtn');
  const close=document.querySelector('#closeHolesBtn');
  const triangulate=document.querySelector('#triangulateFacesBtn');
  const flip=document.querySelector('#flipFacesBtn');
  const quadClean=document.querySelector('#quadPairCleanupBtn');
  const quadify=document.querySelector('#quadifyNgonsBtn');
  const inspect=document.querySelector('#faceInspectDrawer');
  const repair=document.querySelector('#faceRepairDrawer');
  const gate=document.querySelector('#topologyValidityGate');
  if(!faceTools||!primary)return false;

  primary.id='facePrimaryCompactRow';
  primary.classList.add('face-compact-row');
  primary.style.gridTemplateColumns='repeat(3,minmax(0,1fr))';
  for(const button of [document.querySelector('#extrudeBtn'),document.querySelector('#insetBtn'),document.querySelector('#knifeBtn')]){
    moveButtonToRow(button,primary);
  }
  if(primary.parentElement!==faceTools){
    if(title?.parentElement===faceTools)title.insertAdjacentElement('afterend',primary);
    else faceTools.prepend(primary);
  }else if(title?.parentElement===faceTools&&title.nextElementSibling!==primary){
    title.insertAdjacentElement('afterend',primary);
  }

  let cursor=primary;
  for(const node of [value,readout,repeat]){
    if(!node)continue;
    if(node.parentElement!==faceTools||cursor.nextElementSibling!==node)cursor.insertAdjacentElement('afterend',node);
    cursor=node;
  }

  const row2=ensureFaceCompactRow(faceTools,'faceCompactRow2');
  const row3=ensureFaceCompactRow(faceTools,'faceCompactRow3');
  const row4=ensureFaceCompactRow(faceTools,'faceCompactRow4');
  const row5=ensureFaceCompactRow(faceTools,'faceCompactRow5');
  const row6=ensureFaceCompactRow(faceTools,'faceCompactRow6');

  for(const button of [del,duplicate,extract])moveButtonToRow(button,row2);
  for(const button of [join,bridge,sweep])moveButtonToRow(button,row3);
  // Join loads asynchronously and can append after the existing row buttons.
  // Restore this row's declared order without replacing controls or listeners.
  const joinRowButtons=[join,bridge,sweep].filter(Boolean);
  if(joinRowButtons.some((button,index)=>row3.children[index]!==button)){
    for(const button of joinRowButtons)row3.appendChild(button);
  }
  for(const button of [shell,poke,circle])moveButtonToRow(button,row4);
  for(const button of [close,triangulate,flip])moveButtonToRow(button,row5);
  for(const button of [quadClean,quadify])moveButtonToRow(button,row6);

  const compactRows=[row2,row3,row4,row5,row6];
  for(const row of compactRows){
    if(cursor.nextElementSibling!==row)cursor.insertAdjacentElement('afterend',row);
    cursor=row;
  }

  faceTools.querySelectorAll('.sweep-selection-launch-row:empty,.outliner-actions:empty').forEach(row=>{
    if(row!==primary&&!compactRows.includes(row))row.style.display='none';
  });
  faceTools.querySelectorAll('.shell-launch-controls').forEach(host=>{
    const row=host.querySelector('.outliner-actions');
    if(row&&!row.querySelector('button'))host.style.display='none';
  });

  for(const node of [inspect,repair,gate]){
    if(node)faceTools.appendChild(node);
  }
  return true;
}
[0,80,250,600,800,1200,1800,1950,2200,2600].forEach(delay=>setTimeout(installFaceControlOrder,delay));
window.addEventListener('boxlab-bridge-state',()=>queueMicrotask(installFaceControlOrder));
document.addEventListener('pointerup',()=>queueMicrotask(()=>queueMicrotask(installFaceControlOrder)),true);
document.querySelectorAll('#selectionModes button').forEach(button=>button.addEventListener('click',()=>queueMicrotask(installFaceControlOrder)));

let active=null;
let uvSurfaceMounted=false;
function positionUVSurface(){
  if(!uvSurfaceMounted||active?.id!=='uv-tools')return;
  const rect=document.querySelector('#viewportWrap')?.getBoundingClientRect?.();
  const top=Math.max(0,rect?.top??60)+12;
  Object.assign(host.style,{position:'fixed',top:top+'px',bottom:'auto',maxHeight:`calc(100dvh - ${top+12}px)`});
}
function releaseUVSurface(){
  if(!uvSurfaceMounted)return;
  try{host.hidePopover?.();}catch{}
  host.removeAttribute('popover');delete host.dataset.uvTopLayer;
  window.removeEventListener?.('resize',positionUVSurface);
  window.visualViewport?.removeEventListener('resize',positionUVSurface);
  uvSurfaceMounted=false;
}
function mountUVSurface(){
  if(active?.id!=='uv-tools'||typeof host.showPopover!=='function')return false;
  host.setAttribute('popover','manual');uvSurfaceMounted=true;
  positionUVSurface();
  try{host.showPopover();host.dataset.uvTopLayer='true';}
  catch{releaseUVSurface();return false;}
  window.addEventListener('resize',positionUVSurface);
  window.visualViewport?.addEventListener('resize',positionUVSurface);
  return true;
}
function resumeUVSurface(id){
  if(active?.id!=='uv-tools'||id!==active.id)return false;
  host.hidden=false;
  if(!uvSurfaceMounted&&!mountUVSurface())Object.assign(host.style,{position:'absolute',top:'12px',bottom:'',maxHeight:'calc(100% - 24px)'});
  return true;
}
function suspendUVSurface(id){
  if(active?.id!=='uv-tools'||id!==active.id)return false;
  releaseUVSurface();host.hidden=true;return true;
}


function restore(entry){
  if(!entry?.node)return;
  const {node,parent,next}=entry;
  if(parent?.isConnected){
    if(next?.parentNode===parent)parent.insertBefore(node,next); else parent.appendChild(node);
  }
}
const modifierSessions=new Set(['array','base-deform','boolean-edit']);
function mountModifierPeek(entry){
  if(entry.peekButton)return;
  const heading=entry.node.querySelector('.boxlab-tool-session-title');
  if(!heading)return;
  const button=document.createElement('button');
  button.type='button';
  button.className='modifier-peek-toggle';
  button.textContent='Hide controls';
  button.setAttribute('aria-expanded','true');
  button.addEventListener('click',()=>{
    if(active!==entry)return;
    const expanded=host.dataset.modifierPeek==='true';
    if(expanded){
      delete host.dataset.modifierPeek;
      host.scrollTop=entry.scrollBeforePeek;
    }else{
      entry.scrollBeforePeek=host.scrollTop;
      host.dataset.modifierPeek='true';
    }
    button.textContent=expanded?'Hide controls':'Show controls';
    button.setAttribute('aria-expanded',String(expanded));
  });
  heading.appendChild(button);
  entry.peekButton=button;
}
function begin({id,title,node,subtitle='',modifierDock=false}={}){
  if(!drawer||!host||!node||!id)return false;
  if(['uv-paint','vertex-paint'].includes(active?.id)&&id!==active.id)return false;
  if(active&&active.id!==id){
    globalThis.__boxlabObjectRadialSession?.cancelCurrent?.();
    if(active)end(active.id);
  }
  if(!active){
    active={id,title,node,subtitle,parent:node.parentNode,next:node.nextSibling,summary:summary?.textContent||'Active Tools',keepOpen:drawer.dataset.keepOpen,open:drawer.open};
  }else{
    active.title=title||active.title;
    active.subtitle=subtitle||active.subtitle;
  }
  const sideDock=modifierDock||modifierSessions.has(id);
  const dock=sideDock||['sweep','curve-profile'].includes(id)||(globalThis.__boxlabSelectionBridge?.mode?.()||document.querySelector('#selectionModes button.active')?.dataset.mode)==='object';
  host.dataset.viewportDock=String(dock);
  if(dock){document.querySelector('#viewportWrap')?.appendChild(host);}
  else{contentRoot?.prepend(host);host.removeAttribute('style');delete host.dataset.wideToolPanel;}
  releaseUVSurface();
  host.replaceChildren(node);
  delete host.dataset.modifierDock;
  if(sideDock){
    host.removeAttribute('style');
    delete host.dataset.wideToolPanel;
    host.dataset.modifierDock='true';
    mountModifierPeek(active);
  }else if(dock){
    // Paint keeps its original layers/settings at the right edge; other sessions retain their layout.
    // Keep its original footer/actions in place; every other session uses the
    // protected top-centre positioner and wide-layout owner unchanged.
    host.style.right='';host.style.margin='';host.style.isolation='';host.style.contain='';host.style.boxSizing='';
    if(id==='uv-paint'||id==='vertex-paint'){
      delete host.dataset.wideToolPanel;
      placeToolSessionPanel(host,{compact:true});
      Object.assign(host.style,{left:'auto',right:'8px',margin:'',transform:'none',width:'min(320px, calc(100% - 16px))',maxHeight:'calc(100% - 24px)',padding:'8px'});
    }else{host.style.width='';placeToolSessionPanel(host);
      // Keep the UV popup's scrolling clip local on iPad/WebKit. Avoid the
      // transformed scroll container used by the ordinary centred dock.
      if(id==='uv-tools'){
        delete host.dataset.wideToolPanel;
        Object.assign(host.style,{left:'auto',right:'8px',margin:'0',transform:'none',isolation:'auto',contain:'none',boxSizing:'border-box',width:'min(360px, calc(100% - 16px))'});
      }
    }
  }
  host.hidden=false;
  if(dock&&id==='uv-tools'&&!mountUVSurface())Object.assign(host.style,{position:'absolute',top:'12px',bottom:'',maxHeight:'calc(100% - 24px)'});
  drawer.dataset.toolSessionActive='true';
  drawer.dataset.keepOpen='true';
  drawer.open=true;
  if(summary)summary.textContent=title?'Active Tools · '+title:'Active Tools';
  window.dispatchEvent(new CustomEvent('boxlab-tool-session-change',{detail:{active:true,id,title}}));
  return true;
}
function end(id=null){
  if(!active)return false;
  if(id&&active.id!==id)return false;
  const old=active;
  host.hidden=true;releaseUVSurface();active=null;
  old.peekButton?.remove();
  delete host.dataset.modifierPeek;
  restore(old);
  host.replaceChildren();
  host.hidden=true;
  if(old.id==='uv-tools'||host.dataset.modifierDock==='true'){
    delete host.dataset.modifierDock;
    contentRoot?.prepend(host);host.removeAttribute('style');
    delete host.dataset.viewportDock;delete host.dataset.wideToolPanel;
  }
  delete drawer.dataset.toolSessionActive;
  if(old.keepOpen===undefined)delete drawer.dataset.keepOpen;else drawer.dataset.keepOpen=old.keepOpen;
  drawer.open=old.open!==false;
  if(summary)summary.textContent=old.summary||'Active Tools';
  window.dispatchEvent(new CustomEvent('boxlab-tool-session-change',{detail:{active:false,id:old.id,title:old.title}}));
  return true;
}
function enforceOpenWhileActive(){
  if(!active||!drawer||drawer.open)return;
  drawer.open=true;
}
drawer?.addEventListener('toggle',()=>{
  if(active&&!drawer.open)queueMicrotask(enforceOpenWhileActive);
});
function isActive(id=null){return !!active&&(!id||active.id===id);}
function current(){return active?{id:active.id,title:active.title}:null;}

globalThis.__boxlabToolSession={begin,end,isActive,current,host};
globalThis.__boxlabToolSession.suspendSurface=suspendUVSurface;
globalThis.__boxlabToolSession.resumeSurface=resumeUVSurface;


function installBooleanToolSession(){
  const objectTools=document.querySelector('[data-mode-tools="object"]');
  const group=document.querySelector('#booleanPrototype217');
  if(!objectTools||!group)return false;
  if(document.querySelector('#booleanToolSessionLaunch'))return true;

  group.hidden=true;
  const launchRow=document.createElement('div');
  launchRow.id='booleanToolSessionLaunch';
  launchRow.className='outliner-actions boolean-launch-row';
  launchRow.style.gridTemplateColumns='1fr';
  launchRow.innerHTML='<button id="booleanLaunchBtn" type="button">Boolean</button>';
  group.insertAdjacentElement('beforebegin',launchRow);

  const closeRow=document.createElement('div');
  closeRow.className='outliner-actions boolean-session-close';
  closeRow.style.gridTemplateColumns='1fr';
  closeRow.innerHTML='<button id="booleanCloseBtn" type="button">Close</button>';
  group.appendChild(closeRow);

  const launch=launchRow.querySelector('#booleanLaunchBtn');
  const close=closeRow.querySelector('#booleanCloseBtn');
  const status=document.querySelector('#selectionStatus');

  const open=()=>{
    if(globalThis.__boxlabEditableBoolean?.eligible?.().ok){globalThis.__boxlabEditableBoolean.open();return;}
    group.hidden=false;
    begin({id:'boolean',title:'Boolean',node:group,subtitle:'Union · Cut · Intersect'});
    const objectSelection=globalThis.__boxlabObjectSelection;
    if(objectSelection&&!objectSelection.multi){
      objectSelection.select?.([...(objectSelection.ids||[])]);
    }
    globalThis.__boxlabBooleanPrototype?.sync?.();
  };
  const shut=({silent=false}={})=>{
    group.hidden=true;
    end('boolean');
    if(!silent&&status)status.textContent='Boolean closed';
  };

  launch?.addEventListener('click',event=>{event.preventDefault();event.stopPropagation();open();});
  close?.addEventListener('click',event=>{event.preventDefault();event.stopPropagation();shut();});
  window.addEventListener('boxlab-tool-session-change',event=>{
    const detail=event.detail||{};
    if(detail.id==='boolean'&&detail.active===false)group.hidden=true;
  });
  globalThis.__boxlabBooleanToolSession={version:'0.36.18.468',open,close:shut};
  return true;
}
[0,50,150,400,900].forEach(delay=>setTimeout(installBooleanToolSession,delay));
window.addEventListener('boxlab-object-manager-ready',()=>queueMicrotask(installBooleanToolSession));
window.addEventListener('boxlab-boolean-ui-ready',()=>queueMicrotask(installBooleanToolSession));
