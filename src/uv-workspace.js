import {nativeImageChoices} from './nomad-uv-image-choices.js?v=0.36.18.1501';
import {createUVImagePreview,importedUVImageChoices} from './uv-image-preview.js?v=0.36.18.1420';
import {uvProjection,drawImportedUV,pickImportedUVIsland,importedUVScreenDelta,importedUVIslandCentre} from './imported-uv-inspection.js?v=0.36.18.1502';
import {createUVNavigation} from './uv-navigation.js?v=0.36.18.1346';
import {measureUVOverlap} from './uv-overlap-metric.js?v=0.36.18.1492';
import {describeUVRelaxStretch,measureUVStretch} from './uv-stretch-metric.js?v=0.36.18.1502';
// Measure the complete corner channel, including faces beyond the canvas preview.
// This is summed chart area, not unique coverage when charts overlap.
export function measureUVAtlas(payload,report){
 if(report?.state!=='ready'||report.mappedFaces!==report.faces||!Array.isArray(payload?.uvCorners)||payload.uvCorners.length!==report.faces)return null;
 let area=0;
 for(const face of payload.uvCorners){
  if(!Array.isArray(face)||face.length<3)return null;
  const [u0,v0]=face[0];let twice=0;
  for(let i=1;i<face.length-1;i++)twice+=(face[i][0]-u0)*(face[i+1][1]-v0)-(face[i+1][0]-u0)*(face[i][1]-v0);
  area+=Math.abs(twice)/2;
  if(!Number.isFinite(area))return null;
 }
 return {area,percentage:area*100,islands:report.islandCount,outsideCorners:report.outsideCorners||0};
}
export function measureUVIsland(payload,report,id){
 if(report?.state!=='ready'||!Number.isInteger(id)||id<0||id>=report.islandCount||payload?.uvCorners?.length!==report.faces||report.faceIslands?.length!==report.faces)return null;
 let minU=Infinity,minV=Infinity,maxU=-Infinity,maxV=-Infinity,found=false;
 for(let fi=0;fi<report.faces;fi++)if(report.faceIslands[fi]===id){
  const face=payload.uvCorners[fi];if(!Array.isArray(face))return null;
  for(const point of face){if(!Array.isArray(point)||point.length!==2||!point.every(Number.isFinite))return null;
   minU=Math.min(minU,point[0]);maxU=Math.max(maxU,point[0]);minV=Math.min(minV,point[1]);maxV=Math.max(maxV,point[1]);found=true;
  }
 }
 return found?{minU,minV,maxU,maxV}:null;
}
// Summed polygon area inside the selected island's UV bounding rectangle.
// This is not unique coverage: intentionally stacked faces can exceed 100%.
export function measureUVIslandFill(payload,report,id){
 const bounds=measureUVIsland(payload,report,id);if(!bounds)return null;
 const rectangle=(bounds.maxU-bounds.minU)*(bounds.maxV-bounds.minV);if(!(rectangle>0)||!Number.isFinite(rectangle))return null;
 let area=0;
 for(let fi=0;fi<report.faces;fi++)if(report.faceIslands[fi]===id){
  const face=payload.uvCorners[fi];if(face.length<3)return null;
  const [u0,v0]=face[0];let twice=0;
  for(let j=1;j<face.length-1;j++)twice+=(face[j][0]-u0)*(face[j+1][1]-v0)-(face[j+1][0]-u0)*(face[j][1]-v0);
  area+=Math.abs(twice)/2;if(!Number.isFinite(area))return null;
 }
 return {area,percentage:100*area/rectangle};
}
// Workspace preview/navigation. Existing Mesh Health owns context, edit actions,
// native history and session completion. Original canvas/controls are moved here.
export function createUVWorkspace({canvas,note,controls,onDone,onHistory,onTransform=()=>false,onRelax=()=>null,canEdit=()=>true,getTransformContext=()=>null}){
 const parent=document.querySelector('#viewportWrap');if(!parent)return null;
 const style=document.createElement('style');style.textContent=`
 /* Match the plain .999 viewport baseline during UV entry too. The existing
    sibling workspace and z-order keep the header above the editor without
    changing viewport isolation or introducing paint-containment surfaces. */
 #boxlabUVWorkspace [data-uv="relax-panel"][hidden], #boxlabUVWorkspace [data-uv="relax-message"]:empty{display:none!important}
 #boxlabUVWorkspace[hidden]{display:none!important}
 #boxlabUVWorkspace{position:fixed;top:calc(var(--boxlab-topbar-h,max(60px,calc(48px + env(safe-area-inset-top)))) + 8px);left:8px;right:8px;bottom:max(8px,env(safe-area-inset-bottom));z-index:9;overflow:auto;overscroll-behavior:contain;display:flex;flex-direction:column;gap:8px;padding:10px;box-sizing:border-box;min-width:0;min-height:0;border:1px solid #536073;border-radius:12px;background:#151c27;color:#edf3fa;box-shadow:0 12px 36px #0009;font-size:12px;touch-action:pan-y}
 #boxlabUVWorkspace > :not(.uv-canvas-wrap){flex-shrink:0}
 #boxlabUVWorkspace [data-uv="done"]{margin-right:auto;flex-shrink:0}
 #boxlabUVWorkspace .uv-top{display:flex;align-items:center;gap:8px;flex-wrap:wrap}
 #boxlabUVWorkspace button[aria-pressed="true"]{background:#335d80;border-color:#72bfff;color:#fff}
 #boxlabUVWorkspace [data-uv="atlas-area"]{font-size:12px;color:#a9c9dd;min-height:16px}
 #boxlabUVWorkspace .uv-action-hint{color:#a9c9dd;font-size:11px;flex-basis:100%}
 #boxlabUVWorkspace .uv-title{font-size:14px;flex:0 0 auto;font-weight:700;min-width:100px}
 #boxlabUVWorkspace button{min-height:36px;font-size:12px;padding:5px 10px;margin:0}
 #boxlabUVWorkspace .uv-canvas-wrap{flex:1 0 120px;min-height:120px;min-width:0;position:relative;background:#101722;border:1px solid #334256;border-radius:6px;overflow:hidden}
 #boxlabUVWorkspace canvas{position:absolute;inset:0;width:100%!important;height:100%!important;max-width:none!important;margin:0!important;touch-action:none;display:block}
 #boxlabUVWorkspace canvas[hidden]{display:none!important}
 #boxlabUVWorkspace select{max-width:170px;min-height:36px;font-size:12px;background:#202c3d;color:inherit;border:1px solid #536073;border-radius:4px}
 #boxlabUVWorkspace .uv-image-status{font-size:11px}
 #boxlabUVWorkspace .uv-numeric{display:flex;gap:8px;align-items:center;flex-wrap:wrap}
 #boxlabUVWorkspace .uv-numeric label{display:flex;align-items:center;gap:4px}
 #boxlabUVWorkspace .uv-numeric input{width:78px;min-height:36px;box-sizing:border-box;font-size:16px;padding:4px;touch-action:auto}
 #boxlabUVWorkspace .uv-help{border:1px solid #334256;border-radius:6px;background:#1b2635}
 #boxlabUVWorkspace .uv-help>summary{min-height:36px;box-sizing:border-box;padding:9px 12px;cursor:pointer;touch-action:manipulation;font-weight:650}
 #boxlabUVWorkspace .uv-help>summary:focus-visible{outline:2px solid #72bfff;outline-offset:-2px}
 #boxlabUVWorkspace .uv-help-body{padding:0 12px 8px;line-height:1.5}
 #boxlabUVWorkspace .uv-help-body p{margin:6px 0}
 #boxlabUVWorkspace .uv-relax input[type="range"]{min-width:min(180px,45vw);min-height:40px;touch-action:pan-y}
 #boxlabUVWorkspace [data-uv="relax-stretch"]{font-size:12px;color:#c9e4f4}
 #boxlabUVWorkspace .uv-relax [role="status"]{font-size:12px;color:#a9c9dd}
 #boxlabUVWorkspace .uv-footer{display:flex;gap:8px;align-items:center;flex-wrap:wrap}
 #boxlabUVWorkspace .uv-footer>.outliner-actions{width:min(390px,100%);margin:0}
 #boxlabUVWorkspace #meshHealthUVNote{flex:1;min-width:180px}
 `;document.head.appendChild(style);
 const root=document.createElement('section');root.id='boxlabUVWorkspace';root.hidden=true;root.setAttribute('aria-label','UV Editor');
 root.innerHTML=`<div class="uv-top"><strong class="uv-title">UV Editor</strong><button data-uv="done" type="button">Back to 3D</button><button data-uv="undo" type="button">Undo</button><button data-uv="redo" type="button">Redo</button><button data-uv="out" type="button" aria-label="Zoom out">−</button><button data-uv="in" type="button" aria-label="Zoom in">+</button><button data-uv="fit" type="button" title="Frame the whole UV layout">Fit</button><button data-uv="checker" type="button" aria-pressed="false" title="Show a 16 × 16 reference grid in UV tile 0–1">Checker</button><button data-uv="image" type="button" aria-pressed="false">Image</button><select data-uv="image-source" aria-label="UV image reference"></select><span class="uv-image-status" role="status"></span></div><details class="uv-help" data-uv="help"><summary aria-label="UV Editor gesture and tool help">UV help</summary><div class="uv-help-body"><p>Tap an island to select it. <span class="uv-drag-hint">Pencil-drag selected island to move</span>.</p><p>Drag with a finger or drag the background to pan. Pinch to zoom. Two-finger tap: Undo. Three-finger tap: Redo. Fit shows the complete layout. Frame Island zooms to the selection without moving UVs.</p><p>Checker shows the 0–1 tile reference grid. Image shows the chosen map behind the UVs. Editing UVs moves the layout; texture images stay fixed.</p><p>Fit to tile centres and uniformly scales the selected island with a 2% margin. Pack all uses the chosen map size and pixel gutter between existing islands. Rotate charts may turn an island 90° to use more tile space. Atlas area is the sum of UV face areas in tile units, so stacked charts can exceed 100%. Overlapping faces counts distinct faces with positive-area UV intersection; touching borders do not count. Large layouts may exceed the bounded check. Shape stretch max compares the greatest and least UV scale within each surface triangle: 1× preserves shape; larger values indicate uneven scale or shear. Uniform island size changes do not affect it. Select an island to see its UV bounds, approximate pixel size and summed face area as a percentage of its bounding rectangle. Stacked faces can exceed 100%. It includes every face, even those outside the drawing preview. Texture images stay fixed. Equalize density matches average UV area to Base surface area; islands may overlap, so use Pack all afterward.</p><p>Exact Move / Scale / Rotate applies numeric changes to the selected island. Nudge moves the selected island one map pixel per tap at the chosen Map size. Back to 3D returns to the existing UV tools.</p></div></details><div class="uv-summary" aria-live="polite"></div><div class="uv-top"><span class="uv-selection" aria-live="polite"></span><span class="uv-action-hint" role="status" aria-live="polite"></span><button data-uv="clear" type="button">Clear Selection</button><button data-uv="drag-move" type="button" aria-pressed="true">Move</button><button data-uv="drag-scale" type="button" aria-pressed="false">Scale</button><button data-uv="drag-rotate" type="button" aria-pressed="false">Rotate</button><button data-uv="frame-island" type="button" title="Zoom to the selected island without moving UVs">Frame Island</button><button data-uv="fit-tile" type="button" title="Centre and uniformly scale the selected island inside tile 0–1 with a 2% margin">Fit to tile</button><button data-uv="collect" type="button" title="Add or remove the selected island from the re-unwrap set">Add Island</button><button data-uv="merge" type="button" title="Re-unwrap the collected islands together within their combined bounds; join compatible adjacent faces">Re-unwrap Together</button><button data-uv="clear-set" type="button">Clear Set</button><output data-uv="set-count" aria-live="polite"></output><button data-uv="refine" type="button" title="Re-unwrap this island using Edge-mode seam marks; fit within its current bounds on an unpainted Base mesh">Re-unwrap Island</button><button data-uv="relax" type="button" aria-pressed="false">Relax Island</button><label>Map <select data-uv="pack-map" aria-label="Pack map size"><option value="1024">1024</option><option value="2048">2048</option></select></label><label>Gap <select data-uv="pack-gap" aria-label="Pack gap in pixels"><option value="2">2 px</option><option value="4">4 px</option><option value="8" selected>8 px</option><option value="16">16 px</option></select></label><label title="Allow 90° island rotation when it increases packing scale"><input data-uv="pack-rotate" type="checkbox"> Rotate charts</label><button data-uv="pack" type="button" title="Repack existing UV islands with the chosen minimum pixel gutter; texture images stay fixed">Pack all</button><button data-uv="density" type="button" title="Equalize average UV area per Base surface area across all islands; centres and images stay fixed. Islands may overlap: use Pack all afterward.">Equalize density</button><span class="uv-drag-status" role="status"></span></div><div class="uv-top uv-relax" data-uv="relax-panel" hidden><label>Strength <input data-uv="relax-strength" type="range" min="0" max="100" value="50" aria-label="UV Relax strength"></label><button data-uv="relax-original" type="button" aria-pressed="false">Show original</button><button data-uv="relax-clear" type="button">Clear pins</button><button data-uv="relax-cancel" type="button">Cancel</button><button data-uv="relax-apply" type="button">Apply Relax</button><output data-uv="relax-stretch" aria-live="off" title="Largest ratio of local UV scales on this island; 1× preserves shape"> </output></div><output data-uv="relax-message" role="status"></output><output data-uv="atlas-area" aria-live="polite"></output><div class="uv-canvas-wrap"></div><details><summary>Exact Move / Scale / Rotate</summary><div class="uv-numeric"><span>Selected island</span><label>ΔU <input data-uv="move-u" aria-label="UV U offset" type="number" step="any" value="0"></label><label>ΔV <input data-uv="move-v" aria-label="UV V offset" type="number" step="any" value="0"></label><button data-uv="move" type="button">Move</button><label title="Nudge distance in map pixels">Nudge <select data-uv="nudge-step" aria-label="Nudge distance"><option value="1">1 px</option><option value="5">5 px</option><option value="10">10 px</option></select></label><button data-uv="nudge-u-minus" type="button" aria-label="Nudge UV island one pixel left">U−</button><button data-uv="nudge-u-plus" type="button" aria-label="Nudge UV island one pixel right">U+</button><button data-uv="nudge-v-minus" type="button" aria-label="Nudge UV island one pixel down">V−</button><button data-uv="nudge-v-plus" type="button" aria-label="Nudge UV island one pixel up">V+</button><label>Scale × <input data-uv="scale-factor" aria-label="UV scale factor" type="number" step="any" value="1"></label><button data-uv="scale" type="button">Scale</button><label>Angle ° <input data-uv="rotate-degrees" aria-label="UV rotation angle in degrees" type="number" step="any" value="90"></label><button data-uv="rotate-exact" type="button">Rotate</button><span class="uv-input-status" role="status"></span></div></details><div class="uv-footer"></div>`;
 // Keep the existing nodes/listeners; only their workspace layer moves.
 (parent.parentElement||parent).appendChild(root);
 const help=root.querySelector('[data-uv="help"]');
 const area=root.querySelector('.uv-canvas-wrap'),summary=root.querySelector('.uv-summary'),atlasArea=root.querySelector('[data-uv="atlas-area"]'),footer=root.querySelector('.uv-footer');
 area.appendChild(canvas);footer.append(controls,note);
 let active=false,report=null,observer=null,ratio=1,penId=null,selectedIsland=null,stroke=null,projectionBounds=null,dragTool='move',checker=false,layoutFrame=null,atlasMeasurement=null,atlasPayload=null,overlapMeasurement=null,stretchMeasurement=null;
 let relax=null,stretchFrame=null;
 const uvControl=id=>root.querySelector(`[data-uv="${id}"]`);
 const frameIsland=uvControl('frame-island'),relaxStretch=uvControl('relax-stretch');
 const relaxButton=uvControl('relax'),relaxPanel=uvControl('relax-panel'),relaxStrength=uvControl('relax-strength'),relaxOriginal=uvControl('relax-original'),relaxApply=uvControl('relax-apply'),relaxClear=uvControl('relax-clear'),relaxMessage=uvControl('relax-message');
 function finishRelax(){
  if(stretchFrame!==null){window.cancelAnimationFrame?.(stretchFrame);stretchFrame=null;}
  relax=null;relaxStretch.textContent='';relaxPanel.hidden=true;relaxButton.setAttribute('aria-pressed','false');relaxMessage.textContent='';
 }
 function refreshRelaxStretch(){
  stretchFrame=null;
  if(!active||!relax)return;
  const {before,context,sample,island}=relax;
  const preview=sample.reason?null:sample.changed?measureUVStretch(context.mesh,{...context.payload,uvCorners:sample.uvCorners},report,{island}):before;
  relaxStretch.textContent=describeUVRelaxStretch(before,preview);
 }
 function requestRelaxStretch(){
  if(stretchFrame!==null)return;
  if(typeof window.requestAnimationFrame==='function')stretchFrame=window.requestAnimationFrame(refreshRelaxStretch);
  else refreshRelaxStretch();
 }
 function sampleRelax(){
  if(!relax)return;
  relax.settings={amount:Number(relaxStrength.value)/100,pins:[...relax.pins]};
  relax.sample=relax.plan.sample(relax.settings.amount,relax.settings.pins);
  relaxApply.disabled=!relax.sample.changed;
  relaxClear.disabled=!relax.pins.size;
  requestRelaxStretch();
  relaxMessage.textContent=relax.sample.reason||`Outline fixed · tap a point to pin/unpin at its original position · ${relax.pins.size} pinned${relax.sample.changed?'':' · no change at this strength'}`;
  draw();
 }
 function relaxTap(point){
  if(!relax){select(pick(point));return;}
  const {width,height}=size(),{x,y}=uvProjection(width,height,displayReport(),projectionOptions());
  let nearest=null,best=18;
  relax.plan.points.forEach(({p,rim},i)=>{
   if(rim)return;
   // An unpinned point is picked at its displayed preview position.
   const q=relaxPoint(i,p);
   const d=Math.hypot(x(q[0])-point.x,y(q[1])-point.y);
   if(d<best){nearest=i;best=d;}
  });
  if(nearest!==null){
   if(relax.pins.has(nearest))relax.pins.delete(nearest);else relax.pins.add(nearest);
   sampleRelax();
  }
 }
 relaxButton.addEventListener('click',()=>{
  if(!active||relaxButton.disabled)return;
  const wasOpen=!!relax;cancel();if(wasOpen){draw();return;}
  const context=getTransformContext(),plan=onRelax(undefined,context);
  if(!plan?.sample){relaxMessage.textContent=plan?.reason||'Relax is not available for this island.';return;}
  relax={context,plan,island:selectedIsland,before:measureUVStretch(context.mesh,context.payload,report,{island:selectedIsland}),pins:new Set(),original:false};
  relaxStrength.value='50';relaxOriginal.setAttribute('aria-pressed','false');relaxButton.setAttribute('aria-pressed','true');relaxPanel.hidden=false;
  sampleRelax();
 });
 relaxStrength.addEventListener('input',sampleRelax);
 relaxOriginal.addEventListener('click',()=>{if(!relax)return;relax.original=!relax.original;relaxOriginal.setAttribute('aria-pressed',String(relax.original));draw();});
 relaxClear.addEventListener('click',()=>{if(!relax)return;relax.pins.clear();sampleRelax();});
 uvControl('relax-cancel').addEventListener('click',()=>{finishRelax();draw();});
 relaxApply.addEventListener('click',()=>{
  if(!active||!relax||relaxApply.disabled)return;
  const result=onRelax(relax.settings,relax.context);
  if(result?.changed){finishRelax();relaxMessage.textContent='UV island relaxed. Undo restores the original.';draw();}
  else relaxMessage.textContent=result?.reason||'Could not apply Relax.';
 });
 function relaxPoint(i,p){return !relax.original&&relax.sample?.changed?relax.sample.points[i]:p;}
 const moveU=root.querySelector('[data-uv="move-u"]'),moveV=root.querySelector('[data-uv="move-v"]'),factor=root.querySelector('[data-uv="scale-factor"]'),angle=root.querySelector('[data-uv="rotate-degrees"]'),exactRotate=root.querySelector('[data-uv="rotate-exact"]'),moveButton=root.querySelector('[data-uv="move"]'),scaleButton=root.querySelector('[data-uv="scale"]'),inputStatus=root.querySelector('.uv-input-status');
 const dragMove=root.querySelector('[data-uv="drag-move"]'),dragScale=root.querySelector('[data-uv="drag-scale"]'),dragRotate=root.querySelector('[data-uv="drag-rotate"]'),dragStatus=root.querySelector('.uv-drag-status'),dragHint=root.querySelector('.uv-drag-hint');
 const checkerButton=root.querySelector('[data-uv="checker"]');
 checkerButton.addEventListener('click',()=>{if(!active)return;cancel();checker=!checker;checkerButton.setAttribute('aria-pressed',String(checker));draw();});
 const imageButton=root.querySelector('[data-uv="image"]'),imageSource=root.querySelector('[data-uv="image-source"]'),imageStatus=root.querySelector('.uv-image-status');
 let imageChoices=null;
 const imagePreview=createUVImagePreview({resolveChoices:(payload,options,slots)=>payload?.source==='nomad'?nativeImageChoices(payload,options,slots):importedUVImageChoices(payload,options,slots),slots:['color','normal','emissive','roughness','metalness','occlusion','alpha','cutout','opacity','displacement'],changed:()=>{syncImageControls();draw();}});
 function syncImageControls(){
  const state=imagePreview.view;imageButton.disabled=!state.choices.length;imageButton.setAttribute('aria-pressed',String(state.enabled));imageSource.disabled=!state.enabled||state.choices.length<2;imageSource.hidden=state.choices.length<2;imageStatus.textContent=state.status;
  if(imageChoices!==state.choices){imageChoices=state.choices;imageSource.innerHTML='';for(let i=0;i<state.choices.length;i++){const option=document.createElement('option');option.value=String(i);option.textContent=state.choices[i].label;imageSource.appendChild(option);}}
  imageSource.value=String(state.index);
 }
 imageButton.addEventListener('click',()=>{if(!active)return;cancel();imagePreview.enable(!imagePreview.view.enabled);});
 imageSource.addEventListener('change',()=>{if(!active)return;cancel();imagePreview.choose(Number(imageSource.value));});
 const fitTile=root.querySelector('[data-uv="fit-tile"]'),packAll=root.querySelector('[data-uv="pack"]'),equalDensity=root.querySelector('[data-uv="density"]');
 const refine=root.querySelector('[data-uv="refine"]');
 let refineRequest=null;
 const collected=new Set();
 const collect=root.querySelector('[data-uv="collect"]'),merge=root.querySelector('[data-uv="merge"]'),clearSet=root.querySelector('[data-uv="clear-set"]'),setCount=root.querySelector('[data-uv="set-count"]');
 collect.addEventListener('click',()=>{
  if(!active||collect.disabled)return;
  cancel();
  if(collected.has(selectedIsland))collected.delete(selectedIsland);else collected.add(selectedIsland);
  showSelection();draw();
 });
 clearSet.addEventListener('click',()=>{cancel();collected.clear();showSelection();draw();});
 const selection=root.querySelector('.uv-selection'),clear=root.querySelector('[data-uv="clear"]');
 const nudges=[['u-minus',-1,0],['u-plus',1,0],['v-minus',0,-1],['v-plus',0,1]].map(([name,u,v])=>({button:root.querySelector(`[data-uv="nudge-${name}"]`),u,v}));
 const nudgeStep=root.querySelector('[data-uv="nudge-step"]');
 const syncNudgeLabels=()=>{const step=Number(nudgeStep?.value)||1;for(const {button,u,v} of nudges)button.setAttribute('aria-label',`Nudge UV island ${step} ${step===1?'pixel':'pixels'} ${u<0?'left':u>0?'right':v<0?'down':'up'}`);};
 nudgeStep?.addEventListener('change',syncNudgeLabels);syncNudgeLabels();
 function syncAtlasMetric(){
  const m=atlasMeasurement,b=measureUVIsland(atlasPayload,report,selectedIsland),fill=b?measureUVIslandFill(atlasPayload,report,selectedIsland):null,mapSize=Number(root.querySelector('[data-uv="pack-map"]').value||1024);
  const overlap=overlapMeasurement?.state==='ready'?` · Overlapping faces ${overlapMeasurement.faces}`:overlapMeasurement?.state==='limit'?' · Overlap check too large':'';
  const stretch=stretchMeasurement?.state==='ready'?` · Shape stretch max ${stretchMeasurement.ratio.toFixed(2)}×${stretchMeasurement.face===null?'':` (face ${stretchMeasurement.face+1})`}`:stretchMeasurement?.state==='collapsed'?` · Collapsed UV on face ${stretchMeasurement.face+1}`:stretchMeasurement?.state==='limit'?' · Stretch check too large':'';
  const total=m?`UV area sum ${m.percentage.toFixed(1)}% · ${m.islands} island${m.islands===1?'':'s'}${m.outsideCorners?` · ${m.outsideCorners} corner${m.outsideCorners===1?'':'s'} outside tile`:''}${overlap}${stretch}`:'';
  const islandStretch=b&&stretchMeasurement?.state==='ready'?` · island shape stretch ${stretchMeasurement.byIsland[selectedIsland].toFixed(2)}×`:'';
  atlasArea.textContent=total+(b?` · Island ${selectedIsland+1}: U ${b.minU.toFixed(3)}–${b.maxU.toFixed(3)}, V ${b.minV.toFixed(3)}–${b.maxV.toFixed(3)} · ${Math.round((b.maxU-b.minU)*mapSize)} × ${Math.round((b.maxV-b.minV)*mapSize)} px at ${mapSize}${fill?` · bounds fill sum ${fill.percentage.toFixed(1)}%`:''}${islandStretch}`:'');
 }
 root.querySelector('[data-uv="pack-map"]').addEventListener('change',syncAtlasMetric);
 function showSelection(){syncAtlasMetric();frameIsland.disabled=selectedIsland===null||report?.state!=='ready';relaxButton.disabled=!!refineRequest||selectedIsland===null||!canEdit();collect.disabled=!!refineRequest||selectedIsland===null||!canEdit();merge.disabled=!!refineRequest||collected.size<2||!canEdit();clearSet.disabled=!collected.size;collect.textContent=collected.has(selectedIsland)?'Remove Island':'Add Island';setCount.textContent=collected.size?collected.size+' islands collected':'';refine.disabled=!!refineRequest||selectedIsland===null||!canEdit();equalDensity.disabled=packAll.disabled=!canEdit()||report?.state!=='ready'||!(report.islandCount>=1&&report.islandCount<=4096);selection.textContent=selectedIsland===null?'No island selected · Rotate / Flip affect whole layout':`Island ${selectedIsland+1} of ${report.islandCount} selected · Rotate / Flip affect this island`;root.querySelector('.uv-action-hint').textContent=report?.state!=='ready'?'UV layout unavailable.':!canEdit()?'Read-only UVs: choose an editable mesh to change the layout.':selectedIsland===null?'Tap an island to use Move, Scale, Rotate, Fit to tile or Re-unwrap. '+(packAll.disabled?'Pack all supports up to 4096 islands.':'Pack all remains available.'):'';clear.disabled=selectedIsland===null;for(const control of [moveU,moveV,factor,angle,moveButton,scaleButton,exactRotate,...nudges.map(n=>n.button),dragMove,dragScale,dragRotate,fitTile])control.disabled=selectedIsland===null||!canEdit();}
 function setDragTool(kind){cancel();dragTool=kind;dragMove.setAttribute('aria-pressed',String(kind==='move'));dragScale.setAttribute('aria-pressed',String(kind==='scale'));dragRotate.setAttribute('aria-pressed',String(kind==='rotate'));dragHint.textContent=kind==='rotate'?'Pencil-drag right = counterclockwise · left = clockwise':kind==='scale'?'Pencil-drag up to enlarge · down to shrink':'Pencil-drag selected island to move';draw();}
 dragMove.addEventListener('click',()=>setDragTool('move'));dragScale.addEventListener('click',()=>setDragTool('scale'));dragRotate.addEventListener('click',()=>setDragTool('rotate'));
 packAll.addEventListener('click',()=>{if(!active||packAll.disabled)return;const expected=getTransformContext();cancel();if(onTransform('pack',{mapSize:Number(root.querySelector('[data-uv="pack-map"]').value||1024),gutter:Number(root.querySelector('[data-uv="pack-gap"]').value||8),rotate:root.querySelector('[data-uv="pack-rotate"]').checked===true},undefined,expected)){projectionBounds=report.bounds;nav.fit();}draw();});
 equalDensity.addEventListener('click',()=>{if(!active||equalDensity.disabled)return;const expected=getTransformContext();cancel();if(onTransform('density',undefined,undefined,expected)){projectionBounds=report.bounds;nav.fit();}draw();});
 async function reUnwrap(together=false){
  if(!active||(together?merge:refine).disabled)return;
  cancel();
  const request={};refineRequest=request;showSelection();
  inputStatus.textContent=together?'Re-unwrapping collected islands…':'Re-unwrapping selected island…';
  try{
   const ids=together?[...collected].sort((a,b)=>a-b):selectedIsland;
   const message=await onTransform(together?'merge':'refine',ids,undefined,getTransformContext());
   if(active&&refineRequest===request)inputStatus.textContent=message||'Could not re-unwrap selection';
  }finally{if(refineRequest===request){refineRequest=null;showSelection();draw();}}
 }
 refine.addEventListener('click',()=>reUnwrap());
 merge.addEventListener('click',()=>reUnwrap(true));
 fitTile.addEventListener('click',()=>{if(!active||selectedIsland===null||!canEdit())return;const expected=getTransformContext();cancel();onTransform('fit',undefined,undefined,expected);draw();});
 function select(value){cancel();selectedIsland=value;showSelection();draw();}
 function numeric(kind){
  if(!active||selectedIsland===null||!canEdit())return;
  cancel();
  const values=kind==='move'?[moveU.value,moveV.value]:[kind==='rotate'?angle.value:factor.value];
  const numbers=values.map(v=>String(v??'').trim()===''?NaN:Number(v));
  if(numbers.some(v=>!Number.isFinite(v))||kind==='scale'&&numbers[0]<=0){inputStatus.textContent=kind==='move'?'Enter finite U / V offsets.':kind==='rotate'?'Enter a finite rotation angle.':'Enter a positive scale factor.';return;}
  inputStatus.textContent='';onTransform(kind,...numbers);
 }
 moveButton.addEventListener('click',()=>numeric('move'));scaleButton.addEventListener('click',()=>numeric('scale'));exactRotate.addEventListener('click',()=>numeric('rotate'));
 for(const {button,u,v} of nudges)button.addEventListener('click',()=>{
  if(!active||button.disabled||selectedIsland===null||!canEdit())return;
  const mapSize=Number(root.querySelector('[data-uv="pack-map"]').value||1024);
  const step=Number((root.querySelector('[data-uv="nudge-step"]')?.value||1));
  if(![1024,2048].includes(mapSize)||![1,5,10].includes(step))return;
  const expected=getTransformContext();cancel();inputStatus.textContent='';
  onTransform('move',u*step/mapSize,v*step/mapSize,expected);draw();
 });
 clear.addEventListener('click',()=>select(null));const captures=new Set();
 const size=()=>{const r=canvas.getBoundingClientRect();return {width:Math.max(1,r.width),height:Math.max(1,r.height)};};
 const displayReport=()=>projectionBounds?{...report,bounds:projectionBounds}:report;
 const projectionOptions=()=>({center:true,padding:24,view:nav.view});
 frameIsland.addEventListener('click',()=>{
  if(!active||frameIsland.disabled)return;
  const b=measureUVIsland(atlasPayload,report,selectedIsland);
  if(!b)return;
  const {width,height}=size(),{x,y}=uvProjection(width,height,displayReport(),{center:true,padding:24});
  cancel(false);nav.frame({left:x(b.minU),right:x(b.maxU),top:y(b.maxV),bottom:y(b.minV)});
 });
 const pick=point=>pickImportedUVIsland(size().width,size().height,displayReport(),point,projectionOptions());
 function draw(){if(!active||!report)return;dragStatus.textContent=stroke?.moved&&stroke.kind==='rotate'?`Rotate ${stroke.degrees.toFixed(1)}°`:stroke?.moved&&stroke.kind==='scale'?`Scale ×${stroke.factor.toFixed(2)}`:'';const base=displayReport(),uvs=relax&&!relax.original?relax.sample?.uvCorners:null;const shown=uvs?{...base,previewFaces:base.previewFaceIndices.map(fi=>uvs[fi])}:base;drawImportedUV(canvas,shown,{relaxPoints:relax?relax.plan.points.map(({p,rim},i)=>({p:relaxPoint(i,p),rim,pinned:relax.pins.has(i)})):[],center:true,padding:24*ratio,pixelRatio:ratio,checker,image:imagePreview.view.image,selectedIsland,selectedIslands:[...collected],previewOffset:stroke?.moved&&stroke.kind==='move'?stroke.delta:null,previewRotation:stroke?.moved&&stroke.kind==='rotate'?{centre:stroke.centre,degrees:stroke.degrees}:null,previewScale:stroke?.moved&&stroke.kind==='scale'?{centre:stroke.centre,factor:stroke.factor}:null,view:{zoom:nav.view.zoom,panX:nav.view.panX*ratio,panY:nav.view.panY*ratio}});}
 function history(action){if(!active)return;cancel();draw();onHistory(action);}
 const nav=createUVNavigation({size,changed:draw,undo:()=>history('undo'),redo:()=>history('redo'),tap:relaxTap});
 function resize(){if(!active)return;cancel(false);const s=size();ratio=Math.min(2,globalThis.devicePixelRatio||1,4096/s.width,4096/s.height);const w=Math.max(1,Math.round(s.width*ratio)),h=Math.max(1,Math.round(s.height*ratio));if(canvas.width!==w)canvas.width=w;if(canvas.height!==h)canvas.height=h;draw();}
 // Measure once more after the launch owner hides its source panel. Safari can
 // publish the visible layout one frame after hidden/stacking changes.
 function settleLayout(){
  if(typeof window.requestAnimationFrame!=='function')return;
  if(layoutFrame!==null)window.cancelAnimationFrame(layoutFrame);
  layoutFrame=window.requestAnimationFrame(()=>{layoutFrame=null;resize();});
 }
 const local=e=>{const r=canvas.getBoundingClientRect();return {x:e.clientX-r.left,y:e.clientY-r.top};};
 const consume=e=>{e.stopPropagation();if(e.cancelable)e.preventDefault();};
 // Extend the canvas's existing pointer owner. A Pencil stroke previews only;
 // the original transform transaction is called once on release, never per frame.
 canvas.addEventListener('pointerdown',e=>{
  if(!active||e.button>0)return;consume(e);
  if(e.pointerType==='touch'&&penId!==null)return;
  const p=local(e);
  if(e.pointerType==='pen'){
   cancel(false);penId=e.pointerId;
   if(!relax&&selectedIsland!==null&&canEdit()&&pick(p)===selectedIsland){
    const context=getTransformContext(),faces=dragTool!=='move'?report.faceIslands.flatMap((id,fi)=>id===selectedIsland?[fi]:[]):null;
    const centre=faces?importedUVIslandCentre(context?.payload?.uvCorners,faces):null;
    if(dragTool==='move'||centre)stroke={id:e.pointerId,start:p,report,island:selectedIsland,kind:dragTool,context,centre,factor:1,degrees:0,delta:{u:0,v:0},moved:false};
   }
  }
  if(!stroke)nav.down(e.pointerId,p.x,p.y,e.pointerType);
  try{canvas.setPointerCapture(e.pointerId);captures.add(e.pointerId);}catch{}
 });
 function preview(e){
  if(!stroke||stroke.id!==e.pointerId)return false;
  if(stroke.report!==report||stroke.island!==selectedIsland||!canEdit()){cancel();draw();return true;}
  const p=local(e);if(!Number.isFinite(p.x)||!Number.isFinite(p.y))return true;
  const dx=p.x-stroke.start.x,dy=p.y-stroke.start.y;
  stroke.moved||=(stroke.kind==='scale'?Math.abs(dy):stroke.kind==='rotate'?Math.abs(dx):Math.hypot(dx,dy))>4;
  if(stroke.kind==='rotate'){stroke.degrees=dx*.75;draw();return true;}
  if(stroke.kind==='scale'){stroke.factor=Math.max(.01,Math.min(100,2**(-dy/120)));draw();return true;}
  const delta=importedUVScreenDelta(size().width,size().height,displayReport(),dx,dy,projectionOptions());
  if(delta)stroke.delta=delta;else{cancel();draw();return true;}
  draw();return true;
 }
 canvas.addEventListener('pointermove',e=>{if(!active)return;consume(e);if(preview(e))return;const p=local(e);nav.move(e.pointerId,p.x,p.y);});
 canvas.addEventListener('pointerup',e=>{
  if(!active)return;consume(e);
  if(stroke?.id===e.pointerId){
   preview(e);const done=stroke;stroke=null;
   if(done?.moved&&done.report===report&&done.island===selectedIsland&&canEdit()){
    if(done.kind==='rotate')onTransform('rotate',done.degrees,undefined,done.context);else if(done.kind==='scale')onTransform('scale',done.factor,undefined,done.context);else onTransform('move',done.delta.u,done.delta.v,done.context);
   }
   draw();
  }else nav.up(e.pointerId);
  captures.delete(e.pointerId);if(penId===e.pointerId)penId=null;
  try{if(canvas.hasPointerCapture(e.pointerId))canvas.releasePointerCapture(e.pointerId);}catch{}
 });
 function cancel(closeRelax=true){if(closeRelax)finishRelax();stroke=null;nav.cancel();penId=null;const ids=[...captures];captures.clear();for(const id of ids)try{if(canvas.hasPointerCapture(id))canvas.releasePointerCapture(id);}catch{}}
 canvas.addEventListener('pointercancel',()=>{cancel(false);draw();});canvas.addEventListener('lostpointercapture',e=>{if(captures.has(e.pointerId)){cancel(false);draw();}});
 canvas.addEventListener('wheel',e=>{if(!active)return;consume(e);cancel(false);nav.zoomAt(local(e),Math.exp(Math.max(-2,Math.min(2,-e.deltaY*.0015))));},{passive:false});
 for(const type of ['pointerdown','pointermove','pointerup','pointercancel','click','dblclick'])root.addEventListener(type,e=>e.stopPropagation());
 for(const type of ['touchstart','touchmove','touchend','touchcancel'])root.addEventListener(type,e=>e.stopPropagation(),{passive:true});
 for(const [action,fn] of Object.entries({undo:()=>history('undo'),redo:()=>history('redo'),fit:()=>{cancel(false);projectionBounds=report?.bounds;nav.fit();},in:()=>{cancel(false);nav.zoomAt({x:size().width/2,y:size().height/2},1.25);},out:()=>{cancel(false);nav.zoomAt({x:size().width/2,y:size().height/2},.8);},done:()=>onDone()}))root.querySelector(`[data-uv="${action}"]`).addEventListener('click',fn);
 function key(e){if(!active)return;if(e.target?.closest?.('input,textarea,select,[contenteditable="true"]'))return;if(['Delete','Backspace'].includes(e.key)){e.preventDefault();e.stopImmediatePropagation();}else if(e.key==='Escape'){e.preventDefault();e.stopImmediatePropagation();if(relax){finishRelax();draw();}else if(help.open){help.open=false;help.querySelector('summary')?.focus?.();}else onDone();}else if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='z'){e.preventDefault();e.stopImmediatePropagation();history(e.shiftKey?'redo':'undo');}else if(!e.ctrlKey&&!e.metaKey&&!e.altKey&&!e.shiftKey&&selectedIsland!==null){const target={'ArrowLeft':'u-minus','ArrowRight':'u-plus','ArrowDown':'v-minus','ArrowUp':'v-plus'}[e.key];if(target){const button=root.querySelector(`[data-uv="nudge-${target}"]`);if(!button.disabled){e.preventDefault();e.stopImmediatePropagation();button.click();}}}}
 const api={get active(){return active;},get refinementIslands(){return [...collected].sort((a,b)=>a-b);},setReport(value,text){cancel();collected.clear();report=value;const context=getTransformContext();atlasPayload=context?.payload;atlasMeasurement=measureUVAtlas(atlasPayload,value);overlapMeasurement=measureUVOverlap(atlasPayload,value);stretchMeasurement=measureUVStretch(context?.mesh,atlasPayload,value);imagePreview.setPayload(active&&value?.state==='ready'?atlasPayload:null);if(!active)projectionBounds=value?.bounds;selectedIsland=null;showSelection();summary.textContent=text;draw();},get selectedIsland(){return selectedIsland;},retainSelection(faces){
  if(!Array.isArray(faces)||!faces.length||report?.state!=='ready'||!report.faceIslands)return;
  const id=report.faceIslands[faces[0]],current=report.faceIslands.flatMap((v,fi)=>v===id?[fi]:[]);
  if(Number.isInteger(id)&&current.length===faces.length&&current.every((fi,i)=>fi===faces[i]))select(id);
 },open(){if(report?.state!=='ready')return false;active=true;help.open=false;imagePreview.enable(false);imagePreview.setPayload(getTransformContext()?.payload);checker=false;checkerButton.setAttribute('aria-pressed','false');setDragTool('move');projectionBounds=report.bounds;moveU.value=moveV.value='0';factor.value='1';angle.value='90';inputStatus.textContent='';root.hidden=false;nav.fit();resize();settleLayout();if(typeof ResizeObserver!=='undefined'){observer??=new ResizeObserver(resize);observer.observe(area);}window.addEventListener('resize',resize);window.visualViewport?.addEventListener('resize',resize);window.addEventListener('keydown',key,true);return true;},close(){active=false;collected.clear();refineRequest=null;help.open=false;if(layoutFrame!==null){window.cancelAnimationFrame(layoutFrame);layoutFrame=null;}imagePreview.close();selectedIsland=null;showSelection();root.hidden=true;cancel();observer?.disconnect();window.removeEventListener('resize',resize);window.visualViewport?.removeEventListener('resize',resize);window.removeEventListener('keydown',key,true);},get view(){return {...nav.view};}};
 globalThis.__boxlabUVWorkspace=api;return api;
}
