import {validateNativeNomadRecipe} from './native-nomad-primitive.js?v=0.36.18.1498';
import {validateVertexPaint} from './vertex-paint-core.js?v=0.36.18.1494';
import {validateArchitectureRecipe} from './architectural-recipe.js?v=0.36.18.1482';
import {validateProjectUnit,validateProjectGrid} from './project-units.js?v=0.36.18.1478';
import {createProjectOpacityPool,decodeProjectOpacityPool} from './project-opacity-resources.js?v=0.36.18.1497';
import {createProjectMetalnessPool,decodeProjectMetalnessPool} from './project-metalness-resources.js?v=0.36.18.1497';
import {createProjectRoughnessPool,decodeProjectRoughnessPool} from './project-roughness-resources.js?v=0.36.18.1497';
// Versioned, non-destructive BoxLab scene codec foundation.
// Explicitly refuse resources not yet representable, rather than losing them.
import {encodeProjectGLB,decodeProjectGLB,createProjectGLBImagePool,decodeProjectGLBImagePool} from './project-glb-resources.js?v=0.36.18.1497';
import {evaluateArray} from './live-array-core.js?v=0.36.18.1486';
import {createProjectPaintPool,decodeProjectPaintPool,paintOwner} from './project-paint-resources.js?v=0.36.18.1497';
const plain=value=>value==null?null:JSON.parse(JSON.stringify(value));
function checkedQuickSelections(entries,objects){
 if(entries==null)return undefined;
 if(!Array.isArray(entries)||entries.length>objects.length*12)throw Error('Invalid quick selections');
 const byId=new Map(objects.map(o=>[o.id,o])),seen=new Set();
 return entries.map(entry=>{
  const object=byId.get(entry?.objectId),mesh=object?.mesh,slot=entry?.slot,mode=entry?.mode,indices=entry?.indices;
  if(!object||!(typeof slot==='string'&&(/^[A-Za-z0-9][A-Za-z0-9 _-]{0,31}$/.test(slot)))||!['vertex','edge','face'].includes(mode)||!Array.isArray(indices)||!indices.length)throw Error('Invalid quick selection');
  const key=`${object.id}:${slot}`;if(seen.has(key))throw Error('Duplicate quick selection');seen.add(key);
  const topology=`${mesh.vertices.length}:${JSON.stringify(mesh.faces)}`;
  if(entry.topology!==topology)throw Error('Quick selection topology changed');
  const edges=mode==='edge'?new Set(mesh.faces.flatMap(f=>f.map((a,i)=>{const b=f[(i+1)%f.length];return a<b?`${a}:${b}`:`${b}:${a}`}))).size:0;
  const count=mode==='vertex'?mesh.vertices.length:mode==='face'?mesh.faces.length:edges;
  if(new Set(indices).size!==indices.length||indices.some(i=>!Number.isInteger(i)||i<0||i>=count))throw Error('Invalid quick selection indices');
  return{objectId:object.id,slot,mode,indices:[...indices],topology};
 });
}
// Seam guide metadata is optional and never changes native UV values.
function checkedSeamGuides(entries,objects){
 if(entries==null)return undefined;
 if(!Array.isArray(entries)||entries.length>objects.length)throw Error('Invalid UV seam guides');
 const byId=new Map(objects.map(o=>[o.id,o])),seen=new Set();
 return entries.map(entry=>{
  const object=byId.get(entry?.objectId),mesh=object?.mesh,edges=entry?.edges;
  if(!mesh||object.locked||object.kind==='reference'||object.sourceId||object.booleanRecipe||object.arrayRecipe||object.curveProfile||seen.has(object.id)||!Array.isArray(edges)||!edges.length||edges.length>mesh.faces.reduce((n,f)=>n+f.length,0))throw Error('Invalid UV seam guide object or count');
  seen.add(object.id);
  const topology=`${mesh.vertices.length}:${JSON.stringify(mesh.faces)}`;
  if(entry.topology!==topology)throw Error('UV seam guide topology changed');
  const incidence=new Map();
  for(const face of mesh.faces){
   const local=new Set();
   for(let i=0;i<face.length;i++){const a=face[i],b=face[(i+1)%face.length];if(a!==b)local.add(a<b?`${a}:${b}`:`${b}:${a}`);}
   for(const key of local)incidence.set(key,(incidence.get(key)||0)+1);
  }
  const unique=new Set();
  const checked=edges.map(pair=>{
   if(!Array.isArray(pair)||pair.length!==2||pair.some(v=>!Number.isInteger(v)||v<0||v>=mesh.vertices.length)||pair[0]===pair[1])throw Error('Invalid UV seam guide edge');
   const [a,b]=pair,key=a<b?`${a}:${b}`:`${b}:${a}`;
   if(unique.has(key)||incidence.get(key)!==2)throw Error('UV seam guide edge must be a unique shared mesh edge');
   unique.add(key);return [a,b];
  });
  return {objectId:object.id,topology,edges:checked};
 });
}
export function encodeBoxlabScene(snapshot,{poolImages=true}={}){
 if(!snapshot||!Array.isArray(snapshot.objects))throw Error('Scene has no objects');
 if(!snapshot.objects.length&&(snapshot.activeId!=null||snapshot.selected?.length))throw Error('Empty scene cannot have an active object or selection');
 const pool=poolImages&&!snapshot.__boxlabInlineGLB?createProjectGLBImagePool():null;
 const paint=createProjectPaintPool(),roughness=createProjectRoughnessPool(),metalness=createProjectMetalnessPool(),opacity=createProjectOpacityPool();
 const objectById=new Map(snapshot.objects.map(object=>[object.id,object]));
 const objects=snapshot.objects.map(o=>{
  if(o.colourPaint||o.roughnessPaint||o.metalnessPaint||o.opacityPaint)paintOwner(o);
  const m=o.mesh;
  if(o.vertexPaint)validateVertexPaint(o,m);
  // Nonzero numeric mirror axes are world-space section coordinates. Refuse
  // malformed/out-of-range offsets rather than loading a different origin plane.
  for(const axis of ['x','y','z']){
   const value=o.settings?.mirror?.[axis];
   if(value!==undefined&&typeof value!=='boolean'&&(typeof value!=='number'||!Number.isFinite(value)||Math.abs(value)>1e6))throw Error('Invalid mirror plane position');
  }
  if(o.glbPassthrough&&o.sourceId)throw Error('Linked imported GLB projects are not supported yet');
  if(o.arrayRecipe)evaluateArray(o.arrayRecipe);
  if(!m||!Array.isArray(m.vertices)||!Array.isArray(m.faces))throw Error('Missing editable mesh');
  if(o.materials||o.textures||m.uvs||m.faceUVs||m.uvLayers||m.materialSlots)throw Error('Unsupported embedded project resources');
  const vertices=m.vertices.map(v=>[v.x,v.y,v.z]);
  if(vertices.some(v=>v.some(n=>!Number.isFinite(n))))throw Error('Non-finite mesh coordinate');
  const faces=m.faces.map(f=>[...f]);
  if(faces.some(f=>f.length<3||f.some(i=>!Number.isInteger(i)||i<0||i>=vertices.length)))throw Error('Invalid mesh topology');
  const creases=[...(m.creases||new Map())];
  if(creases.some(([k,v])=>typeof k!=='string'||!Number.isFinite(v)))throw Error('Invalid crease data');
  return {...(o.vertexPaint?{vertexPaint:plain(o.vertexPaint)}:{}),...(o.opacityPaint?{opacityPaintResource:opacity.add(o.opacityPaint)}:{}),...(o.metalnessPaint?{metalnessPaintResource:metalness.add(o.metalnessPaint)}:{}),...(o.roughnessPaint?{roughnessPaintResource:roughness.add(o.roughnessPaint)}:{}),...(o.colourPaint?{colourPaintResource:paint.add(o.colourPaint)}:{}),...(o.glbPassthrough?{glbResource:encodeProjectGLB(o.glbPassthrough,pool)}:{}),id:o.id,name:o.name,...(o.kind!=='reference'&&Number.isSafeInteger(o.retopoReferenceId)&&o.retopoReferenceId!==o.id&&objectById.get(o.retopoReferenceId)?.mesh?.faces?.length?{retopoReferenceId:o.retopoReferenceId}:{}),visible:o.visible!==false,locked:!!o.locked,kind:o.kind||'editable',settings:plain(o.settings),origin:plain(o.origin),groupId:o.groupId??null,sourceId:o.sourceId??null,instanceMatrix:plain(o.instanceMatrix),booleanRecipe:plain(o.booleanRecipe),curveProfile:plain(o.curveProfile),...(o.nativeNomadRecipe?{nativeNomadRecipe:validateNativeNomadRecipe(o.nativeNomadRecipe)}:{}),...(o.architectureRecipe?{architectureRecipe:validateArchitectureRecipe(o.architectureRecipe)}:{}),...(o.arrayRecipe?{arrayRecipe:plain(o.arrayRecipe)}:{}),mesh:{vertices,faces,creases,faceGroups:[...(m.faceGroups||[])],looseEdges:[...(m.looseEdges||[])],looseVertices:[...(m.looseVertices||[])]}};
 });
 const colourVersion=paint.pooled?5:paint.images?4:paint.layered?3:paint.resources.length?2:1;
 const quickSelections=checkedQuickSelections(snapshot.quickSelections,snapshot.objects);
 const uvSeamGuides=checkedSeamGuides(snapshot.uvSeamGuides,snapshot.objects);
 const scene={...(roughness.resources.length?{roughnessPaintPool:roughness.resources,colourPaintVersion:colourVersion}:{}),...(paint.pooled?{colourPaintBytePool:paint.bytePool}:{}),...(pool?.images.length?{glbImagePool:pool.images}:{}),...(paint.resources.length?{colourPaintPool:paint.resources}:{}),format:'boxlab',version:roughness.resources.length?6:colourVersion,activeId:snapshot.activeId,selected:[...(snapshot.selected||[])],multi:!!snapshot.multi,groups:plain(snapshot.groups),...(quickSelections?.length?{quickSelections}:{}),...(uvSeamGuides?.length?{uvSeamGuides}:{}),...(Object.hasOwn(snapshot,'lengthUnit')?{lengthUnit:validateProjectUnit(snapshot.lengthUnit)}:{}),...(Object.hasOwn(snapshot,'gridPrecision')?{gridPrecision:validateProjectGrid(snapshot.gridPrecision)}:{}),objects};
 const base=metalness.resources.length?{...scene,version:7,paintProjectVersion:scene.version,metalnessPaintPool:metalness.resources}:scene;
 return opacity.resources.length?{...base,version:8,opacityBaseVersion:base.version,opacityPaintPool:opacity.resources}:base;
}
export function decodeBoxlabScene(data,makeMesh){
 if(data?.format!=='boxlab'||![1,2,3,4,5,6,7,8].includes(data.version)||!Array.isArray(data.objects))throw Error('Unsupported BOXLAB project');
 if(!data.objects.length&&(data.activeId!=null||data.selected?.length))throw Error('Empty scene cannot have an active object or selection');
 if(typeof makeMesh!=='function')throw Error('Mesh factory required');
 const opacity=decodeProjectOpacityPool(data);
 const metalness=decodeProjectMetalnessPool(opacity.baseScene);
 const roughness=decodeProjectRoughnessPool(metalness.baseScene);
 const pool=data.glbImagePool==null?null:decodeProjectGLBImagePool(data.glbImagePool);
 const paint=decodeProjectPaintPool(roughness.colourScene);
 const objects=data.objects.map(o=>{
  const opacityPaint=Object.hasOwn(o,'opacityPaintResource')?opacity.get(o.opacityPaintResource):null;
  const metalnessPaint=Object.hasOwn(o,'metalnessPaintResource')?metalness.get(o.metalnessPaintResource):null;
  const roughnessPaint=Object.hasOwn(o,'roughnessPaintResource')?roughness.get(o.roughnessPaintResource):null;
  if(Object.hasOwn(o,'colourPaint'))throw Error('Unencoded colour paint resource');
  const colourPaint=Object.hasOwn(o,'colourPaintResource')?paint.get(o.colourPaintResource):null;
  if(o.glbPassthrough)throw Error('Unencoded GLB project resources');
  const glb=o.glbResource?decodeProjectGLB(o.glbResource,pool):null;
  if(Object.hasOwn(o,'nativeNomadRecipe'))validateNativeNomadRecipe(o.nativeNomadRecipe);
  if(Object.hasOwn(o,'architectureRecipe'))validateArchitectureRecipe(o.architectureRecipe);
  const m=o.mesh;
  // Nonzero numeric mirror axes are world-space section coordinates. Refuse
  // malformed/out-of-range offsets rather than loading a different origin plane.
  for(const axis of ['x','y','z']){
   const value=o.settings?.mirror?.[axis];
   if(value!==undefined&&typeof value!=='boolean'&&(typeof value!=='number'||!Number.isFinite(value)||Math.abs(value)>1e6))throw Error('Invalid mirror plane position');
  }
  if(!m||!Array.isArray(m.vertices)||!Array.isArray(m.faces))throw Error('Missing mesh data');
  if(m.vertices.some(v=>!Array.isArray(v)||v.length!==3||v.some(n=>!Number.isFinite(n))))throw Error('Invalid vertex');
  if(m.faces.some(f=>!Array.isArray(f)||f.length<3||f.some(i=>!Number.isInteger(i)||i<0||i>=m.vertices.length)))throw Error('Invalid face');
  if(o.arrayRecipe)evaluateArray(o.arrayRecipe);
  const mesh=makeMesh(m.vertices,m.faces,new Map(m.creases||[]),m.faceGroups||[]);
  mesh.looseEdges=new Set(m.looseEdges||[]);
  mesh.looseVertices=new Set(m.looseVertices||[]);
  const {glbResource,colourPaintResource,roughnessPaintResource,metalnessPaintResource,opacityPaintResource,...rest}=o;const object={...rest,...(opacityPaint?{opacityPaint}:{}),...(metalnessPaint?{metalnessPaint}:{}),...(roughnessPaint?{roughnessPaint}:{}),...(colourPaint?{colourPaint}:{}),...(glb?{glbPassthrough:glb}:{}),mesh,history:{undo:[],redo:[]}};if(colourPaint||roughnessPaint||metalnessPaint||opacityPaint)paintOwner(object);if(Object.hasOwn(o,'vertexPaint'))validateVertexPaint(object,mesh);return object;
 });
 paint.finish();roughness.finish();metalness.finish();opacity.finish();
 const quickSelections=checkedQuickSelections(data.quickSelections,objects);
 const uvSeamGuides=checkedSeamGuides(data.uvSeamGuides,objects);
 const result={activeId:data.activeId,selected:[...(data.selected||[])],multi:!!data.multi,groups:plain(data.groups),...(quickSelections?.length?{quickSelections}:{}),...(uvSeamGuides?.length?{uvSeamGuides}:{}),...(Object.hasOwn(data,'lengthUnit')?{lengthUnit:validateProjectUnit(data.lengthUnit)}:{}),...(Object.hasOwn(data,'gridPrecision')?{gridPrecision:validateProjectGrid(data.gridPrecision)}:{}),objects};
 // Open's exact roundtrip validation must retain legacy inline resource encoding.
 Object.defineProperty(result,'__boxlabInlineGLB',{value:pool===null});return result;
}
