import {arrayNativeUVSource,arrayNativeUVResult} from './array-native-uv.js?v=0.36.18.1075';
import * as THREE from 'three';
import {spatialGuideTurns} from './array-spatial-turns.js?v=0.36.18.1385';
import {GUIDE_SIZE,GUIDE_TWIST,exactGuideAppearance,guideItemPose} from './array-guide-pose.js?v=0.36.18.1388';
import './live-array-source-editor.js?v=0.36.18.1340';
import {createArrayRecipe,evaluateArray,reopenArray,arrayItemMatrix} from './live-array-core.js?v=0.36.18.1340';

const objectTools=document.querySelector('.mode-tools[data-mode-tools="object"]');
const status=document.querySelector('#selectionStatus');
const drawer=document.querySelector('#editDrawer');
const canvas=document.querySelector('#viewport');
const raycaster=new THREE.Raycaster();
const pointer=new THREE.Vector2();

const launchRow=document.createElement('div');
launchRow.className='outliner-actions linear-array-launch-row';
launchRow.style.gridTemplateColumns='1fr';
launchRow.innerHTML='<button id="linearArrayLaunchBtn" type="button" disabled>Array</button>';
objectTools?.appendChild(launchRow);

const controls=document.createElement('div');
controls.id='linearArraySession';
controls.className='boxlab-tool-session-shell linear-array-controls';
controls.hidden=true;
controls.innerHTML=`
  <div class="boxlab-tool-session-title"><span>Array</span><span class="boxlab-tool-session-subtitle">END transforms</span></div>
  <label id="linearArrayGuideRow" class="toggle-row" hidden><span>Guide</span><select id="linearArrayGuide" style="min-height:40px;max-width:100%"></select></label>
  <div id="linearArrayAlongHint" class="drawer-hint" hidden></div>
  <div id="linearArrayAlongControls" hidden>
    <button id="linearArrayReverseGuide" type="button" aria-pressed="false" style="min-height:40px">Reverse Curve</button>
    <label class="range-row">
      <span>Step along Curve</span>
      <input id="linearArrayGuidePitch" type="number" min="0.00001" step="any" inputmode="decimal" style="width:100%;min-height:40px;box-sizing:border-box"/>
      <span>units</span>
    </label>
    <label id="linearArrayFollowRow" class="toggle-row"><input id="linearArrayFollow" type="checkbox"/><span>Turn With Curve</span></label>
    <small id="linearArrayFollowHint" class="drawer-hint"></small>
    <label class="toggle-row" style="min-height:44px"><input id="linearArrayLinkGuide" type="checkbox"/><span>Linked Instances</span></label>
    <small id="linearArrayLinkHint" class="drawer-hint">Off: each copy is independent.</small>
    <button id="linearArrayFitGuide" type="button" style="min-height:40px">Fit Count to Ends</button>
    <details id="linearArrayGuideAppearance" style="padding:5px 0">
      <summary style="min-height:34px;cursor:pointer">Curve Appearance</summary>
      <div id="linearArrayGuideRamps">
        <div class="range-row" style="grid-template-columns:65px minmax(60px,1fr) 68px">
          <label for="linearArrayGuideSize">End Size</label>
          <input id="linearArrayGuideSize" type="range" min="${GUIDE_SIZE.min}" max="${GUIDE_SIZE.max}" step="1" value="100"/>
          <input id="linearArrayGuideSizeExact" aria-label="Exact End Size (%)" type="number" min="${GUIDE_SIZE.min}" max="${GUIDE_SIZE.max}" step="1" inputmode="numeric" value="100" style="width:100%;min-height:36px;box-sizing:border-box"/>
        </div>
        <div class="range-row" style="grid-template-columns:65px minmax(60px,1fr) 68px">
          <label for="linearArrayGuideTwist">End Twist</label>
          <input id="linearArrayGuideTwist" type="range" min="${GUIDE_TWIST.min}" max="${GUIDE_TWIST.max}" step="1" value="0"/>
          <input id="linearArrayGuideTwistExact" aria-label="Exact End Twist (degrees)" type="number" min="${GUIDE_TWIST.min}" max="${GUIDE_TWIST.max}" step="1" inputmode="decimal" value="0" style="width:100%;min-height:36px;box-sizing:border-box"/>
        </div>
        <small id="linearArrayGuideAppearanceHint" class="drawer-hint"></small>
        <button id="linearArrayResetAppearance" type="button" style="min-height:40px">Reset Size &amp; Twist</button>
      </div>
      <label class="toggle-row" style="min-height:42px"><input id="linearArrayGuideCentres" type="checkbox"/><span>Show Copy Centres</span></label>
    </details>
  </div>
  <label id="linearArrayLiveLabel" class="toggle-row"><input id="linearArrayLive" type="checkbox"/><span>Live · keep one editable object</span></label>
  <div id="linearArrayEndTools" class="outliner-actions" style="grid-template-columns:repeat(3,1fr)" hidden>
    <button type="button" data-array-transform="move" class="active">Move END</button>
    <button type="button" data-array-transform="rotate">Rotate END</button>
    <button type="button" data-array-transform="scale">Scale END</button>
  </div>
  <div id="linearArrayDirection">
  <div class="boxlab-tool-session-section">Direction</div>
  <div class="outliner-actions" style="grid-template-columns:repeat(4,1fr)">
    <button type="button" data-array-move="free" class="active">Free</button>
    <button type="button" data-array-move="x">X</button>
    <button type="button" data-array-move="y">Y</button>
    <button type="button" data-array-move="z">Z</button>
  </div>
  <button id="linearArrayReverseBtn" type="button" style="min-height:40px">Reverse Direction</button>
  </div>
  <div class="boxlab-tool-session-section">Copies</div>
  <label class="range-row">
    <span>Count</span>
    <input id="linearArrayCount" type="range" min="2" max="12" value="2" step="1"/>
    <output id="linearArrayCountOut">2</output>
  </label>
  <div class="outliner-actions" style="grid-template-columns:repeat(2,1fr)">
    <button id="linearArrayCountLess" type="button" aria-label="One fewer copy" style="min-height:40px">−1</button>
    <button id="linearArrayCountMore" type="button" aria-label="One more copy" style="min-height:40px">+1</button>
  </div>
  <div id="linearArrayDimensions">
  <label class="range-row">
    <span>Spacing</span>
    <input id="linearArraySpacing" type="number" min="0.00001" step="any" inputmode="decimal" style="width:100%;min-height:40px;box-sizing:border-box"/>
    <span>units</span>
  </label>
  <label class="toggle-row"><input id="linearArrayKeepSpacing" type="checkbox"/><span>Keep spacing when Count changes</span></label>
  <label class="range-row">
    <span>First to last</span>
    <input id="linearArraySpan" type="number" min="0.00001" max="1000000" step="any" inputmode="decimal" style="width:100%;min-height:40px;box-sizing:border-box"/>
    <span>units</span>
  </label>
  <div id="linearArrayGapControls">
    <label class="range-row">
      <span>Gap</span>
      <input id="linearArrayGap" type="number" step="any" inputmode="decimal" style="width:100%;min-height:40px;box-sizing:border-box"/>
      <span>units</span>
    </label>
    <button id="linearArrayZeroGap" type="button" style="min-height:40px">Zero Gap</button>
    <small id="linearArrayGapHint" class="drawer-hint">Measured along the row, between the projected ends of each copy.</small>
  </div>
  </div>
  <div id="linearArrayTransformValues" hidden style="display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:4px">
    ${['x','y','z'].map(axis=>`<label style="font-size:10px">${axis.toUpperCase()} <input data-array-value="${axis}" type="number" step="1" style="width:64px;font-size:11px"/></label>`).join('')}
  </div>
  <div id="linearArrayEndpointHint" class="drawer-hint">Drag the END copy. X/Y/Z places it on that axis; Free allows a free endpoint or arrow-constrained movement.</div>
  <button id="linearArrayResetEndBtn" type="button" hidden style="min-height:40px">Reset END Rotation &amp; Scale</button>
  <button id="linearArraySourceBtn" type="button" hidden title="Edit the original mesh while retaining this preview’s count and END transforms.">Edit Source</button>
  <button id="linearArrayConvertBtn" type="button" hidden title="Keep this preview as one ordinary mesh. Undo restores the Live Array.">Convert to Mesh</button>
  <div class="outliner-actions" style="grid-template-columns:repeat(2,1fr)">
    <button id="linearArrayCancelBtn" type="button">Cancel</button>
    <button id="linearArrayApplyBtn" class="boxlab-tool-session-primary" type="button">Apply Array</button>
  </div>
`;
objectTools?.appendChild(controls);

const launchButton=launchRow.querySelector('#linearArrayLaunchBtn');
const guideSelect=controls.querySelector('#linearArrayGuide');
const guideRow=controls.querySelector('#linearArrayGuideRow');
const alongHint=controls.querySelector('#linearArrayAlongHint');
const directionPanel=controls.querySelector('#linearArrayDirection');
const dimensions=controls.querySelector('#linearArrayDimensions');
const alongControls=controls.querySelector('#linearArrayAlongControls');
const reverseGuide=controls.querySelector('#linearArrayReverseGuide');
const guidePitchInput=controls.querySelector('#linearArrayGuidePitch');
const fitGuide=controls.querySelector('#linearArrayFitGuide');
const guideFollow=controls.querySelector('#linearArrayFollow');
const linkGuide=controls.querySelector('#linearArrayLinkGuide');
const linkHint=controls.querySelector('#linearArrayLinkHint');
const appearancePanel=controls.querySelector('#linearArrayGuideAppearance');
const guideRamps=controls.querySelector('#linearArrayGuideRamps');
const sizeRange=controls.querySelector('#linearArrayGuideSize'),sizeExact=controls.querySelector('#linearArrayGuideSizeExact');
const twistRange=controls.querySelector('#linearArrayGuideTwist'),twistExact=controls.querySelector('#linearArrayGuideTwistExact');
const resetAppearance=controls.querySelector('#linearArrayResetAppearance'),guideCentres=controls.querySelector('#linearArrayGuideCentres');
const appearanceHint=controls.querySelector('#linearArrayGuideAppearanceHint');
let guideEndSize=100,guideEndTwist=0;
const followHint=controls.querySelector('#linearArrayFollowHint');
let guidePlan=null,guidePitch=null,guideReversed=false;
const applyButton=controls.querySelector('#linearArrayApplyBtn');
const cancelButton=controls.querySelector('#linearArrayCancelBtn');
const convertButton=controls.querySelector('#linearArrayConvertBtn');
const sourceButton=controls.querySelector('#linearArraySourceBtn');
const countInput=controls.querySelector('#linearArrayCount');
const liveInput=controls.querySelector('#linearArrayLive');
const countOut=controls.querySelector('#linearArrayCountOut');
const spacingInput=controls.querySelector('#linearArraySpacing');
const keepSpacing=controls.querySelector('#linearArrayKeepSpacing');
const spanInput=controls.querySelector('#linearArraySpan');
const gapInput=controls.querySelector('#linearArrayGap');
const gapHint=controls.querySelector('#linearArrayGapHint');
const zeroGap=controls.querySelector('#linearArrayZeroGap');
const reverseButton=controls.querySelector('#linearArrayReverseBtn');
const resetEndButton=controls.querySelector('#linearArrayResetEndBtn');
const countLess=controls.querySelector('#linearArrayCountLess'),countMore=controls.querySelector('#linearArrayCountMore');
let previousCount=2;
const endpointHint=controls.querySelector('#linearArrayEndpointHint');
const endTools=controls.querySelector('#linearArrayEndTools');
const transformValues=controls.querySelector('#linearArrayTransformValues');
const transformButtons=[...controls.querySelectorAll('[data-array-transform]')];
const valueInputs=[...controls.querySelectorAll('[data-array-value]')];
const moveButtons=[...controls.querySelectorAll('[data-array-move]')];

let sessionSource=null,hiddenResult=null;
let moveMode='free',endTransform='move';
let endRotation=[0,0,0],endScale=[1,1,1],sessionPlacement=new THREE.Matrix4();
let endpoint=new THREE.Vector3(2.5,0,0);
let preview=null,previewArmed=false,previewObjectId=null,endpointDrag=null;

function traceCurveGuide(object){
  const profile=object?.curveProfile,mesh=object?.mesh,points=mesh?.vertices,closed=!!profile?.closed;
  if(profile?.version!==1||profile.output==='balloon'||object.visible===false||
     object.sourceId||object.settings?.subd||Object.values(object.settings?.mirror||{}).some(Boolean)||
     !points||points.length<(closed?3:2)||points.length>129||mesh.faces?.length||mesh.looseEdges?.size!==points.length-(closed?0:1))return null;
  const lengths=[0],origin=points[0],path=closed?[...points,origin]:points;
  for(let i=1;i<path.length;i++){
    if(!mesh.looseEdges.has(mesh.edgeKey(i-1,i%points.length)))return null;
    const length=path[i].distanceTo(path[i-1]),total=lengths[i-1]+length;
    if(!Number.isFinite(total)||length<1e-8||total>1e6)return null;
    lengths.push(total);
  }
  return {closed,lengths,points:path.map(p=>p.clone().sub(origin)),length:lengths.at(-1)};
}
function fittedGuideStep(trace,total){return trace.length/(trace.closed?total:total-1);}
function distributeAlongGuide(trace,total,pitch=null,tangents=null,samples=null){
  const {points,lengths,length}=trace;
  let segment=1;
  return Array.from({length:total},(_,i)=>{
    const distance=Math.min(length,(pitch??fittedGuideStep(trace,total))*i);
    while(segment<lengths.length-1&&lengths[segment]<distance)segment++;
    const vertexTolerance=Math.min(1e-8,(lengths[segment]-lengths[segment-1])*.1);
    const forward=segment<lengths.length-1&&Math.abs(distance-lengths[segment])<=vertexTolerance?segment+1:segment;
    samples?.push({segment:forward-1,distance});
    tangents?.push(points[forward].clone().sub(points[forward-1]).normalize());
    return points[segment-1].clone().lerp(points[segment],(distance-lengths[segment-1])/(lengths[segment]-lengths[segment-1]));
  });
}
function planarGuideTurns(points,tangents){
  const first=points[1].clone().sub(points[0]).normalize();
  const directions=points.slice(1).map((p,i)=>p.clone().sub(points[i]).normalize());
  let normal=null;
  for(const heading of directions){
    const cross=first.clone().cross(heading);
    if(cross.lengthSq()>1e-12){normal=cross.normalize();break;}
  }
  if(!normal)return directions.every(d=>d.dot(first)>.999999)?tangents.map(()=>new THREE.Quaternion()):null;
  if(directions.some(d=>Math.abs(d.dot(normal))>1e-6))return null;
  return tangents.map(heading=>new THREE.Quaternion().setFromAxisAngle(normal,
    Math.atan2(normal.dot(first.clone().cross(heading)),first.dot(heading))));
}
function reverseGuideTrace(trace){
  const end=trace.points.at(-1),length=trace.length;
  return {closed:trace.closed,length,points:trace.points.slice().reverse().map(p=>p.clone().sub(end)),lengths:trace.lengths.slice().reverse().map(s=>length-s)};
}
function exactGuideCount(length,step,closed=false){
  if(!Number.isFinite(step)||step<1e-5||step>length)return null;
  const ratio=length/step;
  const count=closed?Math.ceil(ratio-1e-9):Math.floor(ratio+1e-9)+1;
  return count>=2&&count<=12?count:null;
}
function guideSourceAllowed(o){
  return !!(o?.mesh?.faces?.length&&!o.sourceId&&!o.locked&&o.kind!=='reference'&&!o.arrayRecipe&&!o.booleanRecipe&&!o.curveProfile&&
    !o.glbPassthrough&&!o.mesh.uvs&&!o.mesh.faceUVs&&!o.mesh.uvLayers&&!o.mesh.materialSlots&&!o.materials&&!o.textures&&
    !o.colourPaint&&!o.roughnessPaint&&!o.metalnessPaint&&!o.opacityPaint&&!o.settings?.subd&&!Object.values(o.settings?.mirror||{}).some(Boolean));
}
function initializeGuides(object){
  guidePlan=null;guidePitch=null;guideReversed=false;guideFollow.checked=false;linkGuide.checked=false;
  guideEndSize=100;guideEndTwist=0;guideCentres.checked=false;appearancePanel.open=false;
  const option=(text,value)=>{const el=document.createElement('option');el.textContent=text;el.value=value;return el;};
  const options=[option('Straight (no guide)','')];
  if(guideSourceAllowed(object)){
    for(const guide of manager()?.objects||[]){
      if(guide.id!==object.id&&traceCurveGuide(guide))options.push(option(guide.name||(guide.curveProfile.closed?'Closed Curve':'Open Curve'),String(guide.id)));
    }
  }
  guideSelect.replaceChildren(...options);guideSelect.value='';
  guideRow.hidden=options.length<2;guideRow.style.display=guideRow.hidden?'none':'';
}
function updateGuidePlan(){
  guidePlan=null;
  if(!guideSelect.value||!guideSourceAllowed(activeObject()))return;
  const guide=manager()?.objects?.find(o=>String(o.id)===guideSelect.value);
  let trace=traceCurveGuide(guide);
  if(!trace)return;
  if(guideReversed)trace=reverseGuideTrace(trace);
  if(guidePitch!==null){
    const total=exactGuideCount(trace.length,guidePitch,trace.closed);
    if(!total)return;
    countInput.value=String(total);previousCount=total;syncCount();
  }
  const tangents=[],samples=[],offsets=distributeAlongGuide(trace,count(),guidePitch,tangents,samples);
  const turns=planarGuideTurns(trace.points,tangents)??spatialGuideTurns(trace,samples);
  if(!turns)guideFollow.checked=false;
  guidePlan={...trace,offsets,tangents,turns,orient:guideFollow.checked&&!!turns};

}
function manager(){return globalThis.__boxlabObjectManager;}
function state(){return globalThis.__boxlabBridgeState;}
function camera(){return state()?.camera||null;}
function orbitControls(){return state()?.controls||null;}
function activeObject(){const m=manager();return m?.objects?.find(o=>o.id===m.activeId)||null;}
function mode(){return globalThis.__boxlabSelectionBridge?.mode?.()||document.querySelector('#selectionModes button.active')?.dataset?.mode||'face';}
function count(){return Math.max(2,Math.min(12,Math.round(Number(countInput?.value)||2)));}
function setStatus(text){if(status)status.textContent=text;}
function syncCount(){
  const total=count();
  countOut.textContent=String(total);
  countLess.disabled=total<=2;countMore.disabled=total>=12;
}
const displayLength=value=>String(Number(value.toPrecision(8)));
function syncSpacing(force=false){
  const length=endpoint.length();
  if(force||document.activeElement!==spacingInput)spacingInput.value=displayLength(length/(count()-1));
  if(force||document.activeElement!==spanInput)spanInput.value=displayLength(length);
}
function resizeEndpoint(length){
  if(!Number.isFinite(length)||length<1e-5||length>1e6)return false;
  if(endpoint.length()>=1e-8)endpoint.setLength(length);
  else endpoint.copy(axisVector(moveMode==='free'?'x':moveMode)).multiplyScalar(length);
  return true;
}
function changeCount(){
  if(!previewArmed)return;
  const total=count();
  if(total!==previousCount&&keepSpacing.checked&&!guideSelect.value){
    const length=endpoint.length()*(total-1)/(previousCount-1);
    if(!resizeEndpoint(length)){
      countInput.value=String(previousCount);syncCount();syncSpacing();
      setStatus('Keep spacing would place the END outside the supported range.');
      return;
    }
  }
  if(guideSelect.value&&total!==previousCount)guidePitch=null;
  previousCount=total;syncCount();updateGuidePlan();buildPreview();
}
function endpointLength(){return endpoint.length();}
function sourceMesh(){return sessionSource||activeObject()?.mesh;}
function localEndpoint(){
  const inverse=sessionPlacement.clone().invert();
  return endpoint.clone().applyMatrix4(inverse).sub(new THREE.Vector3().applyMatrix4(inverse));
}
function projectedSourceWidth(vertices,endpoint,matrix){
  const length=endpoint.length();
  if(length<1e-8||!Number.isFinite(length)||!vertices?.length)return NaN;
  const {x,y,z}=endpoint;
  const m=matrix.elements;
  const a=(m[0]*x+m[1]*y+m[2]*z)/length;
  const b=(m[4]*x+m[5]*y+m[6]*z)/length;
  const c=(m[8]*x+m[9]*y+m[10]*z)/length;
  let min=Infinity,max=-Infinity;
  for(const p of vertices){
    const q=a*p.x+b*p.y+c*p.z;
    min=Math.min(min,q);max=Math.max(max,q);
  }
  return max-min;
}
function gapWidth(){
  if(liveInput.checked&&(endRotation.some(v=>v!==0)||endScale.some(v=>v!==1)))return NaN;
  return projectedSourceWidth(sourceMesh()?.vertices,endpoint,sessionPlacement);
}
function syncGap(force=false){
  const width=gapWidth(),usable=Number.isFinite(width)&&width>=1e-5;
  gapInput.disabled=!usable;
  zeroGap.disabled=!usable||width*(count()-1)>1e6;
  if(force||document.activeElement!==gapInput){
    const gap=endpoint.length()/(count()-1)-width;
    gapInput.value=usable?displayLength(Math.abs(gap)<1e-9?0:gap):'';
  }
  gapHint.textContent=usable?'Measured along the row. Negative values indicate overlap along that direction.':'Gap needs a direction, a nonzero width and matching copy rotation and scale.';
}
function transformOptions(){return{rotation:endRotation,scale:endScale,placement:sessionPlacement.elements};}
function endpointCentre(){return new THREE.Box3().setFromPoints(sourceMesh().vertices).getCenter(new THREE.Vector3()).applyMatrix4(sessionPlacement).add(endpoint);}
function axisVector(axis){const direction=new THREE.Vector3();direction[axis]=1;return direction;}
function endAxis(axis){return axisVector(axis).transformDirection(sessionPlacement);}
function syncEndTools(){
  const live=!!liveInput?.checked;
  if(convertButton)convertButton.hidden=!live||!activeObject()?.arrayRecipe;
  if(sourceButton)sourceButton.hidden=!live||!activeObject()?.arrayRecipe;
  if(endpointHint)endpointHint.textContent=endTransform==='rotate'?'Drag the END rotation ring · XYZ values are degrees · rotation grows from original to END.':endTransform==='scale'?'Drag END for uniform scale in Free, or an axis cube · XYZ values are scale factors · size grows from original to END.':'Drag the END copy. X/Y/Z places it on that axis; Free allows a free endpoint or arrow-constrained movement.';
  if(endTools)endTools.hidden=!live;
  const along=!!guideSelect.value;
  directionPanel.hidden=dimensions.hidden=along;
  controls.querySelector('#linearArrayLiveLabel').style.display=along?'none':'';
  alongHint.hidden=alongControls.hidden=!along;
  const pitch=guidePlan?(guidePitch??fittedGuideStep(guidePlan,count())):null;
  const unused=guidePlan?Math.max(0,guidePlan.length-(count()-1)*pitch):0;
  const tail=guidePlan?.closed?' · closing step '+displayLength(unused):unused>1e-6?' · '+displayLength(unused)+' unused at end':'';
  alongHint.textContent=guidePlan?(guidePlan.closed?'Loop: ':'Path: ')+displayLength(guidePlan.length)+' units · '+displayLength(pitch)+' between copies along the curve'+tail+(guidePlan.orient?' · copies turn along the curve.':' · copies keep their orientation.'):'The selected Curve is no longer available.';
  fitGuide.textContent=guidePlan?.closed?'Fit Count Around Loop':'Fit Count to Ends';
  if(document.activeElement!==guidePitchInput)guidePitchInput.value=pitch===null?'':displayLength(pitch);
  guideFollow.disabled=!guidePlan?.turns;
  linkGuide.disabled=!guidePlan||!manager()?.linkedDuplicateObject||!manager()?.validateBasicProjectLinks;
  guideRamps.hidden=!guidePlan||guidePlan.closed;
  sizeRange.value=String(guideEndSize);twistRange.value=String(guideEndTwist);
  if(document.activeElement!==sizeExact)sizeExact.value=String(guideEndSize);
  if(document.activeElement!==twistExact)twistExact.value=String(guideEndTwist);
  twistExact.disabled=twistRange.disabled=!guidePlan?.orient;
  resetAppearance.disabled=guideEndSize===100&&guideEndTwist===0;
  appearanceHint.textContent=guidePlan?.orient?'Exact values are % and degrees. Changes build toward the last copy.':'End Size uses %. Turn With Curve enables twist in degrees.';
  linkHint.textContent=linkGuide.checked?'Mesh edits update all linked blocks. Their curve placement stays put.':'Off: each copy is independent.';
  followHint.textContent=guidePlan?.turns?'The first block keeps its heading. Copies rotate with the direction of the guide.':'Turning cannot follow a near-180° reversal. Round that bend or leave turning off.';
  reverseGuide.disabled=!guidePlan;guidePitchInput.disabled=!guidePlan;fitGuide.disabled=!guidePlan||guidePitch===null;
  reverseGuide.setAttribute('aria-pressed',String(guideReversed));
  reverseGuide.textContent=guideReversed?'Restore Curve Direction':'Reverse Curve';
  applyButton.disabled=along&&!guidePlan;
  if(endpointHint)endpointHint.hidden=along;
  reverseButton.disabled=endpoint.lengthSq()<1e-16;
  resetEndButton.hidden=!live;
  resetEndButton.disabled=endRotation.every(v=>v===0)&&endScale.every(v=>v===1);
  if(transformValues)transformValues.hidden=!live||endTransform==='move';
  transformButtons.forEach(b=>b.classList.toggle('active',b.dataset.arrayTransform===endTransform));
  moveButtons.forEach(b=>{b.hidden=endTransform==='rotate'&&b.dataset.arrayMove==='free';b.classList.toggle('active',b.dataset.arrayMove===moveMode);});
  valueInputs.forEach((input,i)=>{input.value=String(endTransform==='rotate'?endRotation[i]:endScale[i]);input.step=endTransform==='rotate'?'1':'.05';input.min=endTransform==='rotate'?'-3600':'.05';input.max=endTransform==='rotate'?'3600':'20';input.title=`END ${endTransform==='rotate'?'rotation (degrees)':'scale factor'} ${input.dataset.arrayValue.toUpperCase()}`;});
}
function endpointText(){
  return `Δ ${endpoint.x.toFixed(2)}, ${endpoint.y.toFixed(2)}, ${endpoint.z.toFixed(2)}`;
}

function disposePreview(){
  if(preview?.parent)preview.parent.remove(preview);
  if(preview){
    const geometries=new Set(),materials=new Set();
    preview.traverse?.(node=>{
      if(node.geometry)geometries.add(node.geometry);
      if(Array.isArray(node.material))node.material.forEach(m=>m&&materials.add(m));
      else if(node.material)materials.add(node.material);
    });
    geometries.forEach(g=>g.dispose?.());
    materials.forEach(m=>m.dispose?.());
  }
  preview=null;
}
function toolSession(){return globalThis.__boxlabToolSession||null;}
function beginArraySession(){
  controls.hidden=false;
  toolSession()?.begin?.({id:'array',title:'Array',node:controls,subtitle:'Direction · Count · Apply'});
}
function endArraySession(){
  controls.hidden=true;
  toolSession()?.end?.('array');
}
function endEndpointDrag(){
  if(!endpointDrag)return;
  const pointerId=endpointDrag.pointerId;
  const ctl=orbitControls();
  if(ctl)ctl.enabled=endpointDrag.controlsWereEnabled;
  if(canvas?.hasPointerCapture?.(pointerId))canvas.releasePointerCapture?.(pointerId);
  endpointDrag=null;
}
function restoreResult(){
  if(hiddenResult){hiddenResult=null;document.querySelector('#cageToggle')?.dispatchEvent(new Event('change',{bubbles:true}));}
}
function cancelPreview({silent=false}={}){
  endEndpointDrag();
  disposePreview();previewArmed=false;previewObjectId=null;sessionSource=null;restoreResult();endArraySession();
  if(!silent)setStatus('Array preview cancelled');
}
function buildPreview(){
  syncEndTools();
  if(!previewArmed)return false;
  const object=activeObject(),scene=state()?.scene;
  if(!object||object.id!==previewObjectId||!scene){cancelPreview({silent:true});return false;}
  syncSpacing();syncGap();
  disposePreview();
  const geometry=(sessionSource||object.mesh)?.triangulatedGeometry?.();
  if(!geometry)return false;

  const group=new THREE.Group();
  const total=count();
  const anchor=guidePlan?endpointCentre().sub(endpoint):null;
  if(guidePlan){
    const path=new THREE.BufferGeometry().setFromPoints(guidePlan.points.map(p=>p.clone().add(anchor)));
    const line=new THREE.Line(path,new THREE.LineBasicMaterial({color:0x62d8ff,transparent:true,opacity:.7,depthWrite:false}));
    line.name='BoxLab Array guide';group.add(line);
    if(guideCentres.checked){
      const geometry=new THREE.BufferGeometry().setFromPoints(guidePlan.offsets.map(p=>p.clone().add(anchor)));
      const dots=new THREE.Points(geometry,new THREE.PointsMaterial({color:0xffc56a,size:8,sizeAttenuation:false,depthTest:false,depthWrite:false,toneMapped:false}));
      dots.name='BoxLab Array copy centres';dots.renderOrder=17;dots.raycast=()=>{};group.add(dots);
    }
  }
  for(let i=hiddenResult?0:1;i<total;i++){
    const isEndpoint=i===total-1;
    const fillMaterial=new THREE.MeshBasicMaterial({
      color:0x62d8ff,transparent:true,opacity:isEndpoint?.28:.11,side:THREE.DoubleSide,depthWrite:false
    });
    const wireMaterial=new THREE.MeshBasicMaterial({
      color:0x62d8ff,transparent:true,opacity:isEndpoint?.9:.42,side:THREE.DoubleSide,wireframe:true,depthWrite:false
    });
    const fill=new THREE.Mesh(geometry,fillMaterial),wire=new THREE.Mesh(geometry,wireMaterial);
    const t=i/(total-1);
    const offset=guidePlan?guidePlan.offsets[i]:endpoint.clone().multiplyScalar(t);
    if(liveInput?.checked){
      const matrix=arrayItemMatrix(sourceMesh(),t,localEndpoint().toArray(),transformOptions());
      fill.matrixAutoUpdate=wire.matrixAutoUpdate=false;fill.matrix.copy(matrix);wire.matrix.copy(matrix);
    }else if(guidePlan){
      const {position,rotation,scale}=guideItemPose(guidePlan,i,anchor,guideEndSize,guideEndTwist);
      for(const object of [fill,wire]){object.position.copy(position);object.quaternion.copy(rotation);object.scale.copy(scale);}
    }else{fill.position.copy(offset);wire.position.copy(offset);}
    fill.userData.arrayIndex=i;wire.userData.arrayIndex=i;
    fill.userData.arrayEndpoint=isEndpoint;wire.userData.arrayEndpoint=isEndpoint;
    fill.renderOrder=isEndpoint?12:10;wire.renderOrder=isEndpoint?13:11;
    group.add(fill,wire);
  }
  const center=endpointCentre();
  const length=Math.max(.2,(camera()?.position.distanceTo(center)||5)*.12);
  if(!guidePlan&&liveInput?.checked&&endTransform==='rotate'){
    for(const [axis,color] of [['x',0xef6b72],['y',0x71d984],['z',0x719eef]]){
      if(moveMode!==axis)continue;
      const ring=new THREE.Mesh(new THREE.TorusGeometry(length*.8,length*.045,8,64),new THREE.MeshBasicMaterial({color,depthTest:false,depthWrite:false}));
      ring.position.copy(center);ring.quaternion.setFromUnitVectors(new THREE.Vector3(0,0,1),endAxis(axis));ring.userData.arrayAxis=axis;ring.renderOrder=15;group.add(ring);
    }
  }else if(!guidePlan) for(const [axis,color] of [['x',0xef6b72],['y',0x71d984],['z',0x719eef]]){
    if(moveMode!=='free'&&moveMode!==axis)continue;
    const direction=endTransform==='scale'?endAxis(axis):axisVector(axis);
    if(liveInput?.checked&&endTransform==='scale'){
      const handle=new THREE.Mesh(new THREE.BoxGeometry(length*.2,length*.2,length*.2),new THREE.MeshBasicMaterial({color,depthTest:false,depthWrite:false}));
      handle.position.copy(center).addScaledVector(direction,length);handle.userData.arrayAxis=axis;handle.renderOrder=15;group.add(handle);
    }else{
      const arrow=new THREE.ArrowHelper(direction,center,length,color,length*.24,length*.12);
      arrow.traverse(node=>{node.userData.arrayAxis=axis;node.renderOrder=15;if(node.material){node.material.depthTest=false;node.material.depthWrite=false;}});
      group.add(arrow);
    }
  }
  preview=group;
  preview.name='BoxLab Linear Array Endpoint Preview';
  preview.userData.boxlabLinearArrayPreview=true;
  scene.add(preview);
  setStatus(guidePlan?'Array along Curve · Source stays first · Apply Array':`Array preview • ${count()} total • ${endpointText()} • move END copy (${moveMode.toUpperCase()}) • Apply Array`);
  return true;
}
function pointerNdc(event){
  const rect=canvas?.getBoundingClientRect();
  if(!rect||!rect.width||!rect.height)return false;
  pointer.x=((event.clientX-rect.left)/rect.width)*2-1;
  pointer.y=-((event.clientY-rect.top)/rect.height)*2+1;
  return true;
}
function screenAxis(point,axisVector){
  const cam=camera(),rect=canvas?.getBoundingClientRect();
  if(!cam||!rect||!point)return null;
  const distance=Math.max(.01,cam.position.distanceTo(point));
  const probe=Math.max(distance*.08,.05);
  const a=point.clone().project(cam),b=point.clone().addScaledVector(axisVector,probe).project(cam);
  const dx=(b.x-a.x)*rect.width*.5,dy=-(b.y-a.y)*rect.height*.5;
  const length=Math.hypot(dx,dy);
  if(length<4)return null;
  const worldPerPixel=cam.isPerspectiveCamera
    ?(2*distance*Math.tan(THREE.MathUtils.degToRad(cam.fov*.5)))/Math.max(1,rect.height)
    :Math.max(.0001,(cam.top-cam.bottom)/Math.max(1,rect.height));
  return{x:dx/length,y:dy/length,worldPerPixel};
}
function worldPointOnViewPlane(event,plane){
  const cam=camera();
  if(!cam||!pointerNdc(event))return null;
  raycaster.setFromCamera(pointer,cam);
  return raycaster.ray.intersectPlane(plane,new THREE.Vector3());
}
function hitPreview(event){
  if(!previewArmed||guidePlan||!preview||!camera()||!pointerNdc(event))return null;
  raycaster.setFromCamera(pointer,camera());
  raycaster.params.Line.threshold=Math.max(.015,(camera().position.distanceTo(new THREE.Box3().setFromPoints((sessionSource||activeObject().mesh).vertices).getCenter(new THREE.Vector3()).add(endpoint)))*.006);
  preview.updateMatrixWorld(true);
  const hits=raycaster.intersectObject(preview,true);
  return hits.find(item=>item.object?.userData?.arrayAxis)||hits.find(item=>item.object?.userData?.arrayEndpoint===true)||null;
}
function beginEndpointDrag(event){
  if(event.target!==canvas||!previewArmed||!preview||endpointDrag||(event.pointerType==='mouse'&&event.button!==0))return false;
  const cam=camera();
  if(!cam||!pointerNdc(event))return false;
  const hit=hitPreview(event);
  if(!hit)return false;

  const ctl=orbitControls();
  const drag={
    pointerId:event.pointerId,startX:event.clientX,startY:event.clientY,
    startEndpoint:endpoint.clone(),startRotation:[...endRotation],startScale:[...endScale],transform:liveInput?.checked?endTransform:'move',controlsWereEnabled:ctl?.enabled!==false,mode:hit.object?.userData?.arrayAxis||moveMode
  };
  if(drag.transform==='rotate'){
    drag.axis=drag.mode==='free'?'y':drag.mode;drag.center=endpointCentre();drag.normal=endAxis(drag.axis);
    drag.plane=new THREE.Plane().setFromNormalAndCoplanarPoint(drag.normal,drag.center);
    const point=worldPointOnViewPlane(event,drag.plane);
    if(!point||point.distanceToSquared(drag.center)<1e-10)return false;
    drag.lastVector=point.sub(drag.center).normalize();drag.angle=0;
  }else if(drag.transform==='scale'){
    drag.axis=drag.mode;drag.worldPerPixel=.01;
    if(drag.mode!=='free'){
      const projected=screenAxis(endpointCentre(),endAxis(drag.mode));if(!projected)return false;
      drag.axisX=projected.x;drag.axisY=projected.y;
    }
  }else if(drag.mode==='free'){
    const normal=cam.getWorldDirection(new THREE.Vector3()).normalize();
    drag.plane=new THREE.Plane().setFromNormalAndCoplanarPoint(normal,hit.point);
    drag.startWorld=worldPointOnViewPlane(event,drag.plane);
    if(!drag.startWorld)return false;
  }else{
    const axisVector=drag.mode==='y'?new THREE.Vector3(0,1,0):drag.mode==='z'?new THREE.Vector3(0,0,1):new THREE.Vector3(1,0,0);
    const projected=screenAxis(hit.point,axisVector);
    if(!projected)return false;
    drag.axisVector=axisVector;drag.axisX=projected.x;drag.axisY=projected.y;drag.worldPerPixel=projected.worldPerPixel;
  }
  endpointDrag=drag;
  if(ctl)ctl.enabled=false;
  canvas?.setPointerCapture?.(event.pointerId);
  event.preventDefault();event.stopPropagation();event.stopImmediatePropagation?.();
  setStatus(`Array endpoint • ${endpointText()} • drag ${moveMode==='free'?'freely in view plane':moveMode.toUpperCase()}`);
  return true;
}
function moveEndpointDrag(event){
  if(!endpointDrag||event.pointerId!==endpointDrag.pointerId)return false;
  if(endpointDrag.transform==='rotate'){
    const point=worldPointOnViewPlane(event,endpointDrag.plane);
    if(point&&point.distanceToSquared(endpointDrag.center)>1e-10){
      const next=point.sub(endpointDrag.center).normalize();
      endpointDrag.angle+=Math.atan2(endpointDrag.normal.dot(new THREE.Vector3().crossVectors(endpointDrag.lastVector,next)),endpointDrag.lastVector.dot(next));
      endpointDrag.lastVector.copy(next);endRotation=[...endpointDrag.startRotation];
      const index=['x','y','z'].indexOf(endpointDrag.axis);endRotation[index]=Math.max(-3600,Math.min(3600,endRotation[index]+THREE.MathUtils.radToDeg(endpointDrag.angle)));
    }
  }else if(endpointDrag.transform==='scale'){
    const dx=event.clientX-endpointDrag.startX,dy=event.clientY-endpointDrag.startY;
    const amount=endpointDrag.mode==='free'?(dx-dy)*.01:(dx*endpointDrag.axisX+dy*endpointDrag.axisY)*.01;
    const factor=Math.exp(amount);endScale=endpointDrag.startScale.map((value,i)=>endpointDrag.mode==='free'||['x','y','z'][i]===endpointDrag.mode?Math.max(.05,Math.min(20,value*factor)):value);
  }else if(endpointDrag.mode==='free'){
    const p=worldPointOnViewPlane(event,endpointDrag.plane);
    if(p)endpoint.copy(endpointDrag.startEndpoint).add(p.sub(endpointDrag.startWorld));
  }else{
    const dx=event.clientX-endpointDrag.startX,dy=event.clientY-endpointDrag.startY;
    const projected=dx*endpointDrag.axisX+dy*endpointDrag.axisY;
    endpoint.copy(endpointDrag.startEndpoint).addScaledVector(endpointDrag.axisVector,projected*endpointDrag.worldPerPixel);
  }
  buildPreview();
  setStatus(`Array endpoint • ${endpointText()} • release to keep endpoint`);
  event.preventDefault();event.stopPropagation();event.stopImmediatePropagation?.();
  return true;
}
function finishEndpointDrag(event){
  if(!endpointDrag||event.pointerId!==endpointDrag.pointerId)return false;
  event.preventDefault();event.stopPropagation();event.stopImmediatePropagation?.();
  endEndpointDrag();
  setStatus(`Array preview • ${count()} total • ${endpointText()} • choose Count or Apply Array`);
  return true;
}

function sync(){
  syncCount();
  const object=activeObject(),currentMode=mode();
  const eligible=currentMode==='object'&&!!object&&!object.locked&&object.kind!=='reference';
  if(launchButton){launchButton.disabled=!eligible;launchButton.textContent=object?.arrayRecipe?'Edit Array':'Array';}
  if(liveInput)liveInput.disabled=!!object?.arrayRecipe;
  if(!previewArmed)return;
  if(currentMode!=='object'){cancelPreview({silent:true});return;}
  if(object?.id!==previewObjectId){
    const source=manager()?.objects?.find?.(o=>o.id===previewObjectId);
    if(source)manager()?.activate?.(previewObjectId);
    else {cancelPreview({silent:true});return;}
  }
  if(!toolSession()?.isActive?.('array'))beginArraySession();
}
function nudgeLive(offset){
  const live=state()?.mesh;
  if(!live?.vertices)return false;
  for(const vertex of live.vertices)vertex.add(offset);
  live.edges?.();
  return true;
}
function applyArray({convert=false,guide=null}={}){
  const m=manager(),source=activeObject();
  if(!m||!source||source.id!==previewObjectId||source.locked||source.kind==='reference')return false;
  if(convert&&(!liveInput?.checked||!source.arrayRecipe))return false;
  if(!guide&&endpointLength()<1e-6){setStatus('Array refused • end copy must be moved away from source');return false;}
  if(liveInput?.checked){
    if(source.sourceId||source.booleanRecipe||(source.glbPassthrough&&source.glbPassthrough.source!=='boxlab')||source.colourPaint||source.roughnessPaint||source.metalnessPaint||source.opacityPaint||source.materials||source.textures||source.mesh?.uvs||source.mesh?.faceUVs||source.mesh?.uvLayers||source.mesh?.materialSlots||(source.settings?.subd&&!source.arrayRecipe)||Object.values(source.settings?.mirror||{}).some(Boolean)){setStatus('Live Array requires an independent geometry object');return false;}
    try{
      const recipe=createArrayRecipe(sessionSource||source.mesh,count(),localEndpoint().toArray(),transformOptions()),result=evaluateArray(recipe);
      const nativeUV=source.glbPassthrough?arrayNativeUVSource(source,sessionSource||source.mesh,true):null;
      const resultUV=nativeUV?arrayNativeUVResult(nativeUV,result,count()):null;
      if(nativeUV)recipe.nativeUV=nativeUV;
      restoreResult();
      const before=globalThis.__boxlabObjectHistory?.capture?.();
      if(!before||!m.replaceActiveMesh?.(result))throw Error('Live Array replacement unavailable');
      if(resultUV)source.glbPassthrough=resultUV;
      if(convert)delete source.arrayRecipe;
      else source.arrayRecipe=recipe;
      globalThis.__boxlabObjectHistory?.checkpointSnapshot?.(before,before.objects.find(o=>o.id===source.id)?.mesh);
      m.activate?.(source.id);
      globalThis.__boxlabObjectSelection?.refresh?.();
      setStatus(convert?'Array converted · one editable mesh · Undo restores Live Array':'Live Array · one object · reopen Array to edit count and END placement');
      return true;
    }catch(error){setStatus('Live Array refused · '+error.message);return false;}
  }
  if(guide){
    const owner=globalThis.__boxlabObjectHistory;
    const before=owner?.capture?.(),linked=linkGuide.checked;
    if(!before||!owner?.restore||!owner?.checkpointSnapshot||!m.addMesh||!guideSourceAllowed(source)||
      (linked&&(!m.linkedDuplicateObject||!m.validateBasicProjectLinks)))return false;
    try{
      m.saveActive?.();
      const anchor=new THREE.Box3().setFromPoints(source.mesh.vertices).getCenter(new THREE.Vector3());
      for(let i=1;i<guide.offsets.length;i++){
        const {position,rotation,scale}=guideItemPose(guide,i,anchor,guideEndSize,guideEndTwist);
        const transform=new THREE.Matrix4().compose(position,rotation,scale);
        if(linked){
          if(!m.linkedDuplicateObject(source.id,{enterObjectMode:false,worldTransform:transform}))throw Error('Linked instance could not be created');
          continue;
        }
        const copy=source.mesh.clone();
        for(const vertex of copy.vertices)vertex.applyMatrix4(transform);
        copy.edges?.();
        if(!m.addMesh(copy,m.nextDuplicateName?.(source.name),{settings:source.settings,enterObjectMode:false}))throw Error('Copy could not be created');
      }
      m.activate?.(source.id);
      if(linked&&!m.validateBasicProjectLinks(m.objects))throw Error('Linked placements could not be saved');
      if(!owner.checkpointSnapshot(before))throw Error('Could not record Array history');
      globalThis.__boxlabObjectSelection?.refresh?.();
      setStatus('Array along Curve · '+(guide.offsets.length-1)+(linked?' linked instances':' editable copies'));
      return true;
    }catch(error){owner.restore(before);setStatus('Array refused · '+error.message);return false;}
  }
  // Linked instances cannot own native UV resources. Reuse ordinary Add/Duplicate
  // metadata for independent UV copies; retain the linked path for geometry-only.
  if(source.glbPassthrough?.source==='boxlab'){
    const owner=globalThis.__boxlabObjectHistory;
    let before=null;
    try{
      const payload=arrayNativeUVSource(source,source.mesh),total=count();
      if(!owner?.capture||!owner?.checkpointSnapshot||!owner?.restore||!m.addMesh)throw Error('Array scene history is not ready');
      before=owner.capture();if(!before)throw Error('Could not capture Array history');
      m.saveActive?.();const sourceId=source.id,created=[];
      for(let i=1;i<total;i++){
        const copy=m.addMesh(source.mesh,m.nextDuplicateName?.(source.name),{settings:source.settings,glbPassthrough:{...payload,uvCorners:payload.uvCorners.map(f=>f.map(p=>[...p]))},enterObjectMode:false});
        if(!copy)throw Error('UV copy could not be created');
        if(!nudgeLive(endpoint.clone().multiplyScalar(i/(total-1))))throw Error('Active Array copy unavailable');
        m.saveActive?.();created.push(copy.id);
      }
      m.activate?.(sourceId);
      if(!owner.checkpointSnapshot(before))throw Error('Could not record Array history');
      globalThis.__boxlabObjectSelection?.refresh?.();
      globalThis.__boxlabLinearArrayLastResult={version:'0.36.18.971',sourceId,createdIds:created,count:total,endpoint:endpoint.toArray()};
      setStatus(`Array • ${created.length} independent UV copies • evenly distributed`);
      return true;
    }catch(error){if(before)owner.restore(before);setStatus('Array refused · '+error.message);return false;}
  }
  const before=globalThis.__boxlabObjectHistory?.capture?.()||null;
  m.saveActive?.();
  const sourceId=source.id,created=[],total=count();
  for(let i=1;i<total;i++){
    const copy=m.linkedDuplicateObject?.(sourceId,{enterObjectMode:false,name:m.nextDuplicateName?.(source.name)});
    if(!copy){setStatus('Array refused • linked duplicate could not be created');return false;}
    const offset=endpoint.clone().multiplyScalar(i/(total-1));
    if(!nudgeLive(offset)){setStatus('Array refused • active instance mesh unavailable');return false;}
    m.saveActive?.();
    created.push(copy.id);
  }
  m.activate?.(sourceId);
  if(before)globalThis.__boxlabObjectHistory?.checkpointSnapshot?.(before);
  globalThis.__boxlabObjectSelection?.refresh?.();
  document.querySelector('#cageToggle')?.dispatchEvent(new Event('change',{bubbles:true}));
  globalThis.__boxlabLinearArrayLastResult={
    version:'0.36.18.419',sourceId,createdIds:created,count:total,
    endpoint:[endpoint.x,endpoint.y,endpoint.z]
  };
  setStatus(`Array • ${created.length} linked instance${created.length===1?'':'s'} • evenly distributed to ${endpointText()}`);
  return true;
}

function installPenRange(input,onValue){
  if(!input)return;
  let pointerId=null,owned=null,releaseFrame=null;
  const map=clientX=>{
    const rect=input.getBoundingClientRect(),min=Number(input.min),max=Number(input.max),step=Number(input.step)||1;
    if(!rect.width)return Number(input.value);
    const t=Math.max(0,Math.min(1,(clientX-rect.left)/rect.width));
    const raw=min+t*(max-min);
    return Number((min+Math.round((raw-min)/step)*step).toFixed(6));
  };
  const apply=value=>{owned=value;input.value=String(value);onValue();};
  const enforce=()=>{if(owned===null)return false;if(Number(input.value)!==Number(owned))input.value=String(owned);return true;};
  input.addEventListener('pointerdown',event=>{
    if(event.pointerType!=='pen')return;
    pointerId=event.pointerId;input.setPointerCapture?.(pointerId);event.preventDefault();event.stopPropagation();apply(map(event.clientX));
  },{capture:true,passive:false});
  input.addEventListener('pointermove',event=>{
    if(event.pointerType!=='pen'||event.pointerId!==pointerId)return;
    event.preventDefault();event.stopPropagation();apply(map(event.clientX));
  },{capture:true,passive:false});
  const end=event=>{
    if(event.pointerType!=='pen'||event.pointerId!==pointerId)return;
    event.preventDefault();event.stopPropagation();
    if(input.hasPointerCapture?.(pointerId))input.releasePointerCapture(pointerId);
    pointerId=null;
    if(releaseFrame)cancelAnimationFrame(releaseFrame);
    releaseFrame=requestAnimationFrame(()=>{enforce();releaseFrame=requestAnimationFrame(()=>{enforce();owned=null;releaseFrame=null;});});
  };
  input.addEventListener('pointerup',end,{capture:true,passive:false});
  input.addEventListener('pointercancel',end,{capture:true,passive:false});
  input.addEventListener('input',()=>{enforce();onValue();});
  input.addEventListener('change',()=>{if(enforce())onValue();});
}

moveButtons.forEach(control=>control.addEventListener('click',()=>{
  endEndpointDrag();
  moveMode=control.dataset.arrayMove;
  if(endTransform==='move'&&moveMode!=='free'){const distance=Math.max(endpoint.length(),.01);endpoint.set(0,0,0);endpoint[moveMode]=distance;}
  moveButtons.forEach(b=>b.classList.toggle('active',b===control));
  if(previewArmed)buildPreview();
  if(previewArmed)setStatus(`Array preview • move END copy (${moveMode.toUpperCase()}) • ${endpointText()}`);
}));
transformButtons.forEach(button=>button.addEventListener('click',()=>{
  endEndpointDrag();endTransform=button.dataset.arrayTransform;
  if(endTransform==='rotate'&&moveMode==='free')moveMode='y';
  syncEndTools();if(previewArmed)buildPreview();
}));
valueInputs.forEach((input,index)=>input.addEventListener('change',()=>{
  const value=Number(input.value),rotation=endTransform==='rotate';
  if(!input.value.trim()||!Number.isFinite(value)||value<(rotation?-3600:.05)||value>(rotation?3600:20)){syncEndTools();setStatus('Choose a valid END transform value');return;}
  endEndpointDrag();(rotation?endRotation:endScale)[index]=value;if(previewArmed)buildPreview();
}));
liveInput?.addEventListener('change',()=>{
  endEndpointDrag();endTransform='move';endRotation=[0,0,0];endScale=[1,1,1];syncEndTools();if(previewArmed)buildPreview();
});
installPenRange(countInput,changeCount);
for(const [button,delta] of [[countLess,-1],[countMore,1]])button.addEventListener('click',()=>{
  if(!previewArmed)return;
  endEndpointDrag();
  countInput.value=String(count()+delta);changeCount();
});
for(const [input,isSpacing] of [[spacingInput,true],[spanInput,false]]){
  input.addEventListener('change',()=>{
    if(!previewArmed)return;
    endEndpointDrag();
    if(!input.value.trim()||!resizeEndpoint(Number(input.value)*(isSpacing?count()-1:1))){
      syncSpacing(true);setStatus(isSpacing?'Enter a positive spacing within the supported range.':'Enter a positive first-to-last span within the supported range.');
      return;
    }
    syncSpacing(true);buildPreview();
  });
  input.addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();input.blur();}});
}
guideSelect.addEventListener('change',()=>{
  if(!previewArmed)return;
  endEndpointDrag();
  guidePitch=null;guideReversed=false;guideFollow.checked=false;guideEndSize=100;guideEndTwist=0;
  if(guideSelect.value){liveInput.checked=false;endTransform='move';endRotation=[0,0,0];endScale=[1,1,1];}
  updateGuidePlan();buildPreview();
});
reverseGuide.addEventListener('click',()=>{
  if(!previewArmed||!guidePlan)return;
  guideReversed=!guideReversed;updateGuidePlan();buildPreview();
});
linkGuide.addEventListener('change',syncEndTools);
for(const [range,exact,limits,read,write] of [
  [sizeRange,sizeExact,GUIDE_SIZE,()=>guideEndSize,n=>{guideEndSize=n;}],
  [twistRange,twistExact,GUIDE_TWIST,()=>guideEndTwist,n=>{guideEndTwist=n;}],
]){
  function change(input){
    if(!previewArmed||!guidePlan||guidePlan.closed||input.disabled)return;
    const value=exactGuideAppearance(input.value,limits);
    if(value===null){input.value=String(read());setStatus('Enter a whole number from '+limits.min+' to '+limits.max+'.');return;}
    write(value);range.value=exact.value=String(value);buildPreview();
  }
  range.addEventListener('input',()=>change(range));
  exact.addEventListener('change',()=>change(exact));
  exact.addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();exact.blur();}});
}
resetAppearance.addEventListener('click',()=>{if(previewArmed&&guidePlan){guideEndSize=100;guideEndTwist=0;buildPreview();}});
guideCentres.addEventListener('change',()=>{if(previewArmed&&guidePlan)buildPreview();});
guideFollow.addEventListener('change',()=>{if(previewArmed&&guidePlan){updateGuidePlan();buildPreview();}});
fitGuide.addEventListener('click',()=>{
  if(!previewArmed||!guidePlan)return;
  guidePitch=null;updateGuidePlan();buildPreview();
});
guidePitchInput.addEventListener('change',()=>{
  if(!previewArmed||!guidePlan)return;
  const input=guidePitchInput.value.trim(),value=Number(input);
  if(!input||!exactGuideCount(guidePlan.length,value,guidePlan.closed)){
    guidePitchInput.value=displayLength(guidePitch??fittedGuideStep(guidePlan,count()));
    setStatus('Enter a Curve step that fits 2 to 12 placements.');return;
  }
  guidePitch=value;guidePitchInput.value=displayLength(value);updateGuidePlan();buildPreview();
});
guidePitchInput.addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();guidePitchInput.blur();}});
function setArrayGap(gap){
  if(!previewArmed)return;
  endEndpointDrag();
  const width=gapWidth();
  if(!(width>=1e-5)||gap==null||!Number.isFinite(gap)||!resizeEndpoint((width+gap)*(count()-1))){
    syncGap(true);setStatus('Enter a gap that keeps the first-to-last distance within range.');return;
  }
  syncGap(true);buildPreview();
}
gapInput.addEventListener('change',()=>setArrayGap(gapInput.value.trim()?Number(gapInput.value):null));
gapInput.addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();gapInput.blur();}});
zeroGap.addEventListener('click',()=>setArrayGap(0));
reverseButton.addEventListener('click',()=>{
  if(!previewArmed||reverseButton.disabled)return;
  endEndpointDrag();
  endpoint.negate();
  buildPreview();
});
resetEndButton.addEventListener('click',()=>{
  if(!previewArmed||!liveInput.checked||resetEndButton.disabled)return;
  endEndpointDrag();
  endRotation=[0,0,0];endScale=[1,1,1];
  buildPreview();
});
document.addEventListener('pointerdown',beginEndpointDrag,true);
canvas?.addEventListener('pointermove',moveEndpointDrag,true);
canvas?.addEventListener('pointerup',finishEndpointDrag,true);
canvas?.addEventListener('pointercancel',finishEndpointDrag,true);

launchButton?.addEventListener('click',()=>{
  const object=activeObject();
  if(!object||mode()!=='object'||object.locked||object.kind==='reference'||previewArmed)return;
  moveMode='free';moveButtons.forEach(b=>b.classList.toggle('active',b.dataset.arrayMove==='free'));
  sessionSource=null;endTransform='move';endRotation=[0,0,0];endScale=[1,1,1];sessionPlacement.identity();
  endpoint.set(2.5,0,0);
  if(countInput)countInput.value='2';
  if(liveInput)liveInput.checked=!!object.arrayRecipe;
  if(object.arrayRecipe){
    try{const reopened=reopenArray(object);sessionSource=reopened.source;sessionPlacement.fromArray(reopened.placement);endRotation=reopened.rotation;endScale=reopened.scale;endpoint.copy(reopened.endpoint).applyMatrix4(sessionPlacement).sub(new THREE.Vector3().applyMatrix4(sessionPlacement));countInput.value=String(reopened.count);}
    catch(error){setStatus(error.message);return;}
    hiddenResult={object};
    document.querySelector('#cageToggle')?.dispatchEvent(new Event('change',{bubbles:true}));
  }
  initializeGuides(object);
  keepSpacing.checked=false;previousCount=count();syncCount();syncSpacing(true);
  previewArmed=true;previewObjectId=object.id;
  beginArraySession();
  buildPreview();syncGap(true);
});
applyButton?.addEventListener('click',()=>{
  if(!previewArmed)return;
  updateGuidePlan();
  if(guideSelect.value&&!guidePlan){buildPreview();return;}
  if(applyArray({guide:guidePlan})){
    disposePreview();previewArmed=false;previewObjectId=null;sessionSource=null;restoreResult();endArraySession();
  }
});
cancelButton?.addEventListener('click',()=>cancelPreview());
sourceButton?.addEventListener('click',()=>{
  if(!previewArmed||endpointDrag)return;
  const id=previewObjectId;
  const parameters={count:count(),endpoint:localEndpoint().toArray(),...transformOptions(),rotation:[...endRotation],scale:[...endScale],placement:[...sessionPlacement.elements]};
  cancelPreview({silent:true});
  globalThis.__boxlabLiveArraySourceEditor?.open?.(id,parameters);
});
convertButton?.addEventListener('click',()=>{
  if(!previewArmed)return;
  endEndpointDrag();
  if(applyArray({convert:true})){
    disposePreview();previewArmed=false;previewObjectId=null;sessionSource=null;restoreResult();endArraySession();
  }
});

window.addEventListener('boxlab-object-manager-ready',sync);
window.addEventListener('boxlab-bridge-state',()=>queueMicrotask(sync));
document.querySelectorAll('#selectionModes button').forEach(b=>b.addEventListener('click',()=>queueMicrotask(sync)));
window.addEventListener('beforeunload',()=>{document.removeEventListener('pointerdown',beginEndpointDrag,true);endEndpointDrag();disposePreview();endArraySession();});
sync();

globalThis.__boxlabLinearArray={
  version:'0.36.18.844',
  get active(){return previewArmed;},
  get hiddenObjectId(){return hiddenResult?.object.id??null;},
  get dragging(){return!!endpointDrag;},
  get endpoint(){return endpoint.clone();},
  ownsPoint:event=>!!hitPreview(event),
  rebuild:buildPreview,
  cancel:cancelPreview
};
