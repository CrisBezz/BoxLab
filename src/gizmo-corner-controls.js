// Local gizmo shortcuts reuse the authoritative toolbar actions.
export const gizmoIcons={
 measure:'<rect x="3" y="7" width="18" height="10" rx="2"/><path d="M7 7v4m5-4v6m5-6v4"/>',
 follow:'<path d="M3 15q5-7 10-5t8 1M3 20l4-4m3 3 4-4m3 3 4-4M6 7C10 3 15 3 19 6m-4 0 4 1 1-4"/>',
 falloff:'<circle cx="12" cy="12" r="8" stroke-dasharray="2 2"/><circle cx="12" cy="12" r="4"/><circle cx="12" cy="12" r="1"/>',
 tools:'<circle cx="12" cy="12" r="3"/><path d="M12 2v4m0 12v4M2 12h4m12 0h4M5 5l3 3m8 8 3 3M5 19l3-3m8-8 3-3"/><circle cx="12" cy="2" r="1"/><circle cx="22" cy="12" r="1"/><circle cx="12" cy="22" r="1"/><circle cx="2" cy="12" r="1"/>',
 focus:'<path d="M8 3H3v5m13-5h5v5M3 16v5h5m13-5v5h-5"/><rect x="8" y="8" width="8" height="8" rx="2"/>',
 frame:'<path d="M3 8V3h5m8 0h5v5M3 16v5h5m13-5v5h-5M9 9 4 4m11 5 5-5M9 15l-5 5m11-5 5 5"/>',
 pivot:'<path stroke="#65e67a" stroke-width="2" d="M12 12V3m-3 3 3-3 3 3"/><path stroke="#6f91ff" stroke-width="2" d="m12 12-8 6m0-4v4h4"/><path stroke="#ff5d5d" stroke-width="2" d="m12 12 8 6m-4 0h4v-4"/><circle cx="12" cy="12" r="2.6" fill="#20262f" stroke="#ffd86a" stroke-width="1.8"/>',
 localSpace:'<path d="M12 19V4m0 8-8 6m8-6 8 6M9 7l3-3 3 3M4 14v4h4m8 0h4v-4"/><circle cx="12" cy="12" r="2"/>',
 space:'<circle cx="12" cy="12" r="9"/><ellipse cx="12" cy="12" rx="4" ry="9"/><path d="M3 12h18"/>',
 undo:'<path d="m9 4-6 6 6 6M3 10h10a7 7 0 0 1 7 7v3"/>',
 redo:'<path d="m15 4 6 6-6 6m6-6H11a7 7 0 0 0-7 7v3"/>',
 objects:'<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M8 8h9M8 12h9M8 16h9"/><circle cx="5" cy="8" r=".5"/><circle cx="5" cy="12" r=".5"/><circle cx="5" cy="16" r=".5"/>',
 alignVertex:'<circle cx="4" cy="6" r="2"/><circle cx="20" cy="18" r="2"/><path d="M7 6h13v8m-3-3 3 3 3-3"/>',
 alignEdge:'<path d="M3 3v9m18 0v9M6 7h11m-3-3 3 3-3 3"/>',
 alignFace:'<path d="m2 3 7 2v8l-7-2Zm13 8 7 2v8l-7-2ZM10 7h9m-3-3 3 3-3 3"/>',
 multi:'<circle cx="9" cy="8" r="5"/><circle cx="15" cy="15" r="5"/><path d="M5 18H1m2-2v4"/>'
};
export function mountGizmoCornerControls(root,{openTools,openMeasure,canMeasure,currentMode,isBusy=()=>false}={}){
 const doc=root.ownerDocument||document,controls=new Map(),groups=[];
 const clusters=[['tl',[['tools','Radial tools'],...(globalThis.__boxlabGizmoFalloff?[['falloff','Falloff']]:[])]],['tr',[...(globalThis.__boxlabRetopoSurfaceMove?[['follow','Follow Reference (centre puck)']]:[]),['focus','Focus view'],['frame','Frame all']]],['br',[['pivot','Edit local pivot'],['space','World / Local pivot']]],['bl',[['multi','Object multi-select'],['align','Align components'],...(openMeasure?[['measure','Measure selection']]:[])]]];
 for(const [corner,items] of clusters){
  const group=doc.createElement('div');group.className='tg-corner tg-corner-'+corner;group.dataset.corner=corner;
  for(const [action,label] of items){const b=doc.createElement('button');b.type='button';b.className='tg-shortcut';b.dataset.gizmoAction=action;b.title=label;b.setAttribute('aria-label',label);b.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true">'+gizmoIcons[action==='align'?'alignVertex':action]+'</svg>';group.appendChild(b);controls.set(action,b);
   b.addEventListener('pointerdown',e=>e.stopPropagation());
   // Keep the opener under the finger until click, otherwise touch synthesis can hit the newly revealed sector.
   if(action==='tools')b.addEventListener('click',e=>{e.preventDefault();e.stopPropagation();if(!b.disabled&&!isBusy())openTools?.();});
   if(action!=='tools')b.addEventListener('click',e=>{e.preventDefault();e.stopPropagation();if(b.disabled||isBusy())return;if(action==='measure'){openMeasure?.();sync();return;}if(action==='follow'){globalThis.__boxlabRetopoSurfaceMove?.toggle?.();sync();return;}if(action==='falloff'){globalThis.__boxlabGizmoFalloff?.toggle?.();sync();return;}if(action==='pivot'){globalThis.__boxlabLocalPivot?.toggleEdit?.();sync();return;}if(action==='space'){globalThis.__boxlabLocalPivot?.toggleSpace?.();sync();return;}if(action==='align'){globalThis.__boxlabComponentAlignViewportSession?.openFromHub?.();sync();return;}if(action==='objects'){globalThis.__boxlabObjectListViewport?.toggle?.();sync();return;}const target=resolve(action);if(target&&!target.disabled)target.click();sync();});
  }
  root.appendChild(group);groups.push(group);
 }
 function resolve(action){
  if(action==='measure')return canMeasure?.()?{disabled:false}:null;
  if(action==='follow')return globalThis.__boxlabRetopoSurfaceMove?.available?.()?{disabled:false}:null;
  if(action==='falloff')return globalThis.__boxlabGizmoFalloff?.available?.()?{disabled:false}:null;
  if(action==='pivot'||action==='space')return globalThis.__boxlabLocalPivot?.available?.()?{disabled:false}:null;
  if(action==='align')return globalThis.__boxlabComponentAlignViewportSession?.available?.()?{disabled:false}:null;
  if(action==='objects')return globalThis.__boxlabObjectListViewport?.available?.()?{disabled:false}:null;
  if(action==='multi')return [...doc.querySelectorAll('#objectManagementTools button')].find(b=>b.textContent.trim()==='Multi')||null;
  return doc.querySelector({focus:'#focusViewBtn',frame:'#frameAllBtn',undo:'#undoBtn',redo:'#redoBtn'}[action]||'');
 }
 function sync(){
  const busy=isBusy(),mode=currentMode?.(),pivotEditing=!!globalThis.__boxlabLocalPivot?.editing?.();
  for(const [action,b] of controls){
   const target=action==='tools'?null:resolve(action);
   b.hidden=(pivotEditing&&!['pivot','space'].includes(action))||(['multi','objects'].includes(action)&&mode!=='object')||(action==='align'&&!['vertex','edge','face'].includes(mode))||(['falloff','follow','measure'].includes(action)&&!target);
   b.disabled=busy||(pivotEditing&&!['pivot','space'].includes(action))||(action!=='tools'&&(!target||target.disabled))||(['multi','objects'].includes(action)&&mode!=='object');
   if(action==='falloff'){
    const label=mode&&target?mode[0].toUpperCase()+mode.slice(1)+' Falloff':'Falloff';
    b.title=label;b.setAttribute('aria-label',label);
    b.setAttribute('aria-pressed',String(!!globalThis.__boxlabGizmoFalloff?.enabled?.()));
   }
   if(action==='follow')b.setAttribute('aria-pressed',String(!!globalThis.__boxlabRetopoSurfaceMove?.enabled?.()));
   if(action==='pivot'){b.setAttribute('aria-pressed',String(!!globalThis.__boxlabLocalPivot?.editing?.()));}
   if(action==='space'){const local=!!globalThis.__boxlabLocalPivot?.local?.();b.setAttribute('aria-pressed',String(local));b.title=local?'Local pivot / axes — switch to World':'World axes / selection centre — switch to Local';b.setAttribute('aria-label',b.title);if(b.dataset.space!==(local?'local':'world'))b.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true">'+gizmoIcons[local?'localSpace':'space']+'</svg>';b.dataset.space=local?'local':'world';}
   if(action==='multi'){b.setAttribute('aria-pressed',globalThis.__boxlabObjectSelection?.multi?'true':'false');}
   if(action==='objects'){b.setAttribute('aria-pressed',globalThis.__boxlabObjectListViewport?.visible?.()?'true':'false');}
   if(action==='align'){const label=mode==='vertex'?'Vertex to Vertex':mode==='edge'?'Edge to Edge':'Face to Face',icon=gizmoIcons['align'+(mode==='vertex'?'Vertex':mode==='edge'?'Edge':'Face')];b.title='Align '+label;b.setAttribute('aria-label','Align '+label);if(b.dataset.alignMode!==mode){b.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true">'+icon+'</svg>';b.dataset.alignMode=mode;}b.setAttribute('aria-pressed',String(!!globalThis.__boxlabComponentAlignViewportSession?.active?.()));}
   if(action==='focus')b.setAttribute('aria-pressed',doc.documentElement.classList.contains('boxlab-focus-view')?'true':'false');
  }
  groups.forEach(group=>group.hidden=[...group.children].every(b=>b.hidden));
 }
 function position(left,top,viewport){
  if(!viewport?.width||!viewport?.height)return;
  const offsets={tl:[-96,-96],tr:[104,-96],br:[104,96],bl:[-96,96]};
  for(const group of groups){
   const [dx,dy]=offsets[group.dataset.corner],count=[...group.children].filter(b=>!b.hidden).length,width=count*40+Math.max(0,count-1)*4;
   const x=Math.max(width/2+8,Math.min(viewport.width-width/2-8,left+dx));
   const y=Math.max(28,Math.min(viewport.height-28,top+dy));
   group.style.left=(98+x-left)+'px';group.style.top=(98+y-top)+'px';
  }
 }
 sync();return{sync,position,controls};
}
