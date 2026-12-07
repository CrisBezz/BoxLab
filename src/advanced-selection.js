import {selectionGraph,stepRegion} from './face-selection-regions.js?v=0.36.18.1004';
import {shortestVertexPath} from './selection-shortest-path.js?v=0.36.18.1301';
import {matchingSelectedFacegroup} from './selection-facegroup.js?v=0.36.18.1302';
const bridge=()=>globalThis.__boxlabSelectionBridge,state=()=>globalThis.__boxlabBridgeState;
const ids=()=>bridge()?.indices?.()||[],mode=()=>bridge()?.mode?.(),set=x=>bridge()?.set?.(mode(),x);
function graph(){return selectionGraph(state()?.mesh,mode());}
function grow(){set(stepRegion(state()?.mesh,mode(),ids(),'grow'))}function shrink(){set(stepRegion(state()?.mesh,mode(),ids(),'shrink'))}function connected(){const g=graph(),out=new Set(ids()),q=[...out];while(q.length){g[q.pop()]?.forEach(j=>{if(!out.has(j)){out.add(j);q.push(j)}})}set([...out])}
function angle(){if(mode()!=='face')return;const mesh=state()?.mesh,g=graph(),limit=Number(document.querySelector('#angleSelectThreshold').value),out=new Set(ids()),q=[...out];while(q.length){const i=q.pop(),n=mesh.faceNormal(i);g[i]?.forEach(j=>{if(!out.has(j)&&n.angleTo(mesh.faceNormal(j))*180/Math.PI<=limit){out.add(j);q.push(j)}})}set([...out])}
function normal(){if(mode()!=='face'||!ids().length)return;const mesh=state()?.mesh,limit=Number(document.querySelector('#angleSelectThreshold').value),seeds=ids().map(i=>mesh.faceNormal(i));set(mesh.faces.flatMap((_,i)=>seeds.some(n=>n.angleTo(mesh.faceNormal(i))*180/Math.PI<=limit)?[i]:[]))}
document.querySelector('#growSelectionBtn')?.addEventListener('click',grow);document.querySelector('#shrinkSelectionBtn')?.addEventListener('click',shrink);document.querySelector('#connectedSelectionBtn')?.addEventListener('click',connected);document.querySelector('#angleSelectionBtn')?.addEventListener('click',angle);document.querySelector('#normalSelectionBtn')?.addEventListener('click',normal);document.querySelector('#angleSelectThreshold')?.addEventListener('input',e=>document.querySelector('#angleSelectThresholdOut').textContent=`${e.target.value}°`);
const pathButton=document.createElement?.('button');
if(pathButton){
pathButton.id='shortestVertexPathBtn';pathButton.type='button';pathButton.textContent='Path';
pathButton.title='Select the shortest edge route between exactly two selected vertices';
document.querySelector('.selection-grow-actions')?.appendChild(pathButton);
function syncPath(){pathButton.hidden=mode()!=='vertex';pathButton.disabled=mode()!=='vertex'||ids().length!==2;}
pathButton.addEventListener('click',()=>{
 if(mode()!=='vertex')return;
 const endpoints=ids();if(endpoints.length!==2)return;
 const result=shortestVertexPath(state()?.mesh,endpoints[0],endpoints[1]);
 if(!result){const status=document.querySelector('#selectionStatus');if(status)status.textContent='Path · selected vertices are disconnected';return;}
 set(result);const status=document.querySelector('#selectionStatus');if(status)status.textContent=`Vertex Path • ${result.length} selected`;
 syncPath();
});
document.querySelector('#selectionModes')?.addEventListener('click',()=>queueMicrotask(syncPath));
window.addEventListener('boxlab-bridge-state',syncPath);
document.addEventListener('pointerup',()=>queueMicrotask(syncPath),true);
syncPath();
}
const groupButton=document.createElement?.('button');
if(groupButton){
 groupButton.id='selectMatchingFacegroupBtn';groupButton.type='button';groupButton.textContent='Same Facegroup';
 groupButton.title='Select all faces with the same named Facegroup as the selected faces';
 const row=document.createElement('div');row.className='selection-grow-actions';row.appendChild(groupButton);
 document.querySelector('.selection-context')?.appendChild(row);
 function match(){return typeof matchingSelectedFacegroup==='function'?matchingSelectedFacegroup(state()?.mesh,{mode,indices:ids}):{ok:false};}
 function syncGroup(){row.hidden=mode()!=='face';row.style.display=row.hidden?'none':'';groupButton.disabled=mode()!=='face'||!match().ok;}
 groupButton.addEventListener('click',()=>{
  if(mode()!=='face')return;
  const result=match();if(!result.ok)return;
  set(result.indices);
  const status=document.querySelector('#selectionStatus');if(status)status.textContent=`Facegroup ${result.name} • ${result.indices.length} faces selected`;
  syncGroup();
 });
 document.querySelector('#selectionModes')?.addEventListener('click',()=>queueMicrotask(syncGroup));
 window.addEventListener('boxlab-bridge-state',syncGroup);
 document.addEventListener('pointerup',()=>queueMicrotask(syncGroup),true);
 syncGroup();
}
// Reuse the UV owner's session-local seam marks; Selection only reads them.
const seamButton=document.createElement?.('button');
if(seamButton){
 seamButton.id='selectMarkedUVSeamsBtn';seamButton.type='button';seamButton.textContent='Marked Seams';
 seamButton.title='Select edges marked as guides for Seam Unwrap';
 const row=document.createElement('div');row.className='selection-grow-actions';row.appendChild(seamButton);
 document.querySelector('.selection-context')?.appendChild(row);
 function marked(){
  const mesh=state()?.mesh,manager=globalThis.__boxlabObjectManager,object=manager?.objects?.find(o=>o.id===manager.activeId);
  if(!mesh||!object)return [];
  const marks=globalThis.__boxlabUVTools?.getMarkedEdges?.(object,mesh);
  if(!Array.isArray(marks)||!marks.length)return [];
  const keys=new Set(marks.filter(pair=>Array.isArray(pair)&&pair.length===2&&pair.every(Number.isInteger)).map(([a,b])=>a<b?`${a}:${b}`:`${b}:${a}`));
  return mesh.edges().flatMap((e,i)=>keys.has(e.a<e.b?`${e.a}:${e.b}`:`${e.b}:${e.a}`)?[i]:[]);
 }
 function syncSeams(){row.hidden=mode()!=='edge';row.style.display=row.hidden?'none':'';seamButton.disabled=row.hidden||!marked().length;}
 seamButton.addEventListener('click',()=>{
  if(mode()!=='edge')return;
  const result=marked();if(!result.length)return;
  set(result);
  const status=document.querySelector('#selectionStatus');if(status)status.textContent=`Marked UV seams • ${result.length} edges selected`;
  syncSeams();
 });
 document.querySelector('#selectionModes')?.addEventListener('click',()=>queueMicrotask(syncSeams));
 window.addEventListener('boxlab-bridge-state',syncSeams);
 document.addEventListener('pointerup',()=>queueMicrotask(syncSeams),true);
 syncSeams();
}
