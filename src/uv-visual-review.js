// Read-only review of the actual staged or committed face-corner UV channel.
// Existing unwrap, seam and island transactions remain the only writers.
import * as THREE from 'three';
import {inspectImportedUV,drawImportedUV} from './imported-uv-inspection.js?v=0.36.18.1502';
import {makeSurfaceIslandGeometry,colourSurfaceIslands,seamPositions} from './uv-surface-islands.js?v=0.36.18.1516';
import {measureUVStretch} from './uv-stretch-metric.js?v=0.36.18.1502';
import {measureUVAtlas} from './uv-workspace.js?v=0.36.18.1502';
import {measureUVOverlap} from './uv-overlap-metric.js?v=0.36.18.1492';
export const UV_REVIEW_MODES=['islands','checker','stretch','material'];
export function uvReviewQuality(mesh,payload,report){
 if(report?.state!=='ready'||report.mappedFaces!==report.faces)return null;
 // Limit inspection just as the interactive UV tools do. Unknown is not zero.
 if(report.previewFaces.length!==report.faces||report.faces>4096)return {limited:true};
 const overlap=measureUVOverlap(payload,report,{includeFaceIds:true});
 const stretch=measureUVStretch(mesh,payload,report,{includeFaces:true});
 // Only report actual atlas occupied area when we have established no overlap,
 // no out-of-tile corners and no collapsed stretch measurement.
 let coverage=null;
 if(!report.outsideCorners&&overlap?.state==='ready'&&!overlap.faces&&stretch?.state==='ready'){
  const area=measureUVAtlas(payload,report)?.area;
  if(Number.isFinite(area)&&area<=1+1e-8)coverage=Math.max(0,Math.min(1,area));
 }
 const problemFaces=new Set(overlap?.faceIds||[]);
 if(stretch?.state==='collapsed')problemFaces.add(stretch.face);
 payload.uvCorners.forEach((poly,i)=>{if(poly.some(([u,v])=>u<0||u>1||v<0||v>1))problemFaces.add(i);});
 return {overlap,stretch,coverage,problemFaces};
}
export function describeUVReview(report,q){
 if(report?.state!=='ready')return ({stale:'Stored UVs no longer match the mesh · unwrap again.',invalid:'Stored layout invalid · preview a new unwrap.',unavailable:'UV inspection unavailable.'})[report?.state]||'No UV layout yet · tap Auto Unwrap.';
 const n=report.islandCount,parts=[n+' '+(n===1?'island':'islands'),report.mappedFaces+'/'+report.faces+' faces mapped'];
 if(q?.coverage!=null)parts.push(Math.round(q.coverage*100)+'% atlas used');
 if(report.outsideCorners)parts.push(report.outsideCorners+' corners outside atlas');
 if(q?.overlap?.state==='ready')parts.push(q.overlap.faces?q.overlap.faces+' faces overlap':'No overlaps');
 else parts.push('Overlap not verified');
 if(q?.stretch?.state==='ready')parts.push('Max stretch '+q.stretch.ratio.toFixed(2)+'×');
 else if(q?.stretch?.state==='collapsed')parts.push('Collapsed UV face');
 else parts.push('Stretch not verified');
 return parts.join(' · ');
}
function colours(geometry,report,q,mode){
 colourSurfaceIslands(geometry,report,null,q?.problemFaces||new Set());
 const attr=geometry.getAttribute('chartColor'),ids=geometry.userData.boxlabTriangleFaces;
 if(mode==='islands')return;
 const overlap=q?.problemFaces||new Set();
 for(let i=0;i<ids.length;i++){
  const face=ids[i],ratio=q?.stretch?.byFace?.[face],c=overlap.has(face)?new THREE.Color('#ff3448'):mode==='checker'?new THREE.Color('#e6eaf0'):Number.isFinite(ratio)?new THREE.Color('#52d69a').lerp(new THREE.Color('#f04447'),Math.min(1,Math.max(0,Math.log2(ratio)/2))):new THREE.Color('#778393');
  for(let k=0;k<3;k++)attr.setXYZ(i*3+k,c.r,c.g,c.b);
 }
 attr.needsUpdate=true;
}
export function makeUVReviewOverlay({mesh,payload,report,quality,scene,body,owner,mode}){
 const geom=makeSurfaceIslandGeometry(mesh,payload,report,owner.buildUVPreviewGeometry);if(!geom)return null;
 const mat=new THREE.ShaderMaterial({uniforms:{grid:{value:mode==='checker'?1:0}},side:THREE.DoubleSide,polygonOffset:true,polygonOffsetFactor:-3,polygonOffsetUnits:-3,depthWrite:false,
 vertexShader:'attribute vec3 chartColor; varying vec3 tint; varying vec2 reviewUV; void main(){tint=chartColor;reviewUV=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}',
 fragmentShader:'uniform float grid; varying vec3 tint; varying vec2 reviewUV; void main(){vec2 cell=floor(reviewUV*16.0);float parity=mod(cell.x+cell.y,2.0);gl_FragColor=vec4(mix(tint,mix(tint*0.23,tint,parity),grid),1.0); #include <colorspace_fragment> }'.replace('#include <colorspace_fragment>','\n#include <colorspace_fragment>\n')});
 const obj=new THREE.Mesh(geom,mat);obj.name='BoxLab visual UV review';obj.userData.boxlabRenderOverlay=true;obj.userData.boxlabUVVisualReview=true;obj.raycast=()=>{};obj.matrixAutoUpdate=false;obj.renderOrder=148;scene.add(obj);
 const seamGeometry=new THREE.BufferGeometry();seamGeometry.setAttribute('position',new THREE.Float32BufferAttribute(seamPositions(mesh,payload,report),3));const lines=new THREE.LineSegments(seamGeometry,new THREE.LineBasicMaterial({color:0xffa342,depthTest:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-4,polygonOffsetUnits:-4}));lines.name='BoxLab visual UV borders';lines.userData.boxlabRenderOverlay=true;lines.matrixAutoUpdate=false;lines.renderOrder=149;lines.raycast=()=>{};scene.add(lines);
 function setMode(next){obj.visible=lines.visible=next!=='material';mat.uniforms.grid.value=next==='checker'?1:0;if(obj.visible)colours(geom,report,quality,next);}
 function update(nextBody=body){nextBody.updateWorldMatrix(true,false);obj.matrix.copy(nextBody.matrixWorld);obj.matrixWorldNeedsUpdate=true;lines.matrix.copy(nextBody.matrixWorld);lines.matrixWorldNeedsUpdate=true;}
 setMode(mode);update();return {obj,setMode,update,dispose(){obj.removeFromParent();lines.removeFromParent();geom.dispose();mat.dispose();seamGeometry.dispose();lines.material.dispose();}};
}
export function installUVVisualReview({document,host,getContext,requestFrame=requestAnimationFrame,cancelFrame=cancelAnimationFrame}){
 const section=document.createElement('section');section.className='uv-menu-group uv-visual-review';section.dataset.uvVisualReview='true';
 section.innerHTML='<strong>2 · Review UVs</strong><div class="outliner-actions uv-review-looks"><button type="button" data-uv-review="islands" aria-pressed="true">Islands</button><button type="button" data-uv-review="checker" aria-pressed="false">Checker</button><button type="button" data-uv-review="stretch" aria-pressed="false">Stretch</button><button type="button" data-uv-review="material" aria-pressed="false">Model</button></div><div data-uv-review="phase" class="boxlab-tool-session-subtitle">Current layout</div><canvas data-uv-review="atlas" width="256" height="174" aria-label="Coloured atlas preview" hidden></canvas><output data-uv-review="quality" role="status"></output><div data-uv-review="legend" class="boxlab-tool-session-subtitle">Island colours match atlas · red = UV issue</div>';
 host.prepend(section);
 const node=n=>section.querySelector('[data-uv-review="'+n+'"]'),atlas=node('atlas'),phase=node('phase'),output=node('quality'),legend=node('legend');
 let mode='islands',candidate=null,entry=null,overlay=null,raf=null;
 function dispose(){overlay?.dispose();overlay=null;entry=null;}
 function close(){candidate=null;dispose();if(raf!==null)cancelFrame(raf);raf=null;atlas.hidden=true;}
 function setMode(next){if(!UV_REVIEW_MODES.includes(next))return;mode=next;for(const k of UV_REVIEW_MODES)node(k).setAttribute('aria-pressed',String(k===mode));overlay?.setMode(mode);legend.textContent=mode==='stretch'?'Green = low stretch · red = high stretch or UV issue · grey = not verified':mode==='checker'?'Squares reveal distortion · red = UV issue':mode==='material'?'Model shading · UV atlas remains visible':'Island colours match atlas · red = UV issue';}
 function refresh(force=false){
  const c=getContext();if(!c){dispose();return false;}
  const staged=candidate&&candidate.object===c.object&&candidate.mesh===c.mesh?candidate:null,payload=staged?.payload??c.object.glbPassthrough;
  if(!force&&entry?.payload===payload&&entry?.mesh===c.mesh&&entry?.body===c.body&&entry?.staged===!!staged){overlay?.update(c.body);return !!overlay;}
  dispose();
  const report=inspectImportedUV(c.mesh,payload,c.owner.topologySignature,{includeEdgeOwners:true}),quality=uvReviewQuality(c.mesh,payload,report);
  phase.textContent=staged?'Preview · not applied':'Current layout · saved UVs';
  output.textContent=describeUVReview(report,quality);atlas.hidden=report.state!=='ready';
  if(!atlas.hidden)drawImportedUV(atlas,report,{padding:7,center:true,filled:true,problemFaces:quality?.problemFaces});
  entry={payload,mesh:c.mesh,body:c.body,staged:!!staged};
  const settings=c.object.settings||{};
  if(report.state==='ready'&&report.mappedFaces===report.faces&&report.previewFaces.length===report.faces&&report.faces<=4096&&!settings.subd&&!settings.meshSmooth&&!settings.meshRelax&&!Object.values(settings.mirror||{}).some(Boolean)){
   overlay=makeUVReviewOverlay({...c,payload,report,quality,mode});
  }
  if(!overlay&&report.state==='ready'&&mode!=='material')output.textContent+=' · Surface preview unavailable for this mesh';
  return !!overlay;
 }
 function frame(){raf=null;const c=getContext();if(c)refresh();else dispose();raf=requestFrame(frame);}
 function start(){mode='islands';setMode(mode);refresh(true);if(raf===null)raf=requestFrame(frame);}
 function setCandidate(next){candidate=next;return refresh(true);}
 for(const k of UV_REVIEW_MODES)node(k).addEventListener('click',()=>setMode(k));
 return {section,start,close,refresh,setCandidate,setMode};
}
