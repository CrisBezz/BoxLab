import {mergeInfo,applyMergeInfo} from './vertex-merge-core.js?v=0.36.18.1484';

// BoxLab v0.36.18.513 — conservative Vertex Merge.
// Adds Merge to Center and Merge to First without altering existing Vertex tools.

const status=document.querySelector('#selectionStatus');
const vertexTools=document.querySelector('[data-mode-tools="vertex"]');
const multiToggle=document.querySelector('#multiSelectToggle');

function state(){return globalThis.__boxlabBridgeState;}
function bridge(){return globalThis.__boxlabSelectionBridge;}
function mesh(){return state()?.mesh||null;}
let selectionOrder=[];
function selectedVertices(){const b=bridge();return b?.mode?.()==='vertex'?[...new Set(b.indices?.()||[])].filter(Number.isInteger):[];}
function orderedSelectedVertices(){
  const ids=selectedVertices(),set=new Set(ids);
  selectionOrder=selectionOrder.filter(id=>set.has(id));
  for(const id of ids)if(!selectionOrder.includes(id))selectionOrder.push(id);
  if(!ids.length)selectionOrder=[];
  return [...selectionOrder];
}
function render(){document.querySelector('#cageToggle')?.dispatchEvent(new Event('change',{bubbles:true}));}

const row=document.createElement('div');
row.id='vertexMergeRow';
row.style.cssText='display:grid;grid-template-columns:1fr 1fr;gap:6px;margin:6px 0 2px';
const centerButton=document.createElement('button');centerButton.type='button';centerButton.id='mergeVerticesCenterBtn';centerButton.textContent='Merge to Center';
const firstButton=document.createElement('button');firstButton.type='button';firstButton.id='mergeVerticesFirstBtn';firstButton.textContent='Merge to First';
row.append(centerButton,firstButton);vertexTools?.append(row);


function apply(mode){
  const m=mesh(),ids=mode==='first'?orderedSelectedVertices():selectedVertices(),history=globalThis.__boxlabHistory;
  if(!m||!history)return;
  const info=mergeInfo(m,ids,mode);
  if(!info.ok){if(status)status.textContent=`Vertex Merge • ${info.reason}`;sync();return;}
  const before=m.clone();history.push(before);
  const {vertex:resultVertex}=applyMergeInfo(m,info,before);
  if(!Number.isInteger(resultVertex)){
    m.vertices=before.vertices.map(v=>v.clone());m.faces=before.faces.map(f=>[...f]);m.creases=new Map(before.creases);
    if(before.looseEdges instanceof Set)m.looseEdges=new Set(before.looseEdges);if(before.looseVertices instanceof Set)m.looseVertices=new Set(before.looseVertices);m.edges();render();
    if(status)status.textContent='Vertex Merge • rollback • result vertex was lost';return;
  }
  if(multiToggle?.checked){multiToggle.checked=false;multiToggle.dispatchEvent(new Event('change',{bubbles:true}));}
  selectionOrder=[resultVertex];bridge()?.set?.('vertex',[resultVertex]);render();
  if(status)status.textContent=`Vertex Merge • ${info.vertices.length} vertices → 1 • ${mode==='first'?'to first':'center'} • result selected`;
  sync();
}
function sync(){
  const m=mesh(),ids=selectedVertices(),ordered=orderedSelectedVertices();
  const center=m?mergeInfo(m,ids,'center'):null,first=m?mergeInfo(m,ordered,'first'):null;
  centerButton.disabled=!center?.ok;firstButton.disabled=!first?.ok;
  centerButton.title=center?.ok?'Merge selected vertices to their centroid':(center?.reason||'Select at least two vertices');
  firstButton.title=first?.ok?'Merge selected vertices to the first selected vertex':(first?.reason||'Select at least two vertices');
}
centerButton.addEventListener('click',()=>apply('center'));
firstButton.addEventListener('click',()=>apply('first'));
window.addEventListener('boxlab-bridge-state',sync);
document.addEventListener('pointerup',()=>queueMicrotask(sync),true);
document.querySelectorAll('#selectionModes button').forEach(b=>b.addEventListener('click',()=>queueMicrotask(sync)));
setTimeout(sync,0);

globalThis.__boxlabVertexMerge={version:'0.36.18.513',info:mergeInfo,center:()=>apply('center'),first:()=>apply('first')};
