import {vertexPaintCorners,vertexPaintHasScalars} from './vertex-paint-core.js?v=0.36.18.1501';
import {decodeNomadHeightPNG,encodeNomadDataPNG,decodeNomadColourPixels,encodeImportedRGBAPNG,opaqueNomadColourPNG,encodeNativeRepeatOpacityPNG} from './nomad-scalar-png.js?v=0.36.18.1507';
import {inspectPaintImage} from './paint-image-source.js?v=0.36.18.1070';
import {nomadAssemblyPlacement} from './nomad-export-core.js?v=0.36.18.1508';
import {meshTopologySignature} from './mesh-topology-signature.js?v=0.36.18.939';
import {capturePaintExportObjects,preparePaintExportObjects,preparedPaintImage,preparedOpacityImage,preparedRoughnessImage,preparedMetalnessImage,preparedMetallicRoughnessImage,paintExportGeometryObject} from './paint-export.js?v=0.36.18.1508';
// BoxLab .735 — native NOMAD handoff; regular OBJ/GLB exports remain available.
// GLB keeps BoxLab editable objects as separate named scene nodes for Nomad/3D handoff.
import * as THREE from 'three';
import {GLTFExporter} from 'three/addons/exporters/GLTFExporter.js';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {buildSceneOBJ,resolveExportMesh,safeOBJName} from './scene-obj-export-core.js?v=0.36.18.1494';

import {buildNomadProjectWithMaps} from './nomad-packed-maps.js?v=0.36.18.1508';

const VERSION='0.36.18.892';
const MAX_UV_PREVIEW_CORNERS=20000;
const panel=document.querySelector('#exportAsPanel');
const nameInput=document.querySelector('#exportFileName');
const formatButtons=[...document.querySelectorAll('#exportFormat [data-export-format]')];
const geometryButtons=[...document.querySelectorAll('#exportGeometry [data-export-geometry]')];
const exportButton=document.querySelector('#exportAsBtn');
const shareButton=document.createElement('button');
shareButton.type='button';
shareButton.id='exportShareBtn';
shareButton.textContent='NOMAD';
shareButton.className='export-secondary';
exportButton?.insertAdjacentElement('afterend',shareButton);
const note=document.querySelector('#exportDestinationNote');
const status=document.querySelector('#selectionStatus');

let format='glb';
let geometry='base';

function manager(){return globalThis.__boxlabObjectManager||null;}
function objects(){
  const m=manager();
  m?.saveActive?.();
  return (m?.objects||[]).filter(object=>object?.kind!=='reference'&&object?.mesh&&object.visible!==false);
}
function cleanName(value){
  const base=String(value||'BoxLab_Model').trim().replace(/[\\/:*?"<>|]+/g,'_').replace(/\s+/g,' ');
  return base||'BoxLab_Model';
}
function setActive(buttons,key,value){
  for(const button of buttons)button.classList.toggle('active',button.dataset[key]===value);
}
function updateNote(){
  shareButton.textContent='NOMAD';
  shareButton.title='Save native Nomad Sculpt project (.nom) to Downloads / Files';
  if(note){note.textContent='';note.hidden=true;}
}
function openExportOptions(){
  const menu=document.querySelector('#fileMenu'),section=document.querySelector('#fileExportSection');
  if(!menu||!section)return false;
  menu.open=true;
  requestAnimationFrame(()=>{if(menu.open)section.scrollIntoView({block:'start',inline:'nearest'});});
  return true;
}
function reportNomad(message,detail=message){
  if(status)status.textContent=message;
  if(note){note.hidden=false;note.textContent=detail;}
}
let nomadTemplatePromise=null,nomadTemplateReady=false;
function primeNomadTemplate(){
  if(!nomadTemplatePromise)nomadTemplatePromise=fetch(new URL('./templates/nomad-tube.nom',import.meta.url)).then(response=>{if(!response.ok)throw Error('Nomad template could not be loaded');return response.arrayBuffer();}).then(bytes=>{nomadTemplateReady=true;return bytes;}).catch(error=>{nomadTemplatePromise=null;nomadTemplateReady=false;throw error;});
  return nomadTemplatePromise;
}
// Load while the editor is online, including before the first NOM export.
if(typeof window!=='undefined'&&typeof fetch==='function')primeNomadTemplate().catch(()=>{});
async function buildNOM(sceneObjects,subd=false){
  return buildNomadProjectWithMaps(sceneObjects,primeNomadTemplate(),{subd,name:cleanName(nameInput?.value),allowGeometryFallback:true});
}
function reportNomadResult(result,action,instruction){
    const exportWarnings=result.warnings||[],materialWarnings=result.materialWarnings||[];
    const message=`NOMAD • ${exportWarnings.length?`WARNING: ${exportWarnings.length} object(s) exported without UVs/textures • `:''}${result.count} object${result.count===1?'':'s'} • ${result.faces} faces${result.colourTextureObjects?` • colour images ${result.colourTextureObjects}/${result.count}`:''}${result.normalTextureObjects?` • normal maps ${result.normalTextureObjects}`:''}${result.emissiveTextureObjects?` • emissive maps ${result.emissiveTextureObjects}`:''}${result.roughnessTextureObjects?` • roughness maps ${result.roughnessTextureObjects}`:''}${result.metalnessTextureObjects?` • metalness maps ${result.metalnessTextureObjects}`:''}${result.opacityTextureObjects?` • opacity maps ${result.opacityTextureObjects}`:''}${result.displacementTextureObjects?` • displacement maps ${result.displacementTextureObjects}`:''}${result.uvObjects?` • UVs ${result.uvObjects}/${result.count}`:''} • ${action}`;
    const detail=exportWarnings.length
      ?'Warning: '+exportWarnings.join(' • ')+'. Original UVs and paint remain in the BoxLab project. '+instruction
      :`${result.count} object${result.count===1?'':'s'} • ${result.uvObjects||0} with UVs • ${result.colourTextureObjects||0} with colour textures${result.opacityTextureObjects?` • ${result.opacityTextureObjects} with opacity maps`:''}${result.blendedSolidObjects?` • ${result.blendedSolidObjects} with uniform transparency`:''}${result.blendedColourObjects?` • ${result.blendedColourObjects} with colour texture transparency`:''}. ${instruction}`;
    const finishNote=materialWarnings.length?' Warning: '+materialWarnings.join(' • ')+'.':'';
    const finishSummary=materialWarnings.length?` • WARNING: ${materialWarnings.length} object(s) exported with one default finish`:'';
    const placement=result.mixedSourcePlacement?' Mixed NOM sources: kept current BoxLab placement for all parts.':'';
    const occlusion=result.omittedOcclusionObjects||[];
    const occlusionSummary=occlusion.length?` • AO omitted on ${occlusion.length} object(s)`:'';
    const occlusionNote=occlusion.length?` Ambient occlusion (AO) maps not included for ${occlusion.join(', ')}. Use GLB to retain those maps.`:'';
    const primitiveNote=(result.livePrimitiveNodes?' • '+result.livePrimitiveNodes+' live Nomad primitives':'')+(result.bakedPrimitiveObjects?.length?' • Polygon fallback: '+result.bakedPrimitiveObjects.join(', '):'');
    reportNomad(message+finishSummary+occlusionSummary+placement+primitiveNote,detail+finishNote+occlusionNote+placement+primitiveNote);
}
async function exportNomad(){
  if(shareButton.disabled)return;
  const sceneObjects=objects();if(!sceneObjects.length){reportNomad('NOMAD • no visible editable objects');return;}
  shareButton.disabled=true;
  try{
    reportNomad('NOMAD • building scene…');
    const result=await buildNOM(sceneObjects,geometry==='subd'),mime='application/x-nomad-sculpt';
    downloadBlob(new Blob([result.bytes],{type:mime}),cleanName(nameInput?.value)+'.nom',60000);
    reportNomadResult(result,'open browser download, then Open In / Share → Nomad','Open the .nom from Downloads, then Share → Nomad.');
  }catch(error){reportNomad(`NOMAD export failed • ${error?.message||error}`);}
  finally{shareButton.disabled=false;}
}
function extension(){return format==='glb'?'glb':'obj';}
function filename(){return cleanName(nameInput?.value)+'.'+extension();}
function downloadBlob(blob,fileName,revokeAfter=1200){
  const url=URL.createObjectURL(blob),a=document.createElement('a');
  a.href=url;a.download=fileName;document.body.appendChild(a);a.click();a.remove();
  setTimeout(()=>URL.revokeObjectURL(url),revokeAfter);
}

async function shareBlob(blob,fileName,mime){
  if(!(navigator.share&&typeof File!=='undefined'))return 'unavailable';
  const file=new File([blob],fileName,{type:mime});
  if(navigator.canShare&&!navigator.canShare({files:[file]}))return 'unavailable';
  try{
    await navigator.share({files:[file]});
    return 'shared';
  }catch(error){
    if(error?.name==='AbortError')return 'cancelled';
    throw error;
  }
}

async function saveBlob(blob,fileName,mime,{description=format==='glb'?'GLB 3D Model':'Wavefront OBJ',suffix=extension()}={}){
  if(typeof window.showSaveFilePicker==='function'){
    try{
      const handle=await window.showSaveFilePicker({
        suggestedName:fileName,
        types:[{description,accept:{[mime]:['.'+suffix]}}]
      });
      const writable=await handle.createWritable();
      await writable.write(blob);
      await writable.close();
      return 'saved';
    }catch(error){
      if(error?.name==='AbortError')return 'cancelled';
    }
  }
  try{
    if(navigator.share&&typeof File!=='undefined'){
      const file=new File([blob],fileName,{type:mime});
      if(!navigator.canShare||navigator.canShare({files:[file]})){
        await navigator.share({files:[file]});
        return 'shared';
      }
    }
  }catch(error){
    if(error?.name==='AbortError')return 'cancelled';
  }
  downloadBlob(blob,fileName);
  return 'downloaded';
}
function faceNormal(mesh,face){
  const n=new THREE.Vector3();
  if(!face?.length)return n.set(0,1,0);
  for(let i=0;i<face.length;i++){
    const a=mesh.vertices[face[i]],b=mesh.vertices[face[(i+1)%face.length]];
    if(!a||!b)continue;
    n.x+=(a.y-b.y)*(a.z+b.z);
    n.y+=(a.z-b.z)*(a.x+b.x);
    n.z+=(a.x-b.x)*(a.y+b.y);
  }
  return n.lengthSq()>1e-12?n.normalize():n.set(0,1,0);
}
function triangulateFace(mesh,face,preserveFaceWinding=false){
  if(face.length===3)return [[face[0],face[1],face[2]]];
  const normal=faceNormal(mesh,face),ax=Math.abs(normal.x),ay=Math.abs(normal.y),az=Math.abs(normal.z);
  const points=face.map(index=>{
    const v=mesh.vertices[index];
    if(ax>=ay&&ax>=az)return new THREE.Vector2(v.y,v.z);
    if(ay>=az)return new THREE.Vector2(v.x,v.z);
    return new THREE.Vector2(v.x,v.y);
  });
  const tris=THREE.ShapeUtils.triangulateShape(points,[]);
  // Earcut normalizes projected winding. Preview faces must retain the source
  // polygon's orientation; swap triangle indices, never positions or UV corners.
  if(preserveFaceWinding){
    const winding=Math.sign(THREE.ShapeUtils.area(points));
    for(const t of tris){
      const a=points[t[0]],b=points[t[1]],c=points[t[2]];
      const direction=Math.sign((b.x-a.x)*(c.y-a.y)-(b.y-a.y)*(c.x-a.x));
      if(winding&&direction&&direction!==winding)[t[1],t[2]]=[t[2],t[1]];
    }
  }
  return tris.length?tris.map(t=>t.map(local=>face[local])):[];
}
function normalizedFaceGroup(mesh,faceIndex){
  const value=mesh.faceGroups?.[faceIndex];
  return typeof value==='string'&&value.trim()?value.trim():null;
}
function topologySignature(mesh){return meshTopologySignature(mesh);}
function geometrySignature(mesh){
  if(!mesh?.vertices)return'';
  return topologySignature(mesh)+'#'+mesh.vertices.map(vertex=>[vertex.x,vertex.y,vertex.z].map(value=>Number(value).toPrecision(12)).join(',')).join('|');
}
// Shared exact imported face-material guard for inspection and Base GLB export.
function faceMaterialAssignments(mesh,payload){
  const ids=payload?.faceMaterialIndices;
  return payload?.source==='glb'&&payload.version===1&&payload.materialTopologySignature===topologySignature(mesh)&&Array.isArray(ids)&&ids.length===mesh.faces.length&&ids.every(id=>Number.isInteger(id)&&id>=0&&payload.materialIndices?.includes(id)&&payload.materials?.[id])?ids:null;
}
// Temporary viewport inspection reuses the same triangulation/corner mapping.
// No import-fit restoration: preview positions stay in current BoxLab coordinates.
function buildUVPreviewGeometry(mesh,payload,{materials=false,faceIndices=false}={}){
  if(!Array.isArray(mesh?.vertices)||!mesh.vertices.length||!Array.isArray(mesh?.faces)||!mesh.faces.length||mesh.faces.some(f=>!Array.isArray(f))||payload?.version!==1||!['glb','boxlab','nomad'].includes(payload?.source)||payload.uvTopologySignature!==topologySignature(mesh))return null;
  const uvs=payload.uvCorners;if(!Array.isArray(uvs)||uvs.length!==mesh.faces.length)return null;
  const cornerCap=globalThis.__boxlabExportAs?.maxUVPreviewCorners??20000;let corners=0,triangles=0;
  for(let fi=0;fi<mesh.faces.length;fi++){
    const face=mesh.faces[fi],uv=uvs[fi];
    if(!Array.isArray(face)||face.length<3||new Set(face).size!==face.length||!Array.isArray(uv)||uv.length!==face.length)return null;
    corners+=face.length;triangles+=face.length-2;if(corners>cornerCap)return null;
    if(face.some(id=>!Number.isInteger(id)||id<0||id>=mesh.vertices.length)||uv.some(p=>!Array.isArray(p)||p.length!==2||p.some(n=>!Number.isFinite(n)||!Number.isFinite(Math.fround(n)))))return null;
    for(const id of face){const v=mesh.vertices[id];if(!v||![v.x,v.y,v.z].every(n=>Number.isFinite(n)&&Number.isFinite(Math.fround(n))))return null;}
  }
  const faceMaterials=materials?faceMaterialAssignments(mesh,payload):null;
  if(materials&&!faceMaterials)return null;
  const built=editableToGeometry(mesh,{uvs,preserveUVSeams:true,preserveFaceWinding:true,faceMaterials,previewFaceIndices:faceIndices}),geometry=built.geometry;
  if(!built.uvRestored||geometry.index?.count!==triangles*3){geometry.dispose();return null;}
  return geometry;
}
function editableToGeometry(mesh,channels={}){
  const cornerUVs=channels?.uvs||null;
  const cornerTangents=channels?.tangents||null;
  const cornerColors=channels?.colors||null;
  const morphTargets=channels?.morphTargets||null;
  const morphWeights=Array.isArray(channels?.morphWeights)?channels.morphWeights:[];
  const importFit=channels?.importFit||null;
  const fitScale=Number(importFit?.scale||1);
  const fitCenter=Array.isArray(importFit?.center)&&importFit.center.length>=3?importFit.center:[0,0,0];
  const restoreFit=Number.isFinite(fitScale)&&Math.abs(fitScale)>1e-12;
  const buckets=new Map();
  for(let faceIndex=0;faceIndex<(mesh.faces||[]).length;faceIndex++){
    const face=mesh.faces[faceIndex];
    if(!Array.isArray(face)||face.length<3)continue;
    const group=normalizedFaceGroup(mesh,faceIndex);
    const key=channels.faceMaterials?(channels.materialFacegroups?JSON.stringify([group,channels.faceMaterials[faceIndex]]):channels.faceMaterials[faceIndex]):group??'__BOXLAB_UNGROUPED__';
    if(!buckets.has(key))buckets.set(key,{name:group,materialIndex:channels.faceMaterials?.[faceIndex],triangles:[]});
    for(const tri of triangulateFace(mesh,face,channels.preserveFaceWinding===true))buckets.get(key).triangles.push({tri,faceIndex});
  }

  let uvComplete=Array.isArray(cornerUVs)&&cornerUVs.length===mesh.faces.length;
  let tangentComplete=Array.isArray(cornerTangents)&&cornerTangents.length===mesh.faces.length;
  let colorComplete=Array.isArray(cornerColors)&&cornerColors.length===mesh.faces.length;
  let morphComplete=Array.isArray(morphTargets)&&morphTargets.length>0&&morphTargets.every(target=>Array.isArray(target?.position)&&target.position.length===mesh.faces.length);
  let colorItemSize=3;
  if(colorComplete){
    for(const faceColors of cornerColors||[]){
      for(const color of faceColors||[])if(Array.isArray(color)&&color.length>=4){colorItemSize=4;break;}
      if(colorItemSize===4)break;
    }
  }

  const positions=[],uvs=[],tangents=[],colors=[],indices=[],groups=[];
  const morphPositionArrays=Array.isArray(morphTargets)?morphTargets.map(()=>[]):[];
  const vertexMap=new Map();
  const collapseUVVertices=new Set();
  if(uvComplete&&!channels.preserveUVSeams){
    const variants=new Map();
    for(let faceIndex=0;faceIndex<mesh.faces.length;faceIndex++){
      const face=mesh.faces[faceIndex];
      for(let local=0;local<face.length;local++){
        const index=face[local],uv=cornerUVs?.[faceIndex]?.[local];
        if(!(Array.isArray(uv)&&uv.length>=2&&uv.slice(0,2).every(Number.isFinite)))continue;
        if(!variants.has(index))variants.set(index,new Set());
        variants.get(index).add(Number(uv[0]).toPrecision(8)+','+Number(uv[1]).toPrecision(8));
      }
    }
    for(const [index,set] of variants)if(set.size>=3)collapseUVVertices.add(index);
  }
  const keyNumber=value=>Number(value).toPrecision(12);
  const cornerData=(faceIndex,index)=>{
    const face=mesh.faces[faceIndex],local=face.indexOf(index);
    const uv=uvComplete?cornerUVs?.[faceIndex]?.[local]:null;
    const tangent=tangentComplete?cornerTangents?.[faceIndex]?.[local]:null;
    const color=colorComplete?cornerColors?.[faceIndex]?.[local]:null;
    const morphs=morphComplete?morphTargets.map(target=>target?.position?.[faceIndex]?.[local]):[];
    if(uvComplete&&!(Array.isArray(uv)&&uv.length>=2&&uv.slice(0,2).every(Number.isFinite)))uvComplete=false;
    if(tangentComplete&&!(Array.isArray(tangent)&&tangent.length>=4&&tangent.slice(0,4).every(Number.isFinite)))tangentComplete=false;
    if(colorComplete&&!(Array.isArray(color)&&color.length>=3&&color.slice(0,3).every(Number.isFinite)))colorComplete=false;
    if(morphComplete&&morphs.some(delta=>!(Array.isArray(delta)&&delta.length>=3&&delta.slice(0,3).every(Number.isFinite))))morphComplete=false;
    return{local,uv,tangent,color,morphs};
  };
  const cornerKey=(index,data)=>{
    const parts=[String(index)];
    const collapseUV=collapseUVVertices.has(index);
    if(uvComplete&&!collapseUV)parts.push('u:'+data.uv.slice(0,2).map(keyNumber).join(','));
    if(tangentComplete&&!collapseUV)parts.push('t:'+data.tangent.slice(0,4).map(keyNumber).join(','));
    if(colorComplete)parts.push('c:'+data.color.slice(0,colorItemSize).map(value=>keyNumber(Number.isFinite(value)?value:1)).join(','));
    if(morphComplete)data.morphs.forEach((delta,targetIndex)=>parts.push('m'+targetIndex+':'+delta.slice(0,3).map(keyNumber).join(',')));
    return parts.join('|');
  };
  const emitVertex=(index,data)=>{
    const key=cornerKey(index,data);
    const existing=vertexMap.get(key);
    if(existing!==undefined)return existing;
    const v=mesh.vertices[index];
    const next=positions.length/3;
    let px=v.x,py=v.y,pz=v.z;
    if(morphComplete&&morphWeights.length){
      data.morphs.forEach((delta,targetIndex)=>{
        const weight=Number(morphWeights[targetIndex]??0);
        if(weight&&Array.isArray(delta)){px-=delta[0]*weight;py-=delta[1]*weight;pz-=delta[2]*weight;}
      });
    }
    if(restoreFit){
      px=px/fitScale+Number(fitCenter[0]||0);
      py=py/fitScale+Number(fitCenter[1]||0);
      pz=pz/fitScale+Number(fitCenter[2]||0);
    }
    positions.push(px,py,pz);
    if(uvComplete)uvs.push(data.uv[0],data.uv[1]);
    if(tangentComplete)tangents.push(data.tangent[0],data.tangent[1],data.tangent[2],data.tangent[3]);
    if(colorComplete){
      colors.push(data.color[0],data.color[1],data.color[2]);
      if(colorItemSize===4)colors.push(Number.isFinite(data.color[3])?data.color[3]:1);
    }
    if(morphComplete)data.morphs.forEach((delta,targetIndex)=>{
      const inv=restoreFit?1/fitScale:1;
      morphPositionArrays[targetIndex].push(delta[0]*inv,delta[1]*inv,delta[2]*inv);
    });
    vertexMap.set(key,next);
    return next;
  };

  const previewFaces=channels.previewFaceIndices?[]:null,previewVertices=channels.previewFaceIndices?[]:null;
  for(const bucket of buckets.values()){
    const start=indices.length;
    for(const item of bucket.triangles){
      if(previewFaces){previewFaces.push(item.faceIndex);previewVertices.push(...item.tri);}
      for(const index of item.tri){
        const data=cornerData(item.faceIndex,index);
        indices.push(emitVertex(index,data));
      }
    }
    const count=indices.length-start;
    if(count)groups.push(channels.faceMaterials?{start,count,name:bucket.name,materialIndex:bucket.materialIndex}:{start,count,name:bucket.name});
  }

  const geometry=new THREE.BufferGeometry();
  if(previewFaces){geometry.userData.boxlabTriangleFaces=Object.freeze(previewFaces);geometry.userData.boxlabTriangleVertices=Object.freeze(previewVertices);}
  geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
  geometry.setIndex(indices);
  const vertexCount=positions.length/3;
  const uvRestored=uvComplete&&uvs.length===vertexCount*2;
  const tangentsRestored=tangentComplete&&tangents.length===vertexCount*4;
  const vertexColorsRestored=colorComplete&&colors.length===vertexCount*colorItemSize;
  const morphTargetsRestored=morphComplete&&morphPositionArrays.every(values=>values.length===vertexCount*3);
  if(uvRestored)geometry.setAttribute('uv',new THREE.Float32BufferAttribute(uvs,2));
  if(tangentsRestored)geometry.setAttribute('tangent',new THREE.Float32BufferAttribute(tangents,4));
  if(vertexColorsRestored)geometry.setAttribute('color',new THREE.Float32BufferAttribute(colors,colorItemSize));
  if(morphTargetsRestored){
    geometry.morphAttributes.position=morphPositionArrays.map(values=>new THREE.Float32BufferAttribute(values,3));
    geometry.morphTargetsRelative=true;
  }
  groups.forEach((group,index)=>geometry.addGroup(group.start,group.count,index));
  geometry.userData.boxlabFaceGroups=groups.map(group=>group.name);
  if(channels.faceMaterials)geometry.userData.boxlabFaceMaterials=groups.map(group=>group.materialIndex);
  geometry.userData.boxlabUVRestored=uvRestored;
  geometry.userData.boxlabTangentsRestored=tangentsRestored;
  geometry.userData.boxlabVertexColorsRestored=vertexColorsRestored;
  geometry.userData.boxlabMorphTargetsRestored=morphTargetsRestored;
  geometry.userData.boxlabIndexed=true;
  geometry.userData.boxlabExportVertexCount=vertexCount;
  geometry.userData.boxlabExportIndexCount=indices.length;
  geometry.computeVertexNormals();
  geometry.computeBoundingBox();
  geometry.computeBoundingSphere();
  return{geometry,groups,uvRestored,tangentsRestored,vertexColorsRestored,morphTargetsRestored,vertexCount,indexCount:indices.length};
}

function nomadGroupColour(index,total){
  const hue=(index*.618033988749895)%1;
  const colour=new THREE.Color().setHSL(hue,.72,.54,THREE.SRGBColorSpace);
  return[colour.r,colour.g,colour.b];
}
function sharedNomadMaterial(){
  const material=new THREE.MeshStandardMaterial({color:0xbac5d4,roughness:.72,metalness:0,side:THREE.DoubleSide});
  material.name='BoxLab Material';
  material.userData.boxlabNomadSharedMaterial=true;
  return material;
}
function cloneJSON(value){
  return value==null?value:JSON.parse(JSON.stringify(value));
}
function remapTextureRefs(material,textureBase){
  const copy=cloneJSON(material||{});
  const bump=info=>{if(info&&Number.isInteger(info.index))info.index+=textureBase;};
  bump(copy.pbrMetallicRoughness?.baseColorTexture);
  bump(copy.pbrMetallicRoughness?.metallicRoughnessTexture);
  bump(copy.normalTexture);
  bump(copy.occlusionTexture);
  bump(copy.emissiveTexture);
  return copy;
}
function patchNomadFaceGroupGLB(buffer,objectDetails){
  const source=new Uint8Array(buffer);
  const view=new DataView(source.buffer,source.byteOffset,source.byteLength);
  if(view.getUint32(0,true)!==0x46546c67)throw new Error('GLB patch failed: invalid header');
  let offset=12,jsonChunk=null,binChunk=null;
  const chunks=[];
  while(offset<source.byteLength){
    const length=view.getUint32(offset,true),type=view.getUint32(offset+4,true);
    const data=source.slice(offset+8,offset+8+length);
    chunks.push({type,data});
    if(type===0x4e4f534a)jsonChunk={type,data};
    if(type===0x004e4942)binChunk={type,data};
    offset+=8+length;
  }
  if(!jsonChunk)throw new Error('GLB patch failed: JSON chunk missing');
  const jsonText=new TextDecoder().decode(jsonChunk.data).replace(/\u0000+$/,'').trimEnd();
  const gltf=JSON.parse(jsonText);
  let bin=binChunk?.data?new Uint8Array(binChunk.data):new Uint8Array();
  const appendBinary=data=>{
    const bytes=data instanceof Uint8Array?data:new Uint8Array(data||[]);
    const start=(bin.length+3)&~3;
    const end=start+bytes.length;
    const paddedEnd=(end+3)&~3;
    const next=new Uint8Array(paddedEnd);
    next.set(bin,0);
    next.set(bytes,start);
    bin=next;
    return{byteOffset:start,byteLength:bytes.length};
  };
  gltf.bufferViews ||= [];
  gltf.images ||= [];
  gltf.samplers ||= [];
  gltf.textures ||= [];
  gltf.materials ||= [];
  let passthroughObjects=0;const paintMaterials=new Map(),paintTextures=new Map();
  const addPaintTexture=image=>{
   if(paintTextures.has(image.choice.data))return paintTextures.get(image.choice.data);
   const appended=appendBinary(image.choice.data),bufferView=gltf.bufferViews.length;gltf.bufferViews.push({buffer:0,...appended});
   const imageIndex=gltf.images.length;gltf.images.push({name:image.name,mimeType:image.choice.mime,bufferView});
   const sampler=gltf.samplers.length;gltf.samplers.push({wrapS:33071,wrapT:33071,magFilter:9729,minFilter:9729});
   const texture=gltf.textures.length;gltf.textures.push({source:imageIndex,sampler});paintTextures.set(image.choice.data,texture);return texture;
  };
  const meshes=gltf.meshes||[];
  for(let meshIndex=0;meshIndex<meshes.length;meshIndex++){
    const mesh=meshes[meshIndex],detail=objectDetails[meshIndex];
    if(!detail)continue;
    const passthrough=detail.passthrough||null;
    const names=detail.groupNames||[];
    const preservedNomad=cloneJSON(passthrough?.meshExtras?.nomad||{});
    mesh.extras={
      ...(cloneJSON(passthrough?.meshExtras)||{}),
      ...(mesh.extras||{})
    };
    mesh.extras.nomad={
      ...preservedNomad,
      ...(mesh.extras.nomad||{}),
      version:Number(preservedNomad.version||1),
      mesh_type:preservedNomad.mesh_type||'multiresolution',
      multires_level:Number.isFinite(preservedNomad.multires_level)?preservedNomad.multires_level:0,
      multires_level_count:Number.isFinite(preservedNomad.multires_level_count)?preservedNomad.multires_level_count:1,
      groups:names.map((name,index)=>{
        const preserved=preservedNomad.groups?.[index]||{};
        return{
          ...preserved,
          name:name||preserved.name||('FaceGroup '+(index+1)),
          color:Array.isArray(preserved.color)?preserved.color:nomadGroupColour(index,names.length)
        };
      })
    };
    const node=(gltf.nodes||[]).find(entry=>entry?.mesh===meshIndex);
    if(node&&passthrough?.nodeExtras){
      node.extras={...(cloneJSON(passthrough.nodeExtras)||{}),...(node.extras||{})};
    }
    const targetCount=mesh.primitives?.[0]?.targets?.length||0;
    const activeWeights=Array.isArray(passthrough?.activeMorphWeights)&&passthrough.activeMorphWeights.length===targetCount?passthrough.activeMorphWeights:null;
    const weightSource=passthrough?.morphWeightSource||'none';
    if(weightSource==='node'){
      if(node&&activeWeights)node.weights=cloneJSON(activeWeights);
      else if(node&&Array.isArray(passthrough?.nodeWeights)&&targetCount===passthrough.nodeWeights.length)node.weights=cloneJSON(passthrough.nodeWeights);
      delete mesh.weights;
    }else if(weightSource==='mesh'){
      if(node)delete node.weights;
      if(activeWeights)mesh.weights=cloneJSON(activeWeights);
      else if(Array.isArray(passthrough?.meshWeights)&&targetCount===passthrough.meshWeights.length)mesh.weights=cloneJSON(passthrough.meshWeights);
    }else{
      if(node)delete node.weights;
      delete mesh.weights;
    }
    (mesh.primitives||[]).forEach((primitive,index)=>{
      primitive.extras=primitive.extras||{};
      const group=detail.groupIds?.[index]??index;
      primitive.extras.nomad={...(primitive.extras.nomad||{}),group};
    });

    if(detail.paintImage||detail.roughnessImage||detail.metalnessImage){
      const image=detail.paintImage,roughness=detail.scalarImage||detail.roughnessImage,metalness=!!detail.metalnessImage;
      const colourTexture=image?addPaintTexture(image):null,roughnessTexture=roughness?addPaintTexture(roughness):null;
      const hasOpacity=!!detail.opacityImage,materialKey=JSON.stringify([colourTexture,roughnessTexture,metalness,hasOpacity,image?.materialFactors?.roughness,image?.materialFactors?.metalness,image?.materialFactors?.doubleSided]);let material=paintMaterials.get(materialKey);
      if(material===undefined){
       material=gltf.materials.length;gltf.materials.push({name:'BoxLab painted material',pbrMetallicRoughness:{...(image?{baseColorTexture:{index:colourTexture,texCoord:0}}:{}),...(roughness?{metallicRoughnessTexture:{index:roughnessTexture,texCoord:0}}:{}),baseColorFactor:[1,1,1,1],roughnessFactor:roughness?1:(image?.materialFactors?.roughness??1),metallicFactor:metalness?1:(image?.materialFactors?.metalness??0)},alphaMode:hasOpacity?'BLEND':'OPAQUE',doubleSided:hasOpacity||image?.materialFactors?.doubleSided===true});paintMaterials.set(materialKey,material);
      }
      for(const primitive of mesh.primitives||[])primitive.material=material;
    }else if(passthrough?.materials?.length){
      passthroughObjects++;
      const samplerBase=gltf.samplers.length;
      for(const sampler of passthrough.samplers||[])gltf.samplers.push(cloneJSON(sampler));
      const imageBase=gltf.images.length;
      for(const imageEntry of passthrough.images||[]){
        const definition=cloneJSON(imageEntry?.definition||{});
        delete definition.uri;
        if(imageEntry?.data?.length){
          const appended=appendBinary(imageEntry.data);
          definition.bufferView=gltf.bufferViews.length;
          gltf.bufferViews.push({buffer:0,byteOffset:appended.byteOffset,byteLength:appended.byteLength});
        }else{
          delete definition.bufferView;
        }
        gltf.images.push(definition);
      }
      const textureBase=gltf.textures.length;
      for(const texture of passthrough.textures||[]){
        const next=cloneJSON(texture);
        if(Number.isInteger(next.sampler))next.sampler+=samplerBase;
        if(Number.isInteger(next.source))next.source+=imageBase;
        gltf.textures.push(next);
      }
      const materialBase=gltf.materials.length;
      for(const material of passthrough.materials||[])gltf.materials.push(remapTextureRefs(material,textureBase));
      const sourceMaterial=Number.isInteger(passthrough.materialIndices?.[0])?passthrough.materialIndices[0]:0;
      const materialIndex=materialBase+Math.min(sourceMaterial,Math.max(0,passthrough.materials.length-1));
      if(detail.materialIndices){
        if(detail.materialIndices.length!==(mesh.primitives||[]).length||detail.materialIndices.some(id=>!Number.isInteger(id)||id<0||!passthrough.materials[id]))throw Error('GLB material slots no longer match exported primitives');
        (mesh.primitives||[]).forEach((primitive,index)=>primitive.material=materialBase+detail.materialIndices[index]);
      }else for(const primitive of mesh.primitives||[])primitive.material=materialIndex;
    }
  }
  if(gltf.buffers?.length)gltf.buffers[0].byteLength=bin.length;
  else if(bin.length)gltf.buffers=[{byteLength:bin.length}];

  const encoded=new TextEncoder().encode(JSON.stringify(gltf));
  const paddedLength=(encoded.length+3)&~3;
  const padded=new Uint8Array(paddedLength);padded.fill(0x20);padded.set(encoded);
  const rebuilt=[];
  let wroteBin=false;
  for(const chunk of chunks){
    if(chunk.type===0x4e4f534a)rebuilt.push({type:chunk.type,data:padded});
    else if(chunk.type===0x004e4942){rebuilt.push({type:chunk.type,data:bin});wroteBin=true;}
    else rebuilt.push(chunk);
  }
  if(bin.length&&!wroteBin)rebuilt.push({type:0x004e4942,data:bin});
  const total=12+rebuilt.reduce((sum,chunk)=>sum+8+chunk.data.length,0);
  const out=new Uint8Array(total),outView=new DataView(out.buffer);
  outView.setUint32(0,0x46546c67,true);outView.setUint32(4,2,true);outView.setUint32(8,total,true);
  let write=12;
  for(const chunk of rebuilt){
    outView.setUint32(write,chunk.data.length,true);outView.setUint32(write+4,chunk.type,true);
    out.set(chunk.data,write+8);write+=8+chunk.data.length;
  }
  globalThis.__boxlabNomadRoundTrip ||= {};
  globalThis.__boxlabNomadRoundTrip.lastPassthrough={objects:passthroughObjects};
  return out.buffer;
}
async function verifyGLB(buffer,expectedObjects,expectedGroupSlots){
  const loader=new GLTFLoader();
  const gltf=await loader.parseAsync(buffer,'');
  let objects=0,groupSlots=0;
  const details=[];
  gltf.scene.updateMatrixWorld(true);
  gltf.scene.traverse(node=>{
    if(node.userData?.boxlabRoundTripObject!==true)return;
    objects++;
    let slots=0;
    node.traverse(part=>{
      if(!part.isMesh||!part.geometry)return;
      slots+=Math.max(
        part.geometry.groups?.length||0,
        Array.isArray(part.material)?part.material.length:(part.material?1:0),
        1
      );
    });
    groupSlots+=slots;
    details.push({name:node.name||('Object '+objects),groupSlots:slots});
  });
  const pass=objects===expectedObjects&&groupSlots===expectedGroupSlots;
  const report={pass,objects,groupSlots,expectedObjects,expectedGroupSlots,details};
  globalThis.__boxlabNomadRoundTrip ||= {};
  globalThis.__boxlabNomadRoundTrip.lastExportVerification=report;
  if(!pass)throw new Error('GLB self-check failed: expected '+expectedObjects+' object(s) / '+expectedGroupSlots+' group slot(s), got '+objects+' / '+groupSlots);
  return report;
}
// Convert only native finishes with a direct glTF equivalent. The existing
// GLB material patch owns indexing and binary embedding; saved NOM stays intact.
function nativeGLBMap(payload,slot,{scalar=false,alpha=false}={}){
  const t=payload.nomadMaterial.textures?.[slot];
  const pair=(v,value)=>Array.isArray(v)&&v.length===2&&v.every(n=>n===value);
  if(!t||!['auto','uv'].includes(t.projection??'auto')||!pair(t.scale??[1,1],1)||!pair(t.offset??[0,0],0)||
     (t.rotation??0)!==0||(t.wrapS??'repeat')!=='repeat'||(t.wrapT??'repeat')!=='repeat'||
     (t.minFilter??'auto')!=='auto'||(t.magFilter??'auto')!=='auto')return null;
  const image=payload.images?.[t.index],data=image?.data,mime=image?.definition?.type;
  if(!(data instanceof Uint8Array)||data.length<33||data.length>(payload.nomadMaterial?.name==='BoxLab PBR slots'?16:8)*1024*1024)return null;
  if(mime==='image/jpeg'&&!scalar&&!alpha){
    try{if(inspectPaintImage(data).mime!=='image/jpeg')return null;}catch{return null;}
    // Orientation metadata is not a UV transform; reject EXIF JPEG to keep
    // both source order and the display sampling convention unambiguous.
    const v=new DataView(data.buffer,data.byteOffset,data.byteLength);
    for(let at=2;at+4<=data.length;){
      if(data[at++]!==255)return null;while(data[at]===255)at++;
      const marker=data[at++];if(marker===0xda||marker===0xd9)break;
      if(at+2>data.length)return null;const n=v.getUint16(at);
      if(n<2||at+n>data.length||marker===0xe1)return null;at+=n;
    }
  }else if(mime==='image/png'){
    if(![137,80,78,71,13,10,26,10].every((v,i)=>data[i]===v))return null;
    const png=new DataView(data.buffer,data.byteOffset,data.byteLength);
    const max=scalar&&payload.nomadMaterial?.name!=='BoxLab PBR slots'?1024:2048;
    if(png.getUint32(8)!==13||png.getUint32(12)!==0x49484452||
       [png.getUint32(16),png.getUint32(20)].some(n=>n<(scalar?16:1)||n>max)||data[24]!==8||
       !(scalar?[0]:alpha?[6]:[2,6]).includes(data[25])||data[28]!==0)return null;
  }else return null;
  return {definition:{mimeType:mime,name:t.name||('Nomad '+slot)},data};
}
function nativeFinishForGLB(payload,packed=null,colourOverride=null){
  if(payload?.source!=='nomad')return null;
  const m=payload.nomadMaterial;
  if(!m)return null;
  const unit=v=>Number.isFinite(v)&&v>=0&&v<=1;
  const rgb=v=>Array.isArray(v)&&v.length===3&&v.every(unit);
  const slots=Object.keys(m.textures||{}),kind=m.material_type??'opaque',blend=kind==='blending',separate=slots.includes('opacity');
  if(!['opaque','blending'].includes(kind)||!unit(m.opacity??1)||!blend&&(m.opacity??1)!==1||
     (separate?(!blend||!unit(m.factorOpacity??1)||[1,true].includes(m.use_color_opacity)||!colourOverride):(m.factorOpacity??1)!==1)||m.flip_culling===true||m.always_unlit===true||(m.reflectance??.5)!==.5||
     m.absorption_enable===true||![-1,0,1,undefined].includes(m.two_sided)||![0,1,false,true,undefined].includes(m.use_color_opacity)||
     !unit(m.roughness??.25)||!unit(m.metalness??0)||slots.some(k=>!['color','normal','emissive','roughness','metalness','opacity'].includes(k)))return null;
  const images=[],textures=[],pbrMetallicRoughness={roughnessFactor:m.roughness??.25,metallicFactor:m.metalness??0};
  let colour=m.color??[1,1,1];
  const material={name:'Nomad material',pbrMetallicRoughness,alphaMode:blend?'BLEND':'OPAQUE',doubleSided:m.two_sided!==0};
  const add=image=>{const i=images.length;images.push(image);textures.push({source:i});return {index:i,texCoord:0};};
  if(slots.includes('color')){
    const colourAlpha=[1,true].includes(m.use_color_opacity);
    if((colourAlpha&&!blend)||!rgb(colour)||colour.some(v=>v!==1))return null;
    // For uniform blending without authored colour alpha, PNG alpha must
    // be stripped explicitly; JPEG has no alpha. A separate scalar plane
    // supplies the replacement straight alpha in colourOverride.
    const source=nativeGLBMap(payload,'color',{alpha:colourAlpha});if(!source)return null;
    if(blend&&!colourAlpha&&source.definition.mimeType==='image/png'&&!colourOverride)return null;
    const image=colourOverride||source;
    colour=m.factorColor??[1,1,1];pbrMetallicRoughness.baseColorTexture=add(image);
  }
  if(!rgb(colour))return null;
  if(separate&&!slots.includes('color'))pbrMetallicRoughness.baseColorTexture=add(colourOverride);
  pbrMetallicRoughness.baseColorFactor=[...colour,blend?(m.opacity??1)*(separate?m.factorOpacity??1:1):1];
  if(slots.includes('normal')){
    const scale=m.factorNormal??1;
    if(!Number.isFinite(scale)||scale<0||scale>8||m.normal_neg_y===true||m.flip_y===true)return null;
    const image=nativeGLBMap(payload,'normal');if(!image)return null;
    material.normalTexture={...add(image),scale};
  }
  if(slots.includes('emissive')){
    const factor=m.factorEmissive??[1,1,1],strength=m.factorEmissiveStrength??1;
    if(!rgb(factor)||strength!==1)return null;
    const image=nativeGLBMap(payload,'emissive');if(!image)return null;
    material.emissiveTexture=add(image);material.emissiveFactor=[...factor];
  }
  if(slots.includes('roughness')||slots.includes('metalness')){
    if(!packed)return null;
    for(const slot of ['roughness','metalness'])if(slots.includes(slot)){
      const factor=m[slot==='roughness'?'factorRoughness':'factorMetalness']??1;
      if(!unit(factor)||!nativeGLBMap(payload,slot,{scalar:true}))return null;
      pbrMetallicRoughness[slot==='roughness'?'roughnessFactor':'metallicFactor']=factor;
    }
    pbrMetallicRoughness.metallicRoughnessTexture=add(packed);
  }
  if(images.reduce((n,i)=>n+i.data.length,0)>24*1024*1024)return null;
  return {images,textures,materialIndices:[0],materials:[material]};
}
// Only lossless same-size native 8-bit grayscale PNG planes are packed. The
// raw decoder/encoder share the original NOM scalar PNG owner, not a canvas.
function nativeAsyncMaps(payload){
  const m=payload?.nomadMaterial,slots=m?.textures||{};
  return !!(slots.roughness||slots.metalness||slots.opacity||(slots.color&&m.material_type==='blending'&&![1,true].includes(m.use_color_opacity)));
}
async function nativeFinishWithMaps(payload){
  const m=payload.nomadMaterial,slots=m?.textures||{},large=m.name==='BoxLab PBR slots';
  const rough=slots.roughness?nativeGLBMap(payload,'roughness',{scalar:true}):null;
  const metal=slots.metalness?nativeGLBMap(payload,'metalness',{scalar:true}):null;
  if(slots.roughness&&!rough||slots.metalness&&!metal)return null;
  let packed=null,colourOverride=null,resampledOpacity=false;
  try{
    if(rough||metal){
      const r=rough?await decodeNomadHeightPNG(rough.data,large):null,b=metal?await decodeNomadHeightPNG(metal.data,large):null;
      const {width,height}=r||b;
      if(r&&b&&(r.width!==b.width||r.height!==b.height))return null;
      const pixels=new Uint8Array(width*height*4);
      for(let i=0;i<width*height;i++){pixels[4*i]=255;pixels[4*i+1]=r?r.samples[i]:255;pixels[4*i+2]=b?b.samples[i]:255;pixels[4*i+3]=255;}
      packed={definition:{mimeType:'image/png',name:'Nomad roughness / metalness'},data:await encodeNomadDataPNG(pixels,width,height,large)};
    }
    if(slots.opacity){
      // Standard straight-alpha blend: keep uniform factor independent of
      // the sampled map. Do not multiply two nonconstant alpha maps (their
      // filtered product would differ), or guess other projections. Only the
      // normal 1024 colour / 512 opacity paint sizes may be resampled.
      if(m.material_type!=='blending'||[1,true].includes(m.use_color_opacity))return null;
      const opacity=nativeGLBMap(payload,'opacity',{scalar:true});if(!opacity)return null;
      const a=await decodeNomadHeightPNG(opacity.data,large),{width,height}=a;
      let pixels=new Uint8Array(width*height*4).fill(255);
      if(slots.color){
        const source=nativeGLBMap(payload,'color');if(source?.definition.mimeType!=='image/png')return null;
        const c=await decodeNomadColourPixels(source.data,large);
        if(c.width!==width||c.height!==height){
          const data=await encodeNativeRepeatOpacityPNG(c,a,large);
          colourOverride={definition:{mimeType:'image/png',name:'Nomad colour / resampled opacity'},data};
          resampledOpacity=true;
        }else pixels=c.rgba;
      }
      if(!resampledOpacity){
      for(let i=0;i<a.samples.length;i++)pixels[4*i+3]=a.samples[i];
      colourOverride={definition:{mimeType:'image/png',name:'Nomad colour / opacity'},data:await encodeImportedRGBAPNG(pixels,width,height,true,large)};
      }
    }else if(slots.color&&m.material_type==='blending'&&![1,true].includes(m.use_color_opacity)){
      const source=nativeGLBMap(payload,'color');if(!source)return null;
      if(source.definition.mimeType==='image/png')colourOverride={...source,data:await opaqueNomadColourPNG(source.data,large)};
    }
    const finish=nativeFinishForGLB(payload,packed,colourOverride);
    return finish&&resampledOpacity?{...finish,resampledOpacity:true}:finish;
  }catch{return null;}
}
// The original GLB patch copies authored texture references, but this
// editable mesh writer emits only TEXCOORD_0. Check the maps the output will
// actually use, not unrelated material entries retained by the importer.
function importedGLBTextureInfos(payload,assigned){
  if(payload?.source!=='glb'||!Array.isArray(payload.materials))return [];
  const ids=new Set(assigned||[Number.isInteger(payload.materialIndices?.[0])?payload.materialIndices[0]:0]);
  return [...ids].flatMap(id=>{
    const m=payload.materials[id];if(!m)return [];
    return [m.pbrMetallicRoughness?.baseColorTexture,m.pbrMetallicRoughness?.metallicRoughnessTexture,m.normalTexture,m.occlusionTexture,m.emissiveTexture].filter(Boolean);
  });
}
async function buildGLB(sceneObjects,subd){
  const painted=sceneObjects.some(o=>o?.colourPaint||o?.roughnessPaint||o?.metalnessPaint||o?.opacityPaint);
  const nativeScalars=sceneObjects.some(o=>o?.glbPassthrough?.source==='nomad'&&nativeAsyncMaps(o.glbPassthrough));
  if(painted||nativeScalars){
    sceneObjects=capturePaintExportObjects(sceneObjects);
    // Retained image bytes are immutable resources. Snapshot the mutable
    // native mapping and placement metadata while retaining those buffers.
    if(nativeScalars)for(const o of sceneObjects){
      const p=o.glbPassthrough;if(p?.source!=='nomad')continue;
      o.glbPassthrough={...p,nomadMaterial:cloneJSON(p.nomadMaterial),uvCorners:cloneJSON(p.uvCorners),...(p.nomadImportFit?{nomadImportFit:cloneJSON(p.nomadImportFit)}:{}),images:p.images?.map(i=>({...i,definition:cloneJSON(i.definition)}))};
    }
    if(painted)await preparePaintExportObjects(sceneObjects,{subd,packedScalars:true,includeOpacity:true,owner:{topologySignature,buildUVPreviewGeometry,padPaintEdges:true}});
  }
  const root=new THREE.Group();
  root.name='BoxLab';
  let count=0,faceGroupCount=0,groupSlotCount=0,uvRestoredCount=0,tangentsRestoredCount=0,vertexColorsRestoredCount=0,morphTargetsRestoredCount=0;
  const objectDetails=[];
  // Restore the one common native import frame only for a wholly native
  // assembly. Mixed coordinate systems keep their existing GLB export policy.
  const nativeFit=sceneObjects.length&&sceneObjects.every(o=>o.glbPassthrough?.source==='nomad'&&o.glbPassthrough.nomadImportFit)?nomadAssemblyPlacement(sceneObjects).fit:null;
  try{
  for(const [index,object] of sceneObjects.entries()){
    const editable=resolveExportMesh(paintExportGeometryObject(object),subd);
    if(!editable?.vertices?.length||!editable?.faces?.length)continue;
    const paintImage=preparedPaintImage(object),opacityImage=preparedOpacityImage(object),roughnessImage=preparedRoughnessImage(object),metalnessImage=preparedMetalnessImage(object),scalarImage=preparedMetallicRoughnessImage(object),passthrough=object.glbPassthrough||null;
    const native=passthrough?.source==='nomad'&&!paintImage?.materialFactors?passthrough.nomadMaterial:null;
    const nativeFinish=native?(nativeAsyncMaps(passthrough)?await nativeFinishWithMaps(passthrough):nativeFinishForGLB(passthrough)):null;
    if(native&&!nativeFinish&&(Object.keys(native.textures||{}).length||(native.material_type??'opaque')!=='opaque'))
      throw Error((object.name||'Object')+(native.name==='BoxLab PBR slots'&&Object.values(native.textures||{}).some(t=>t.rotation!==0||t.scale?.some(v=>v!==1)||t.offset?.some(v=>v!==0))?': Bake material placement in UV → Material slots before GLB, or use NOMAD to keep live placement.':native.name==='BoxLab PBR slots'&&native.textures?.displacement?': this native material cannot be preserved in GLB because Height is NOM-only. Use NOMAD or save a separate project copy and remove Height in UV → Material slots for GLB.':': this native material cannot be preserved in GLB. Use NOMAD to keep it.'));
    const multiMaterial=Array.isArray(passthrough?.materialIndices)&&new Set(passthrough.materialIndices).size>1;
    const materialFaces=multiMaterial&&!subd?faceMaterialAssignments(editable,passthrough):null;
    if(multiMaterial&&!materialFaces)throw Error('Multi-material GLB export requires matching Base face assignments. Reimport the original GLB with Split groups off; use Base geometry.');
    const topology=topologySignature(editable);
    const geometryState=geometrySignature(editable);
    const uvCompatible=!subd&&passthrough?.uvTopologySignature&&passthrough.uvTopologySignature===topology;
    if(object.vertexPaint&&vertexPaintHasScalars(object.vertexPaint))throw Error('GLB cannot preserve per-vertex roughness/metalness. Choose NOMAD Base.');
    const vertexCorners=object.vertexPaint?vertexPaintCorners(object,editable,subd):null;
    const colorCompatible=!!vertexCorners||!subd&&passthrough?.vertexColorTopologySignature&&passthrough.vertexColorTopologySignature===topology;
    const tangentCompatible=!subd&&passthrough?.tangentTopologySignature===topology&&passthrough?.tangentGeometrySignature===geometryState;
    const morphCompatible=!subd&&passthrough?.morphTopologySignature&&passthrough.morphTopologySignature===topology;
    const built=editableToGeometry(editable,{
      uvs:uvCompatible?passthrough.uvCorners:null,
      preserveFaceWinding:!!(paintImage||roughnessImage||metalnessImage),
      faceMaterials:materialFaces,materialFacegroups:!!materialFaces,
      preserveUVSeams:!!materialFaces||['boxlab','nomad'].includes(passthrough?.source),
      tangents:tangentCompatible?passthrough.tangentCorners:null,
      colors:vertexCorners||(colorCompatible?passthrough.vertexColorCorners:null),
      morphTargets:morphCompatible?passthrough.morphTargets:null,
      morphWeights:morphCompatible?passthrough.activeMorphWeights:null,
      importFit:passthrough?.boxlabImportFit||nativeFit||null
    }),geometry=built.geometry;
    if(!geometry.getAttribute('position')?.count){geometry.dispose();continue;}
    if(nativeFinish?.textures.length&&!built.uvRestored){
      geometry.dispose();
      throw Error((object.name||'Object')+': GLB needs matching Base UVs to preserve the colour image or other texture maps. Choose Base, or use NOMAD with matching UVs.');
    }
    if(!paintImage&&!roughnessImage&&!metalnessImage){
      const maps=importedGLBTextureInfos(passthrough,materialFaces?built.groups.map(group=>group.materialIndex):null);
      if(maps.length&&(!built.uvRestored||maps.some(info=>(info.extensions?.KHR_texture_transform?.texCoord??info.texCoord??0)!==0))){
        geometry.dispose();
        const name=object.name||'Object';
        if(!built.uvRestored)throw Error(name+': GLB needs matching Base UVs to preserve its texture maps. Choose Base with matching UVs, or save .boxlab to retain the source.');
        throw Error(name+': GLB cannot write the alternate UV set used by its texture maps. Save .boxlab to retain the source.');
      }
    }
    if(built.uvRestored)uvRestoredCount++;
    if(built.tangentsRestored)tangentsRestoredCount++;
    if(built.vertexColorsRestored)vertexColorsRestoredCount++;
    if(built.morphTargetsRestored)morphTargetsRestoredCount++;
    const uniqueNames=[],groupKeys=new Map();
    const groupIds=materialFaces?built.groups.map(group=>{
      const key=group.name??null;
      if(!groupKeys.has(key)){groupKeys.set(key,uniqueNames.length);uniqueNames.push(group.name||('FaceGroup '+(uniqueNames.length+1)));}
      return groupKeys.get(key);
    }):null;
    const sharedMaterial=sharedNomadMaterial();
    sharedMaterial.vertexColors=!!built.vertexColorsRestored;if(vertexCorners)sharedMaterial.color.setRGB(1,1,1);
    const materials=built.groups.map(()=>sharedMaterial);
    const node=new THREE.Mesh(geometry,materials.length===1?sharedMaterial:materials);
    if(built.morphTargetsRestored){
      const targetCount=geometry.morphAttributes?.position?.length||0;
      const preservedWeights=Array.isArray(passthrough?.activeMorphWeights)&&passthrough.activeMorphWeights.length===targetCount?passthrough.activeMorphWeights:Array.isArray(passthrough?.nodeWeights)&&passthrough.nodeWeights.length===targetCount?passthrough.nodeWeights:Array.isArray(passthrough?.meshWeights)&&passthrough.meshWeights.length===targetCount?passthrough.meshWeights:null;
      if(preservedWeights)node.morphTargetInfluences=[...preservedWeights];
    }
    node.name=safeOBJName(object.name,index);
    node.userData.boxlabObjectId=object.id;
    node.userData.boxlabRoundTripObject=true;
    node.userData.boxlabFaceGroupCount=materialFaces?new Set(built.groups.filter(group=>group.name).map(group=>group.name)).size:built.groups.filter(group=>group.name).length;
    node.userData.boxlabGroupSlotCount=built.groups.length;
    node.userData.boxlabUVRestored=!!built.uvRestored;
    node.userData.boxlabTangentsRestored=!!built.tangentsRestored;
    node.userData.boxlabVertexColorsRestored=!!built.vertexColorsRestored;
    node.userData.boxlabMorphTargetsRestored=!!built.morphTargetsRestored;
    faceGroupCount+=node.userData.boxlabFaceGroupCount;
    groupSlotCount+=node.userData.boxlabGroupSlotCount;
    objectDetails.push({
      name:node.name,
      faceGroups:node.userData.boxlabFaceGroupCount,
      groupSlots:node.userData.boxlabGroupSlotCount,
      groupNames:materialFaces?uniqueNames:built.groups.map((group,groupIndex)=>group.name||('FaceGroup '+(groupIndex+1))),
      groupIds,
      materialIndices:materialFaces?built.groups.map(group=>group.materialIndex):null,
      passthrough:nativeFinish||passthrough,nativeFinish:!!nativeFinish,paintImage,opacityImage,roughnessImage,metalnessImage,scalarImage,
      uvRestored:!!built.uvRestored,
      uvCompatible:!!uvCompatible,
      tangentsRestored:!!built.tangentsRestored,
      tangentCompatible:!!tangentCompatible,
      vertexColorsRestored:!!built.vertexColorsRestored,
      vertexColorCompatible:!!colorCompatible,
      morphTargetsRestored:!!built.morphTargetsRestored,
      morphCompatible:!!morphCompatible
    });
    root.add(node);count++;
  }
  if(!count)throw new Error('No editable geometry to export');
  const exporter=new GLTFExporter();
  let buffer=await exporter.parseAsync(root,{binary:true,onlyVisible:true});
  buffer=patchNomadFaceGroupGLB(buffer,objectDetails);

  const verification=await verifyGLB(buffer,count,groupSlotCount);
  globalThis.__boxlabNomadRoundTrip ||= {};
  globalThis.__boxlabNomadRoundTrip.lastAttributeExport={
    uv:{restored:uvRestoredCount,total:count},
    tangents:{restored:tangentsRestoredCount,total:count},
    vertexColors:{restored:vertexColorsRestoredCount,total:count},
    morphTargets:{restored:morphTargetsRestoredCount,total:count}
  };
  globalThis.__boxlabNomadRoundTrip.lastUVExport={restored:uvRestoredCount,total:count};
  const imported=objectDetails.filter(d=>d.passthrough?.source==='glb'&&d.passthrough.materials?.length&&!d.paintImage&&!d.roughnessImage&&!d.metalnessImage);
  const importedCount=imported.length,mappedCount=imported.filter(d=>importedGLBTextureInfos(d.passthrough,d.materialIndices).length).length;
  return{buffer,count,faceGroupCount,groupSlotCount,uvRestoredCount,tangentsRestoredCount,vertexColorsRestoredCount,morphTargetsRestoredCount,objectDetails,verification,importedCount,mappedCount};
  }finally{
  const retired=new Set();
  root.traverse(node=>{
    node.geometry?.dispose?.();
    for(const material of Array.isArray(node.material)?node.material:[node.material])if(material&&!retired.has(material)){retired.add(material);material.dispose?.();}
  });
  }
}

async function shareOpenIn(){
  const sceneObjects=objects();
  if(!sceneObjects.length){if(status)status.textContent='Share • no visible editable objects';return;}
  const subd=geometry==='subd',fileName=filename();
  shareButton.disabled=true;
  try{
    let blob,mime;
    if(format==='obj'){
      const result=buildSceneOBJ(sceneObjects,{subd,version:VERSION});
      blob=new Blob([result.content],{type:'model/obj'});mime='model/obj';
    }else{
      if(status)status.textContent='GLB share • building scene…';
      const result=await buildGLB(sceneObjects,subd);
      blob=new Blob([result.buffer],{type:'model/gltf-binary'});mime='model/gltf-binary';
    }
    const outcome=await shareBlob(blob,fileName,mime);
    if(outcome==='unavailable'){
      downloadBlob(blob,fileName);
      if(status)status.textContent='Share unavailable • file downloaded instead';
    }else if(status&&outcome!=='cancelled'){
      status.textContent=format==='glb'?'GLB ready • save to Files, then Share → Nomad Sculpt from Files':`${format.toUpperCase()} • Share / Open In complete`;
    }
  }catch(error){
    console.error('BoxLab Share / Open In failed',error);
    if(status)status.textContent=`Share failed • ${error?.message||error}`;
  }finally{
    shareButton.disabled=false;
  }
}

async function exportAs(){
  const sceneObjects=objects();
  if(!sceneObjects.length){if(status)status.textContent='Export • no visible editable objects';return;}
  const subd=geometry==='subd',fileName=filename();
  exportButton.disabled=true;
  if(typeof note!=='undefined'&&note){note.hidden=true;note.textContent='';}
  try{
    if(format==='obj'){
      const result=buildSceneOBJ(sceneObjects,{subd,version:VERSION});
      const blob=new Blob([result.content],{type:'model/obj'});
      const outcome=await saveBlob(blob,fileName,'model/obj');
      if(status&&outcome!=='cancelled')status.textContent=`OBJ export • ${result.exported} object${result.exported===1?'':'s'} • ${outcome}`;
    }else{
      if(status)status.textContent='GLB export • building scene…';
      const result=await buildGLB(sceneObjects,subd);
      const blob=new Blob([result.buffer],{type:'model/gltf-binary'});
      const outcome=await saveBlob(blob,fileName,'model/gltf-binary');
      const nativeCount=result.objectDetails.filter(item=>item.nativeFinish).length;
      const {importedCount=0,mappedCount=0}=result;
      if((nativeCount||importedCount)&&outcome!=='cancelled'&&typeof note!=='undefined'&&note){
        const lines=[];
        if(nativeCount){const mappedNative=result.objectDetails.filter(item=>item.nativeFinish&&item.passthrough?.textures?.length).length;lines.push(`kept Nomad finishes on ${nativeCount} object${nativeCount===1?'':'s'}${mappedNative?` (${mappedNative} with texture maps)`:''}`);}
        const resampled=result.objectDetails.filter(item=>item.nativeFinish&&item.passthrough?.resampledOpacity).length;
        if(resampled)lines.push(`opacity resampled to colour resolution on ${resampled} object${resampled===1?'':'s'} (source retained)`);
        if(importedCount)lines.push(`kept imported GLB/glTF finishes on ${importedCount} object${importedCount===1?'':'s'}${mappedCount?` (${mappedCount} with texture maps)`:''}`);
        note.textContent='GLB • '+lines.join(' • ')+' • '+outcome;note.hidden=false;
      }
      if(status&&outcome!=='cancelled'){const painted=result.objectDetails.filter(item=>item.paintImage&&!item.opacityImage).length,opacity=result.objectDetails.filter(item=>item.opacityImage).length,roughness=result.objectDetails.filter(item=>item.roughnessImage).length,metalness=result.objectDetails.filter(item=>item.metalnessImage).length;status.textContent=`GLB verified • ${result.verification.objects} object${result.verification.objects===1?'':'s'} • ${result.faceGroupCount} facegroup${result.faceGroupCount===1?'':'s'}${painted?` • painted colour ${painted}`:''}${opacity?` • opacity maps ${opacity}`:''}${roughness?` • roughness maps ${roughness}`:''}${metalness?` • metalness maps ${metalness}`:''}${importedCount?` • imported GLB/glTF finishes ${importedCount}`:''}${result.uvRestoredCount?` • UVs restored ${result.uvRestoredCount}/${result.count}`:''}${result.tangentsRestoredCount?` • tangents restored ${result.tangentsRestoredCount}/${result.count}`:''}${result.vertexColorsRestoredCount?` • vertex colours restored ${result.vertexColorsRestoredCount}/${result.count}`:''}${result.morphTargetsRestoredCount?` • layers restored ${result.morphTargetsRestoredCount}/${result.count}`:''} • ${outcome}`;}
    }
  }catch(error){
    console.error('BoxLab Export As failed',error);
    if(status)status.textContent=`Export failed • ${error?.message||error}`;
    if(typeof note!=='undefined'&&note){note.textContent=`Export failed • ${error?.message||error}`;note.hidden=false;}
  }finally{
    exportButton.disabled=false;
  }
}
formatButtons.forEach(button=>button.addEventListener('click',()=>{
  clearNomadHandoff();format=button.dataset.exportFormat||'glb';setActive(formatButtons,'exportFormat',format);updateNote();
}));
geometryButtons.forEach(button=>button.addEventListener('click',()=>{
  clearNomadHandoff();geometry=button.dataset.exportGeometry||'base';setActive(geometryButtons,'exportGeometry',geometry);
}));
// A separate, explicit native share action. Keep the accepted NOMAD anchor
// route intact; operating system, not BoxLab, chooses the receiving app.
const nomadOpenButton=document.createElement('button');
nomadOpenButton.type='button';
nomadOpenButton.id='openInNomadBtn';
nomadOpenButton.textContent='Open in Nomad';
nomadOpenButton.title='Share the native .nom file with Nomad Sculpt';
nomadOpenButton.className='export-secondary';
shareButton.insertAdjacentElement('afterend',nomadOpenButton);
// An explicit compatibility check uses the actual verified builders, never a
// parallel material classifier. No file is saved/shared; results are scoped to
// the checked visible snapshot and the selected Base/Evaluated setting.
const compatibilityButton=document.createElement('button');
compatibilityButton.type='button';compatibilityButton.id='checkExportCompatibility';
compatibilityButton.textContent='Check NOM / GLB';compatibilityButton.className='export-secondary';
const compatibilityResult=document.createElement('small');
compatibilityResult.id='exportCompatibilityResult';compatibilityResult.className='panel-note';
compatibilityResult.setAttribute('role','status');compatibilityResult.style.whiteSpace='pre-line';
compatibilityResult.hidden=true;
const workflowHint=document.createElement('small');workflowHint.className='panel-note';workflowHint.id='exportWorkflowHint';
function refreshExportWorkflowHint(){
  const scene=(manager()?.objects||[]).filter(o=>o.kind!=='reference'&&o.visible!==false&&o.mesh);
  const authored=scene.map(o=>o.glbPassthrough?.nomadMaterial).filter(m=>m?.name==='BoxLab PBR slots');
  const live=authored.filter(m=>Object.values(m.textures||{}).some(t=>t.rotation!==0||t.scale?.some(v=>v!==1)||t.offset?.some(v=>v!==0))).length;
  const height=authored.filter(m=>m.textures?.displacement).length;
  const scalars=scene.filter(o=>vertexPaintHasScalars(o.vertexPaint)).length;
  const help=[];
  if(live)help.push(live+' material'+(live===1?' has':'s have')+' live placement. NOM retains it; GLB needs Bake Placement in PBR slots.');
  if(height)help.push(height+' material'+(height===1?' has':'s have')+' NOM-only Height. Use NOM or save a separate project copy without Height for GLB.');
  if(scalars)help.push(scalars+' vertex-painted object'+(scalars===1?' has':'s have')+' roughness/metalness. Use NOM Base or bake UV material before GLB.');
  workflowHint.textContent=(help.length?help.join(' '):'NOM and GLB preserve different features. OBJ is geometry-only.')+' Check both formats before saving. Save .boxlab to keep the editable project.';
  workflowHint.style.color=help.length?'#ffd38a':'';
}

nomadOpenButton.insertAdjacentElement('afterend',workflowHint);
nomadOpenButton.insertAdjacentElement('afterend',compatibilityButton);
compatibilityButton.insertAdjacentElement('afterend',compatibilityResult);
refreshExportWorkflowHint();
let preparedNomad=null,nomadGeneration=0,checkingCompatibility=false;
function compatibilityNotice(message){
  compatibilityResult.hidden=!message;compatibilityResult.textContent=message;
}
async function checkExportCompatibility(){
  if(checkingCompatibility||exportButton?.disabled||shareButton.disabled||nomadOpenButton.disabled)return;
  const scene=objects();
  if(!scene.length){compatibilityNotice('No visible editable objects to check.');return;}
  checkingCompatibility=true;
  compatibilityButton.disabled=shareButton.disabled=nomadOpenButton.disabled=true;
  if(exportButton)exportButton.disabled=true;
  const generation=nomadGeneration,subd=geometry==='subd',lines=[(subd?'Evaluated':'Base')+' • '+scene.length+' visible editable object(s) • references/hidden excluded'];
  const current=()=>generation===nomadGeneration;
  const show=()=>{if(current())compatibilityNotice(lines.join('\n'));};
  try{
    // Copy using the existing export snapshot owner, including paint. Each
    // builder then performs its usual validation, allocation and byte checks.
    compatibilityNotice(lines[0]+'\nChecking NOM and GLB…');
    const snapshot=capturePaintExportObjects(scene);
    try{
      const result=await buildNOM(snapshot,subd);
      const warnings=[...(result.warnings||[]),...(result.materialWarnings||[]),...(result.omittedOcclusionObjects||[]).map(name=>name+': AO omitted; use GLB')];
      lines.push('NOM • '+(warnings.length?'Ready with warnings':'Ready')+' • '+result.count+' object(s), '+(result.uvObjects||0)+' with UVs'+(warnings.length?'\n'+warnings.join('\n'):''));
    }catch(error){lines.push('NOM • Cannot export: '+(error?.message||error));}
    if(!current())return;
    show();
    try{
      const result=await buildGLB(snapshot,subd);
      lines.push('GLB • Verified • '+result.verification.objects+' object(s), '+result.uvRestoredCount+' with UVs'+(result.importedCount?' • '+result.importedCount+' imported finish(es)':''));
    }catch(error){lines.push('GLB • Cannot export: '+(error?.message||error));}
    lines.push('Checked snapshot only. No file downloaded.');show();
  }catch(error){if(current())compatibilityNotice('Check failed • '+(error?.message||error));}
  finally{
    checkingCompatibility=false;compatibilityButton.disabled=shareButton.disabled=nomadOpenButton.disabled=false;
    if(exportButton)exportButton.disabled=false;
  }
}
compatibilityButton.addEventListener('click',event=>{event.preventDefault();event.stopPropagation();void checkExportCompatibility();});
function clearNomadHandoff(){
  nomadGeneration++;preparedNomad=null;
  nomadOpenButton.textContent='Open in Nomad';
  compatibilityNotice('');
}
function nomadShareMime(blob,name){
  if(!(navigator.share&&typeof File!=='undefined'))return null;
  // Preserve the file extension and bytes; generic MIME is a compatibility
  // fallback for browsers which refuse the private Nomad media type.
  for(const mime of ['application/x-nomad-sculpt','application/octet-stream']){
    try{if(!navigator.canShare||navigator.canShare({files:[new File([blob],name,{type:mime})]}))return mime;}catch{}
  }
  return null;
}
function readyNomadHandoff(prepared){
  preparedNomad=prepared;
  nomadOpenButton.textContent='Share prepared NOM';
  reportNomadResult(prepared.result,'file prepared • tap Share prepared NOM','Tap Share prepared NOM, then choose Nomad in the share sheet.');
}
function downloadPreparedNomad(prepared){
  downloadBlob(prepared.blob,prepared.name,60000);
  reportNomadResult(prepared.result,'direct sharing unavailable • download requested','Open the .nom from Downloads / Files, then Share → Nomad.');
}
async function openNomadHandoff(){
  if(nomadOpenButton.disabled||shareButton.disabled||exportButton?.disabled)return;
  const wasPrepared=!!preparedNomad;
  nomadOpenButton.disabled=shareButton.disabled=true;
  if(exportButton)exportButton.disabled=true;
  try{
    let prepared=preparedNomad;
    if(!prepared){
      const sceneObjects=objects();if(!sceneObjects.length){reportNomad('NOMAD • no visible editable objects');return;}
      const generation=nomadGeneration, name=cleanName(nameInput?.value)+'.nom';
      reportNomad('NOMAD • building scene…');
      const result=await buildNOM(sceneObjects,geometry==='subd');
      if(generation!==nomadGeneration){reportNomad('NOMAD handoff cancelled • scene or export settings changed');return;}
      prepared={result,name,blob:new Blob([result.bytes],{type:'application/x-nomad-sculpt'})};
    }
    const mime=nomadShareMime(prepared.blob,prepared.name);
    if(!mime){downloadPreparedNomad(prepared);clearNomadHandoff();return;}
    // Long texture preparation can consume the browser's transient click
    // activation. Never require the file to be generated again on retry.
    if(!wasPrepared&&navigator.userActivation?.isActive===false){readyNomadHandoff(prepared);return;}
    try{
      const outcome=await shareBlob(prepared.blob,prepared.name,mime);
      if(outcome==='unavailable')downloadPreparedNomad(prepared);
      else if(outcome==='cancelled')reportNomad('NOMAD sharing cancelled • no file downloaded');
      else reportNomadResult(prepared.result,'file handed to the iPad share sheet','Choose Nomad in the share sheet; check the result in Nomad.');
      clearNomadHandoff();
    }catch(error){
      if(!wasPrepared&&error?.name==='NotAllowedError'){readyNomadHandoff(prepared);return;}
      // A fresh-tap share refusal must not strand the validated file.
      downloadPreparedNomad(prepared);clearNomadHandoff();
    }
  }catch(error){clearNomadHandoff();reportNomad(`NOMAD export failed • ${error?.message||error}`);}
  finally{nomadOpenButton.disabled=shareButton.disabled=false;if(exportButton)exportButton.disabled=false;}
}
nomadOpenButton.addEventListener('click',event=>{event.preventDefault();event.stopPropagation();void openNomadHandoff();});
document.querySelector('#fileMenu')?.addEventListener('toggle',event=>{if(!event.currentTarget.open)clearNomadHandoff();else refreshExportWorkflowHint();});
window.addEventListener('boxlab-core-mesh-published',clearNomadHandoff);
window.addEventListener('boxlab-tool-session-change',clearNomadHandoff);

function setEditingTouchMode(editing){
  const app=document.querySelector('#app');
  for(const el of [document.documentElement,document.body,app].filter(Boolean)){
    if(editing){
      if(el.dataset.boxlabTouchActionBefore===undefined)el.dataset.boxlabTouchActionBefore=el.style.touchAction||'';
      el.style.touchAction='auto';
    }else if(el.dataset.boxlabTouchActionBefore!==undefined){
      el.style.touchAction=el.dataset.boxlabTouchActionBefore;
      delete el.dataset.boxlabTouchActionBefore;
    }
  }
}
function focusFileName(){
  if(!nameInput)return;
  try{nameInput.focus({preventScroll:true});}catch{nameInput.focus();}
}
nameInput?.addEventListener('pointerdown',event=>{
  event.stopPropagation();
  if(event.pointerType!=='mouse')focusFileName();
},{capture:true});
nameInput?.addEventListener('touchstart',event=>{
  event.stopPropagation();
  focusFileName();
},{capture:true,passive:true});
nameInput?.addEventListener('click',event=>{event.stopPropagation();focusFileName();});
nameInput?.addEventListener('focus',()=>setEditingTouchMode(true));
nameInput?.addEventListener('blur',()=>setEditingTouchMode(false));
nameInput?.addEventListener('input',()=>{clearNomadHandoff();nameInput.value=nameInput.value.replace(/\.(obj|glb)$/i,'');});
exportButton?.addEventListener('click',event=>{event.preventDefault();event.stopPropagation();exportAs();});
shareButton?.addEventListener('click',event=>{event.preventDefault();event.stopPropagation();clearNomadHandoff();exportNomad();});

setActive(formatButtons,'exportFormat',format);
setActive(geometryButtons,'exportGeometry',geometry);
updateNote();

globalThis.__boxlabExportAs={version:VERSION,openOptions:openExportOptions,exportAs,shareOpenIn,exportNomad,buildNOM,buildGLB,verifyGLB,patchNomadFaceGroupGLB,buildUVPreviewGeometry,topologySignature,geometrySignature,maxUVPreviewCorners:MAX_UV_PREVIEW_CORNERS,get nomadTemplateReady(){return nomadTemplateReady;},get format(){return format;},get geometry(){return geometry;}};
