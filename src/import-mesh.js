import {meshTopologySignature} from './mesh-topology-signature.js?v=0.36.18.939';
import * as THREE from 'three';
import { OBJLoader } from 'three/addons/loaders/OBJLoader.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { EditableMesh } from './mesh.js?v=0.21.2';
import { parseEditableOBJ } from './obj-facegroups-core.js?v=0.36.18.448';
import { evaluateTrianglePair } from './quad-clean-core.js?v=0.36.18.323';

const IMPORT_TARGET_SIZE = 2;
const EDITABLE_WELD_TOLERANCE = 1e-6;
const VERSION='0.36.18.882';

const button = document.querySelector('#importMeshBtn');
const input = document.querySelector('#importMeshInput');
const status = document.querySelector('#selectionStatus');
const kindButtons = [...document.querySelectorAll('#importKind [data-import-kind]')];
const splitGroupsToggle = document.querySelector('#splitImportGroups');
const keepScaleToggle = document.querySelector('#keepImportScale');
const keepPositionToggle = document.querySelector('#keepImportPosition');
const sizeReport = document.querySelector('#importSizeReport');
let importKind = 'editable';

function fileBaseName(file) { return (file?.name || 'Imported Mesh').replace(/\.[^.]+$/, '') || 'Imported Mesh'; }
function setStatus(text) { if (status) status.textContent = text; }


function cloneJSON(value){
  return value==null?value:JSON.parse(JSON.stringify(value));
}
function gltfNodeMetadata(node,mesh){
  return {
    nodeName:String(node?.name||''),
    nodeExtras:cloneJSON(node?.extras||null),
    nodeMatrix:cloneJSON(node?.matrix||null),
    nodeWeights:cloneJSON(node?.weights||null),
    morphWeightSource:Array.isArray(node?.weights)?'node':Array.isArray(mesh?.meshWeights)?'mesh':'none'
  };
}
function attachGLTFPassthrough(entries,payload){
  for(const entry of entries){
    const mesh=payload?.objects?.[entry.sourceMeshIndex],node=payload?.nodes?.[entry.sourceNodeIndex];
    if(!mesh)continue;
    // Loader traversal order need not match the JSON mesh or node arrays.
    entry.glbPassthrough={...mesh,...gltfNodeMetadata(node?.mesh===entry.sourceMeshIndex?node:null,mesh)};
  }
}
const GLTF_RESOURCE_LIMIT=24*1024*1024;
function inlineGLTFBytes(uri,media){
  if(typeof uri!=='string')return null;
  const prefix='data:'+media+';base64,';
  if(!uri.startsWith(prefix)||uri.length>prefix.length+4*Math.ceil(GLTF_RESOURCE_LIMIT/3))return null;
  const encoded=uri.slice(prefix.length);
  if(!encoded.length||encoded.length%4||/[^A-Za-z0-9+/=]/.test(encoded))return null;
  try{
    const binary=atob(encoded);
    return binary.length<=GLTF_RESOURCE_LIMIT?Uint8Array.from(binary,c=>c.charCodeAt(0)):null;
  }catch{return null;}
}
function embeddedGLTFImages(json){
  const buffers=json.buffers||[],defs=json.images||[];
  if(!Array.isArray(buffers)||!Array.isArray(defs)||defs.length>256||
     buffers.some(b=>typeof b?.uri!=='string'||!/^data:(?:application\/octet-stream|application\/gltf-buffer);base64,/.test(b.uri)))return null;
  let imageBytes=0,bufferBytes=0;
  const images=[],decoded=new Map();
  for(const image of defs){
    if(!image||typeof image!=='object')return null;
    const media=image.mimeType||(image.uri?.startsWith('data:image/png;base64,')?'image/png':image.uri?.startsWith('data:image/jpeg;base64,')?'image/jpeg':'');
    if(!['image/png','image/jpeg'].includes(media))return null;
    let data;
    if(typeof image.uri==='string')data=inlineGLTFBytes(image.uri,media);
    else{
      const view=json.bufferViews?.[image.bufferView],b=buffers[view?.buffer],start=view?.byteOffset??0,length=view?.byteLength??0;
      if(!b||!Number.isSafeInteger(start)||start<0||!Number.isSafeInteger(length)||length<1||!Number.isSafeInteger(b.byteLength)||
         start+length>b.byteLength||length>GLTF_RESOURCE_LIMIT-imageBytes)return null;
      let bytes=decoded.get(view.buffer);
      if(!bytes){
        if(b.byteLength>GLTF_RESOURCE_LIMIT-bufferBytes)return null;
        const kind=b.uri.startsWith('data:application/gltf-buffer;')?'application/gltf-buffer':'application/octet-stream';
        bytes=inlineGLTFBytes(b.uri,kind);if(!bytes||bytes.length!==b.byteLength)return null;
        decoded.set(view.buffer,bytes);bufferBytes+=bytes.length;
      }
      data=bytes.slice(start,start+length);
    }
    if(!data||!(media==='image/png'?[137,80,78,71,13,10,26,10].every((v,i)=>data[i]===v):data[0]===255&&data[1]===216&&data[2]===255))return null;
    imageBytes+=data.length;if(imageBytes>GLTF_RESOURCE_LIMIT)return null;
    const {uri,bufferView,...metadata}=image;
    images.push({definition:{...cloneJSON(metadata),mimeType:media},data});
  }
  return images;
}
function parseGLBPassthrough(buffer,standalone=null){
  try{
    let json=standalone,bin=null;
    if(!standalone){
    const bytes=new Uint8Array(buffer),view=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength);
    if(bytes.byteLength<20||view.getUint32(0,true)!==0x46546c67)return null;
    let offset=12;
    while(offset+8<=bytes.byteLength){
      const length=view.getUint32(offset,true),type=view.getUint32(offset+4,true);
      const data=bytes.slice(offset+8,offset+8+length);
      if(type===0x4e4f534a)json=JSON.parse(new TextDecoder().decode(data).replace(/\u0000+$/,'').trimEnd());
      else if(type===0x004e4942)bin=data;
      offset+=8+length;
    }
    }
    if(!json)return null;
    const images=standalone?embeddedGLTFImages(json):(json.images||[]).map(image=>{
      const copy=cloneJSON(image);
      let data=null;
      if(bin&&Number.isInteger(image?.bufferView)){
        const bv=json.bufferViews?.[image.bufferView];
        if(bv){
          const start=Number(bv.byteOffset||0),end=start+Number(bv.byteLength||0);
          data=bin.slice(start,end);
        }
      }
      return{definition:copy,data};
    });
    if(!images)return null;
    const nodesByMesh=new Map();
    (json.nodes||[]).forEach((node,index)=>{
      if(Number.isInteger(node?.mesh)&&!nodesByMesh.has(node.mesh))nodesByMesh.set(node.mesh,{index,node});
    });
    const objects=(json.meshes||[]).map((mesh,index)=>{
      const nodeInfo=nodesByMesh.get(index)||null;
      const materialIndices=[...new Set((mesh.primitives||[]).map(p=>p.material).filter(Number.isInteger))];
      // Give the implicit glTF default its own slot only on mixed meshes.
      // Keep default-only objects on the original unmaterialled path.
      const materials=cloneJSON(json.materials||[]);
      if(materialIndices.length&&(mesh.primitives||[]).some(p=>p.material===undefined)){
        materialIndices.push(materials.length);
        materials.push({pbrMetallicRoughness:{baseColorFactor:[1,1,1,1],metallicFactor:1,roughnessFactor:1}});
      }
      return{
        version:1,
        source:'glb',
        generator:String(json.asset?.generator||''),
        meshName:String(mesh.name||''),
        meshExtras:cloneJSON(mesh.extras||null),
        meshWeights:cloneJSON(mesh.weights||null),
        ...gltfNodeMetadata(nodeInfo?.node,{meshWeights:mesh.weights}),
        materialIndices,
        materials,
        samplers:cloneJSON(json.samplers||[]),
        textures:cloneJSON(json.textures||[]),
        images,
        originalTopology:{
          primitiveCount:(mesh.primitives||[]).length,
          positionCounts:(mesh.primitives||[]).map(p=>json.accessors?.[p?.attributes?.POSITION]?.count||0),
          attributes:(mesh.primitives||[]).map(p=>cloneJSON(p.attributes||{})),
          targets:(mesh.primitives||[]).map(p=>cloneJSON(p.targets||null))
        },
        topologyBoundPreserved:true
      };
    });
    return{asset:cloneJSON(json.asset||{}),objects,nodes:json.nodes||[]};
  }catch(error){
    console.warn('BoxLab GLB passthrough capture failed',error);
    return null;
  }
}

function decodeFaceGroup(material,materialIndex,hasGroups,fallbackName=null){
  const explicit=material?.userData?.boxlabFaceGroup;
  if(typeof explicit==='string'&&explicit.trim())return explicit.trim();
  const name=String(material?.name||'');
  const prefix='BoxLabFG::';
  if(name.startsWith(prefix)){
    try{return decodeURIComponent(name.slice(prefix.length))||fallbackName;}catch{return name.slice(prefix.length)||fallbackName;}
  }
  if(name&&name!=='Material')return name;
  return hasGroups?(fallbackName||`FaceGroup ${Number(materialIndex||0)+1}`):fallbackName;
}
function geometryToEditableMesh(geometry, matrixWorld, materials=null, fallbackGroupName=null, morphWeights=null, materialIds=null) {
  const source = geometry.index ? geometry.toNonIndexed() : geometry.clone();
  const position = source.getAttribute('position');
  const uv = source.getAttribute('uv');
  const tangent = source.getAttribute('tangent');
  const color = source.getAttribute('color');
  const morphPositions = source.morphAttributes?.position||[];
  if (!position || position.count < 3) { source.dispose(); return null; }
  const normalMatrix=new THREE.Matrix3().getNormalMatrix(matrixWorld);
  const linearMatrix=new THREE.Matrix3().setFromMatrix4(matrixWorld);
  const handedness=matrixWorld.determinant()<0?-1:1;
  const readTangent=index=>{
    if(!tangent)return null;
    const direction=new THREE.Vector3(tangent.getX(index),tangent.getY(index),tangent.getZ(index)).applyNormalMatrix(normalMatrix).normalize();
    return[direction.x,direction.y,direction.z,tangent.getW(index)*handedness];
  };
  const readColor=index=>{
    if(!color)return null;
    const value=[color.getX(index),color.getY(index),color.getZ(index)];
    if(color.itemSize>=4)value.push(color.getW(index));
    return value;
  };
  const weights=Array.isArray(morphWeights)?morphWeights:[];
  const relativeMorphs=!!source.morphTargetsRelative;
  const readMorphDelta=(targetIndex,index)=>{
    const attr=morphPositions[targetIndex];
    if(!attr)return null;
    const base=new THREE.Vector3(position.getX(index),position.getY(index),position.getZ(index));
    const target=new THREE.Vector3(attr.getX(index),attr.getY(index),attr.getZ(index));
    const delta=relativeMorphs?target:target.sub(base);
    delta.applyMatrix3(linearMatrix);
    return[delta.x,delta.y,delta.z];
  };
  const vertices = [];
  for (let i = 0; i < position.count; i++) {
    const vertex=new THREE.Vector3(position.getX(i), position.getY(i), position.getZ(i)).applyMatrix4(matrixWorld);
    for(let targetIndex=0;targetIndex<morphPositions.length;targetIndex++){
      const weight=Number(weights[targetIndex]??0);
      if(!weight)continue;
      const delta=readMorphDelta(targetIndex,i);
      if(delta)vertex.add(new THREE.Vector3(delta[0],delta[1],delta[2]).multiplyScalar(weight));
    }
    vertices.push(vertex);
  }
  const groups=[...(source.groups||[])].sort((a,b)=>a.start-b.start);
  const hasGroups=groups.length>1;
  const materialList=Array.isArray(materials)?materials:[materials];
  const groupForStart=start=>{
    const group=groups.find(entry=>start>=entry.start&&start<entry.start+entry.count);
    if(!group)return null;
    return decodeFaceGroup(materialList[group.materialIndex]||materialList[0],group.materialIndex,hasGroups,fallbackGroupName);
  };
  const faces = [],faceGroups=[],cornerUVs=[],cornerTangents=[],cornerColors=[],faceMaterialIndices=[];
  const morphTargets=morphPositions.map(()=>({position:[]}));
  for (let i = 0; i + 2 < vertices.length; i += 3) {
    faces.push([i, i + 1, i + 2]);
    const slot=groups.find(g=>i>=g.start&&i<g.start+g.count)?.materialIndex??0;
    faceMaterialIndices.push(materialIds?.[slot]??null);
    faceGroups.push(groupForStart(i)??fallbackGroupName);
    cornerUVs.push(uv?[[uv.getX(i),uv.getY(i)],[uv.getX(i+1),uv.getY(i+1)],[uv.getX(i+2),uv.getY(i+2)]]:null);
    cornerTangents.push(tangent?[readTangent(i),readTangent(i+1),readTangent(i+2)]:null);
    cornerColors.push(color?[readColor(i),readColor(i+1),readColor(i+2)]:null);
    morphTargets.forEach((target,targetIndex)=>target.position.push([readMorphDelta(targetIndex,i),readMorphDelta(targetIndex,i+1),readMorphDelta(targetIndex,i+2)]));
  }
  source.dispose();
  return faces.length ? {mesh:new EditableMesh(vertices, faces, undefined, faceGroups),cornerUVs,cornerTangents,cornerColors,morphTargets,morphWeights:[...weights],faceMaterialIndices} : null;
}


function mergeEditableMeshes(entries,name){
  const vertices=[],faces=[],faceGroups=[],cornerUVs=[],cornerTangents=[],cornerColors=[],faceMaterialIndices=[];
  const morphTargets=[];
  for(const entry of entries){
    const offset=vertices.length;
    entry.mesh.vertices.forEach(vertex=>vertices.push(vertex.clone()));
    entry.mesh.faces.forEach((face,faceIndex)=>{
      faces.push(face.map(index=>index+offset));
      faceGroups.push(entry.mesh.faceGroups?.[faceIndex]??entry.groupName??null);
      faceMaterialIndices.push(entry.faceMaterialIndices?.[faceIndex]??null);
      cornerUVs.push(entry.cornerUVs?.[faceIndex]||null);
      cornerTangents.push(entry.cornerTangents?.[faceIndex]||null);
      cornerColors.push(entry.cornerColors?.[faceIndex]||null);
      const targetCount=Math.max(morphTargets.length,entry.morphTargets?.length||0);
      while(morphTargets.length<targetCount)morphTargets.push({position:[]});
      for(let targetIndex=0;targetIndex<targetCount;targetIndex++)morphTargets[targetIndex].position.push(entry.morphTargets?.[targetIndex]?.position?.[faceIndex]||null);
    });
  }
  return{
    mesh:new EditableMesh(vertices,faces,undefined,faceGroups),
    name:name||entries[0]?.name||'Mesh',
    importedFaceGroups:[...new Set(faceGroups.filter(Boolean))],
    cornerUVs,
    faceMaterialIndices,
    cornerTangents,
    cornerColors,
    morphTargets,
    morphWeights:entries[0]?.morphWeights||[]
  };
}

function logicalPrimitiveOwner(node,root,associations){
  const parent=node.parent;
  if(!parent||parent===root)return node;
  if(associations){
    // A scene group can contain several independent nodes. Only combine the
    // primitive children of the same mesh wrapper made by GLTFLoader.
    const child=associations.get(node),wrapper=associations.get(parent);
    return !parent.isMesh&&Number.isInteger(child?.primitives)&&
      Number.isInteger(child?.meshes)&&wrapper?.meshes===child.meshes&&
      !Number.isInteger(child.nodes)?parent:node;
  }
  const meshChildren=parent.children?.filter(child=>child?.isMesh)||[];
  const nonMeshChildren=parent.children?.filter(child=>!child?.isMesh)||[];
  if(meshChildren.length>1&&nonMeshChildren.length===0)return parent;
  return node;
}
function importedMeshes(root,{splitByGroups=false,associations=null,sourceJSON=null}={}) {
  root.updateMatrixWorld(true);
  const primitiveEntries=[];
  let primitiveIndex=0;
  root.traverse(node => {
    if (!node.isMesh || !node.geometry) return;
    primitiveIndex++;
    const materialList=Array.isArray(node.material)?node.material:[node.material];
    // GLTFLoader keeps primitive extras on geometry and mesh extras on nodes.
    // Nomad deliberately shares one material across differently named groups.
    const primitiveGroup=node.geometry.userData?.nomad?.group;
    let nomadGroupName=null;
    if(Number.isInteger(primitiveGroup)&&primitiveGroup>=0){
      for(let owner=node;owner;owner=owner.parent){
        const name=owner.userData?.nomad?.groups?.[primitiveGroup]?.name;
        if(typeof name==='string'&&name.trim()){nomadGroupName=name.trim();break;}
      }
    }
    const materialName=nomadGroupName||materialList.find(material=>material?.userData?.boxlabFaceGroup)?.userData?.boxlabFaceGroup
      || materialList.find(material=>material?.name&&material.name!=='Material')?.name
      || `FaceGroup ${primitiveIndex}`;
    const mapping=associations?.get(node),sourcePrimitives=sourceJSON?.meshes?.[mapping?.meshes]?.primitives;
    const implicitSlot=materialList.length===1&&sourcePrimitives?.[mapping?.primitives]&&
      sourcePrimitives[mapping.primitives].material===undefined&&sourcePrimitives.some(p=>Number.isInteger(p.material));
    const materialIds=materialList.map(m=>associations?.get(m)?.materials??(implicitSlot?(sourceJSON.materials||[]).length:undefined));
    const converted = geometryToEditableMesh(node.geometry, node.matrixWorld, node.material, materialName, node.morphTargetInfluences,materialIds);
    if (!converted?.mesh) return;
    if(nomadGroupName)converted.mesh.faceGroups.fill(nomadGroupName);
    primitiveEntries.push({
      mesh:converted.mesh,
      faceMaterialIndices:converted.faceMaterialIndices,
      cornerUVs:converted.cornerUVs,
      cornerTangents:converted.cornerTangents,
      cornerColors:converted.cornerColors,
      morphTargets:converted.morphTargets,
      morphWeights:converted.morphWeights,
      node,
      owner:logicalPrimitiveOwner(node,root,associations),
      name:node.name || 'Mesh',
      groupName:materialName
    });
  });
  if(splitByGroups){
    return primitiveEntries.map(entry=>({
      mesh:entry.mesh,
      faceMaterialIndices:entry.faceMaterialIndices,
      name:entry.groupName||entry.name,
      importedFaceGroups:[...new Set((entry.mesh.faceGroups||[]).filter(Boolean))],
      cornerUVs:entry.cornerUVs||[],
      cornerTangents:entry.cornerTangents||[],
      cornerColors:entry.cornerColors||[],
      morphTargets:entry.morphTargets||[],
      morphWeights:entry.morphWeights||[]
    }));
  }
  const buckets=new Map();
  for(const entry of primitiveEntries){
    const key=entry.owner;
    if(!buckets.has(key))buckets.set(key,[]);
    buckets.get(key).push(entry);
  }
  return [...buckets.entries()].map(([owner,entries])=>{
    const meshIndex=associations?.get(entries[0].node)?.meshes;
    const sameMesh=Number.isInteger(meshIndex)&&entries.every(entry=>associations?.get(entry.node)?.meshes===meshIndex);
    let sourceNodeIndex;
    if(sameMesh)for(let node=owner;node&&node!==root;node=node.parent){
      const id=associations?.get(node)?.nodes;
      if(Number.isInteger(id)){sourceNodeIndex=id;break;}
    }
    const source=sameMesh?{sourceMeshIndex:meshIndex,sourceNodeIndex}:{};
    if(entries.length===1){
      const entry=entries[0];
      return{
        ...source,
        mesh:entry.mesh,
        faceMaterialIndices:entry.faceMaterialIndices,
        name:owner?.name||entry.name,
        importedFaceGroups:[...new Set((entry.mesh.faceGroups||[]).filter(Boolean))],
        cornerUVs:entry.cornerUVs||[],
      cornerTangents:entry.cornerTangents||[],
      cornerColors:entry.cornerColors||[],
      morphTargets:entry.morphTargets||[],
      morphWeights:entry.morphWeights||[]
      };
    }
    return {...mergeEditableMeshes(entries,owner?.name||entries[0]?.name||'Mesh'),...source};
  });
}

function meshImportBounds(meshes) {
  const bounds = new THREE.Box3();
  meshes.forEach(entry => entry.mesh.vertices.forEach(vertex => bounds.expandByPoint(vertex)));
  return bounds;
}
function scaleImportedEntry(entry, scale) {
  entry.mesh.vertices.forEach(vertex => vertex.multiplyScalar(scale));
  (entry.morphTargets||[]).forEach(target=>(target?.position||[]).forEach(face=>(face||[]).forEach(delta=>{
    if(Array.isArray(delta)&&delta.length>=3){delta[0]*=scale;delta[1]*=scale;delta[2]*=scale;}
  })));
}
function fitMeshesToBoxLabScale(meshes, bounds=meshImportBounds(meshes)) {
  if (bounds.isEmpty()) return {scale:1,center:new THREE.Vector3()};
  const size = bounds.getSize(new THREE.Vector3());
  const largestDimension = Math.max(size.x, size.y, size.z);
  if (!Number.isFinite(largestDimension) || largestDimension < 1e-9) return {scale:1,center:new THREE.Vector3()};
  const scale = IMPORT_TARGET_SIZE / largestDimension;
  const center = bounds.getCenter(new THREE.Vector3());
  meshes.forEach(entry => {
    entry.mesh.vertices.forEach(vertex => vertex.sub(center));
    scaleImportedEntry(entry,scale);
  });
  return {scale,center};
}

function weldEditableMesh(mesh, tolerance=EDITABLE_WELD_TOLERANCE, cornerUVs=null, cornerTangents=null, cornerColors=null, morphTargets=null, faceMaterialIndices=null) {
  if (!mesh?.vertices?.length || !mesh?.faces?.length) return { mesh, welded:0, removedFaces:0, cornerUVs:cornerUVs||[], cornerTangents:cornerTangents||[], cornerColors:cornerColors||[], morphTargets:morphTargets||[],faceMaterialIndices:faceMaterialIndices||[] };
  const inverse = 1 / tolerance,buckets = new Map(),vertices = [],remap = new Array(mesh.vertices.length);let welded = 0;
  mesh.vertices.forEach((vertex, oldIndex) => {
    const key = `${Math.round(vertex.x*inverse)}:${Math.round(vertex.y*inverse)}:${Math.round(vertex.z*inverse)}`;
    let newIndex = buckets.get(key);
    if (newIndex === undefined) { newIndex = vertices.length;buckets.set(key,newIndex);vertices.push(vertex.clone()); } else welded++;
    remap[oldIndex] = newIndex;
  });
  const faces = [],faceGroups=[],nextCornerUVs=[],nextCornerTangents=[],nextCornerColors=[],nextFaceMaterialIndices=[];
  const nextMorphTargets=(morphTargets||[]).map(()=>({position:[]}));let removedFaces = 0;
  for (let faceIndex=0;faceIndex<mesh.faces.length;faceIndex++) {
    const face=mesh.faces[faceIndex];
    const mapped = face.map(index => remap[index]);
    const cleaned = mapped.filter((index, i) => i === 0 || index !== mapped[i-1]);
    if (cleaned.length > 1 && cleaned[0] === cleaned[cleaned.length-1]) cleaned.pop();
    if (new Set(cleaned).size < 3) { removedFaces++; continue; }
    faces.push(cleaned);
    nextFaceMaterialIndices.push(faceMaterialIndices?.[faceIndex]??null);
    faceGroups.push(mesh.faceGroups?.[faceIndex]??null);
    nextCornerUVs.push(cornerUVs?.[faceIndex]||null);
    nextCornerTangents.push(cornerTangents?.[faceIndex]||null);
    nextCornerColors.push(cornerColors?.[faceIndex]||null);
    nextMorphTargets.forEach((target,targetIndex)=>target.position.push(morphTargets?.[targetIndex]?.position?.[faceIndex]||null));
  }
  return { mesh:new EditableMesh(vertices, faces, mesh.creases, faceGroups), welded, removedFaces, cornerUVs:nextCornerUVs, cornerTangents:nextCornerTangents, cornerColors:nextCornerColors, morphTargets:nextMorphTargets,faceMaterialIndices:nextFaceMaterialIndices };
}

function cornerValueClose(a,b){
  return Array.isArray(a)&&Array.isArray(b)&&a.length===b.length&&a.every((value,index)=>Math.abs(value-b[index])<1e-6);
}
function quadCornerChannel(mesh,a,b,quad,values){
  if(!values?.[a]&&!values?.[b])return null;
  if(!values?.[a]||!values?.[b])return null;
  const faces=[mesh.faces[a],mesh.faces[b]],sets=[values[a],values[b]],out=[];
  for(const vertex of quad){
    const matches=[];
    for(let fi=0;fi<2;fi++){
      const local=faces[fi].indexOf(vertex);
      if(local>=0&&sets[fi]?.[local])matches.push(sets[fi][local]);
    }
    if(!matches.length)return null;
    if(matches.length>1&&!cornerValueClose(matches[0],matches[1]))return null;
    out.push([...matches[0]]);
  }
  return out;
}
function reconstructImportedQuads(mesh,cornerUVs=null,cornerTangents=null,cornerColors=null,morphTargets=null,faceMaterialIndices=null){
  if(!mesh?.faces?.length||!mesh?.faceGroups?.length)return{mesh,merged:0,cornerUVs:cornerUVs||[],cornerTangents:cornerTangents||[],cornerColors:cornerColors||[],morphTargets:morphTargets||[],faceMaterialIndices:faceMaterialIndices||[]};
  const candidates=[];
  for(const edge of mesh.edges?.()||[]){
    if(edge.faces?.length!==2)continue;
    const [a,b]=edge.faces;
    if(faceMaterialIndices&&faceMaterialIndices[a]!==faceMaterialIndices[b])continue;
    if(mesh.faces[a]?.length!==3||mesh.faces[b]?.length!==3)continue;
    const groupA=mesh.faceGroups?.[a]??null,groupB=mesh.faceGroups?.[b]??null;
    if(!groupA||groupA!==groupB)continue;
    const evaluated=evaluateTrianglePair(mesh,a,b);
    if(!evaluated?.ok||evaluated.normalDot<0.9995)continue;
    const uvQuad=quadCornerChannel(mesh,a,b,evaluated.quad,cornerUVs);
    const tangentQuad=quadCornerChannel(mesh,a,b,evaluated.quad,cornerTangents);
    const colorQuad=quadCornerChannel(mesh,a,b,evaluated.quad,cornerColors);
    const morphQuads=(morphTargets||[]).map(target=>quadCornerChannel(mesh,a,b,evaluated.quad,target?.position));
    if((cornerUVs?.[a]||cornerUVs?.[b])&&!uvQuad)continue;
    if((cornerTangents?.[a]||cornerTangents?.[b])&&!tangentQuad)continue;
    if((cornerColors?.[a]||cornerColors?.[b])&&!colorQuad)continue;
    if((morphTargets||[]).some((target,index)=>(target?.position?.[a]||target?.position?.[b])&&!morphQuads[index]))continue;
    candidates.push({a,b,quad:evaluated.quad,score:evaluated.score,group:groupA,uvQuad,tangentQuad,colorQuad,morphQuads});
  }
  candidates.sort((x,y)=>x.score-y.score||Math.min(x.a,x.b)-Math.min(y.a,y.b));
  const used=new Set(),chosen=[];
  for(const candidate of candidates){
    if(used.has(candidate.a)||used.has(candidate.b))continue;
    used.add(candidate.a);used.add(candidate.b);chosen.push(candidate);
  }
  if(!chosen.length)return{mesh,merged:0,cornerUVs:cornerUVs||[],cornerTangents:cornerTangents||[],cornerColors:cornerColors||[],morphTargets:morphTargets||[],faceMaterialIndices:faceMaterialIndices||[]};
  const replacements=new Map(),remove=new Set();
  for(const candidate of chosen){
    const keep=Math.min(candidate.a,candidate.b),drop=Math.max(candidate.a,candidate.b);
    replacements.set(keep,{face:[...candidate.quad],group:candidate.group,uv:candidate.uvQuad||null,tangent:candidate.tangentQuad||null,color:candidate.colorQuad||null,morphs:candidate.morphQuads||[]});
    remove.add(drop);
  }
  const faces=[],faceGroups=[],nextCornerUVs=[],nextCornerTangents=[],nextCornerColors=[],nextFaceMaterialIndices=[];
  const nextMorphTargets=(morphTargets||[]).map(()=>({position:[]}));
  for(let i=0;i<mesh.faces.length;i++){
    if(remove.has(i))continue;
    nextFaceMaterialIndices.push(faceMaterialIndices?.[i]??null);
    const replacement=replacements.get(i);
    if(replacement){
      faces.push(replacement.face);
      faceGroups.push(replacement.group);
      nextCornerUVs.push(replacement.uv);
      nextCornerTangents.push(replacement.tangent);
      nextCornerColors.push(replacement.color);
      nextMorphTargets.forEach((target,targetIndex)=>target.position.push(replacement.morphs?.[targetIndex]||null));
    }else{
      faces.push([...mesh.faces[i]]);
      faceGroups.push(mesh.faceGroups?.[i]??null);
      nextCornerUVs.push(cornerUVs?.[i]||null);
      nextCornerTangents.push(cornerTangents?.[i]||null);
      nextCornerColors.push(cornerColors?.[i]||null);
      nextMorphTargets.forEach((target,targetIndex)=>target.position.push(morphTargets?.[targetIndex]?.position?.[i]||null));
    }
  }
  return{mesh:new EditableMesh(mesh.vertices,faces,mesh.creases,faceGroups),merged:chosen.length,cornerUVs:nextCornerUVs,cornerTangents:nextCornerTangents,cornerColors:nextCornerColors,morphTargets:nextMorphTargets,faceMaterialIndices:nextFaceMaterialIndices};
}

function topologySignature(mesh){return meshTopologySignature(mesh);}
function geometrySignature(mesh){
  if(!mesh?.vertices)return'';
  return topologySignature(mesh)+'#'+mesh.vertices.map(vertex=>[vertex.x,vertex.y,vertex.z].map(value=>Number(value).toPrecision(12)).join(',')).join('|');
}


function gltfImportSize(source,scale,keep,keepPosition=false) {
  const fmt=n=>Number(n.toPrecision(6)).toString();
  const dims=(vector,factor)=>vector.toArray().map(x=>fmt(x*factor)).join(' × ');
  const mm=Math.max(source.x,source.y,source.z)<1;
  return `X × Y × Z: source ${dims(source,mm?1000:1)} ${mm?'mm':'m'} → BoxLab ${dims(source,scale)} units (${keepPosition?'scale and position kept':keep?'scale kept':'fit to scene'}).`;
}
function addImported(meshes, baseName,{reconstructQuads=false,format='OBJ',keepSourceScale=false,keepSourcePosition=false,kind=importKind}={}) {
  const manager = globalThis.__boxlabObjectManager;
  if (!manager) throw new Error('The Outliner is still loading. Please try Import again.');
  const isReference = kind === 'reference';
  const gltf = format==='GLTF';
  const keep = gltf&&keepSourceScale;
  const keepPosition=keep&&keepSourcePosition;
  const bounds=meshImportBounds(meshes);
  const sourceSize=gltf?bounds.getSize(new THREE.Vector3()):null;
  const largest=sourceSize?Math.max(sourceSize.x,sourceSize.y,sourceSize.z):0;
  if(keep&&(bounds.isEmpty()||!Number.isFinite(largest)||largest<.001||largest>100))
    throw new Error('Keep source scale supports files 1 mm to 100 m across. Turn it off to fit this file.');
  // Keep the modelling/export frame numerically bounded. Coordinates outside
  // this range can lose small details in viewport/export Float32 precision.
  if(keepPosition&&[...bounds.min.toArray(),...bounds.max.toArray()].some(n=>!Number.isFinite(n)||Math.abs(n)>100))
    throw new Error('Keep source position supports world coordinates within ±100 m. Turn it off to centre the file.');
  // Weld and reconstruct in the same normalized space in both modes.
  const fit=fitMeshesToBoxLabScale(meshes,bounds);
  // Default Keep scale remains centred. Explicit Keep position restores the
  // shared source-space translation as geometry, with identical fit metadata
  // (identity) for every part, including parts without material passthrough.
  const importFit=keep?{scale:1,center:new THREE.Vector3()}:fit;
  if(format==='NOM'&&!isReference){
    const transform=new THREE.Matrix4().makeScale(fit.scale,fit.scale,fit.scale).setPosition(fit.center.clone().multiplyScalar(-fit.scale));
    for(const entry of meshes)if(entry.nativeNomadRecipe){
      const r=entry.nativeNomadRecipe,matrices=r.matrices.map(a=>transform.clone().multiply(new THREE.Matrix4().fromArray(a)).toArray());
      if(matrices.every(a=>a.every(v=>Number.isFinite(v)&&Math.abs(v)<=1e6)&&Math.min(Math.hypot(...a.slice(0,3)),Math.hypot(...a.slice(4,7)),Math.hypot(...a.slice(8,11)))>=1e-6))entry.nativeNomadRecipe={...r,matrices};else delete entry.nativeNomadRecipe;
    }
  }
  function restoreSourceFrame(entry){
    scaleImportedEntry(entry,1/fit.scale);
    if(keepPosition){
      entry.mesh.vertices.forEach(vertex=>vertex.add(fit.center));
      // Do not import geometry that loses a prepared edge when rendered or
      // exported to Float32. The actual authored mesh is not quantized.
      const rounded=entry.mesh.vertices.map(v=>new THREE.Vector3(Math.fround(v.x),Math.fround(v.y),Math.fround(v.z)));
      for(const face of entry.mesh.faces)for(let i=0;i<face.length;i++){
        const a=face[i],b=face[(i+1)%face.length],delta=entry.mesh.vertices[a].clone().sub(entry.mesh.vertices[b]),distance=delta.length();
        const after=rounded[a].clone().sub(rounded[b]);
        if(distance>0&&(!after.lengthSq()||after.sub(delta).length()>distance*.02))throw new Error('Keep source position would lose edge precision. Turn it off to centre the file.');
      }
    }
  }
  if(keep&&isReference)meshes.forEach(restoreSourceFrame);
  let weldedTotal = 0, removedTotal = 0, reconstructedQuads = 0;
  if (!isReference) meshes = meshes.map(entry => {
    const result=format==='NOM'?{...entry,welded:0,removedFaces:0}:weldEditableMesh(entry.mesh,EDITABLE_WELD_TOLERANCE,entry.cornerUVs,entry.cornerTangents,entry.cornerColors,entry.morphTargets,entry.faceMaterialIndices);
    weldedTotal+=result.welded;removedTotal+=result.removedFaces;
    let next=result.mesh,nextUVs=result.cornerUVs,nextTangents=result.cornerTangents,nextColors=result.cornerColors,nextMorphTargets=result.morphTargets,nextMaterials=result.faceMaterialIndices;
    if(reconstructQuads){
      const rebuilt=reconstructImportedQuads(next,nextUVs,nextTangents,nextColors,nextMorphTargets,nextMaterials);
      next=rebuilt.mesh;nextUVs=rebuilt.cornerUVs;nextTangents=rebuilt.cornerTangents;nextColors=rebuilt.cornerColors;nextMorphTargets=rebuilt.morphTargets;nextMaterials=rebuilt.faceMaterialIndices;reconstructedQuads+=rebuilt.merged;
    }
    if(keep)restoreSourceFrame({mesh:next,morphTargets:nextMorphTargets});
    const passthrough=entry.glbPassthrough||null;
    if(['boxlab','nomad'].includes(passthrough?.source)){
      if(passthrough.source==='nomad')passthrough.nomadImportFit={scale:importFit.scale,center:importFit.center.toArray()};
      passthrough.uvCorners=nextUVs;
      passthrough.uvTopologySignature=topologySignature(next);
    }else if(passthrough){
      passthrough.activeMorphWeights=Array.isArray(entry.morphWeights)?[...entry.morphWeights]:[];
      passthrough.boxlabImportFit={
        scale:Number(importFit?.scale||1),
        center:[Number(importFit?.center?.x||0),Number(importFit?.center?.y||0),Number(importFit?.center?.z||0)]
      };
      // Exact loader material associations, never material/facegroup names.
      if(nextMaterials.length===next.faces.length&&nextMaterials.every(id=>Number.isInteger(id)&&id>=0&&passthrough.materialIndices?.includes(id)&&passthrough.materials?.[id])){
        passthrough.faceMaterialIndices=nextMaterials;
        passthrough.materialTopologySignature=topologySignature(next);
      }
      passthrough.uvCorners=nextUVs;
      passthrough.uvTopologySignature=topologySignature(next);
      passthrough.uvFaceCount=next.faces.length;
      passthrough.vertexColorCorners=nextColors;
      passthrough.vertexColorTopologySignature=topologySignature(next);
      passthrough.tangentCorners=nextTangents;
      passthrough.tangentTopologySignature=topologySignature(next);
      passthrough.tangentGeometrySignature=geometrySignature(next);
      passthrough.morphTargets=nextMorphTargets;
      passthrough.morphTopologySignature=topologySignature(next);
    }
    return{...entry,mesh:next,cornerUVs:nextUVs,cornerTangents:nextTangents,cornerColors:nextColors,morphTargets:nextMorphTargets,morphWeights:entry.morphWeights||[],glbPassthrough:passthrough};
  });
  const options={kind:isReference?'reference':'editable',locked:isReference,enterObjectMode:!isReference,settings:{mirror:{x:false,y:false,z:false},subd:false,subdLevel:1,cage:true}};
  const additions=meshes.map((entry,index)=>({mesh:entry.mesh,name:format==='NOM'?(entry.name||baseName):meshes.length===1?baseName:`${baseName} • ${entry.name||index+1}`,options:{...options,...(entry.visible!=null?{visible:entry.visible}:{}),glbPassthrough:entry.glbPassthrough||null,...(!isReference&&entry.vertexPaint?{vertexPaint:entry.vertexPaint}:{}),...(!isReference&&entry.nativeNomadRecipe?{nativeNomadRecipe:entry.nativeNomadRecipe}:{})}}));
  if(manager.addImportedMeshes)manager.addImportedMeshes(additions);
  else additions.forEach(({mesh,name,options})=>manager.addMesh(mesh,name,options));
  const preserved=!isReference&&meshes.some(entry=>entry.polygonPreserved);
  const groupCount=[...new Set(meshes.flatMap(entry=>entry.mesh.faceGroups||[]).filter(Boolean))].length;
  const uvCount=meshes.filter(entry=>entry.glbPassthrough?.uvCorners?.some(Boolean)).length;
  const tangentCount=meshes.filter(entry=>entry.glbPassthrough?.tangentCorners?.some(Boolean)).length;
  const colorCount=meshes.filter(entry=>entry.glbPassthrough?.vertexColorCorners?.some(Boolean)).length;
  const morphCount=meshes.filter(entry=>entry.glbPassthrough?.morphTargets?.some(target=>target?.position?.some(Boolean))).length;
  const dimensions=gltf&&Number.isFinite(largest)&&largest>0?gltfImportSize(sourceSize,importFit.scale,keep,keepPosition):'';
  if(sizeReport){sizeReport.hidden=!dimensions;sizeReport.textContent=dimensions;}
  const perObject=meshes.map(entry=>({name:entry.name||'Mesh',faceGroups:[...new Set((entry.mesh.faceGroups||[]).filter(Boolean))].length}));
  globalThis.__boxlabNomadRoundTrip ||= {};
  globalThis.__boxlabNomadRoundTrip.lastImport={objects:meshes.length,faceGroups:groupCount,uvObjects:uvCount,tangentObjects:tangentCount,vertexColorObjects:colorCount,morphObjects:morphCount,details:perObject};
  if(isReference)setStatus(`${meshes.length} imported ${meshes.length===1?'mesh':'meshes'} • locked reference${dimensions?' • '+dimensions:''}`);
  else setStatus(`${meshes.length} imported ${meshes.length===1?'mesh':'meshes'} • editable${preserved?` • ${format} polygons preserved`:''}${groupCount?` • ${groupCount} facegroup${groupCount===1?'':'s'} preserved`:''}${uvCount?` • UVs preserved`:''}${tangentCount?` • tangents preserved`:''}${colorCount?` • vertex colours preserved`:''}${morphCount?` • layers preserved`:''}${reconstructedQuads?` • ${reconstructedQuads} quad${reconstructedQuads===1?'':'s'} reconstructed`:''} • ${weldedTotal} coincident vertices welded${removedTotal?` • ${removedTotal} collapsed faces removed`:''}${dimensions?' • '+dimensions:''}`);
}


// A File selection owns one immutable set of import settings. Only the newest
// request can commit; asynchronous decoding must not retarget a replaced scene.
let pendingImport=null;
let importRevision=0;
function importNotice(message){
  const note=globalThis.document?.querySelector('#nomImportResult');
  if(note){note.hidden=!message;note.textContent=message;}
  const cancel=globalThis.document?.querySelector('#cancelMeshImport');
  if(cancel)cancel.hidden=!pendingImport;
}
function finishImport(request,message){
  if(pendingImport!==request)return false;
  pendingImport=null;
  importNotice(message);
  return true;
}
function cancelPendingImport(reason='Import cancelled • current scene unchanged'){
  const request=pendingImport;
  if(!request)return false;
  finishImport(request,reason);
  // Aborting a read is optional; old loader/decode callbacks are always gated.
  try{if(request.reader?.readyState===1)request.reader.abort();}catch{}
  setStatus(reason);
  return true;
}
function importCurrent(request){
  if(pendingImport!==request||request.revision!==importRevision)return false;
  const manager=globalThis.__boxlabObjectManager;
  if(manager!==request.manager||manager?.projectIdentity!==request.projectIdentity){
    cancelPendingImport('Import cancelled • project changed');
    return false;
  }
  // Do not activate an imported editable object in the middle of a different
  // modelling mode or a live transform/tool started while the file was read.
  const mode=globalThis.__boxlabSelectionBridge?.mode?.();
  if(mode!==request.mode||globalThis.__boxlabActiveGizmoDrag||globalThis.__boxlabToolSession?.isActive?.()){
    cancelPendingImport('Import cancelled • finish the current tool and retry');
    return false;
  }
  return true;
}
function importFailure(request,error,fallback){
  if(!importCurrent(request))return;
  const message='Import failed • '+(error?.message||fallback);
  setStatus(message);finishImport(request,message);
}
function importSuccess(request,meshes,options,detail=''){
  if(!importCurrent(request))return;
  addImported(meshes,fileBaseName(request.file),{...options,kind:request.kind,keepSourceScale:request.keepSourceScale,keepSourcePosition:request.keepSourcePosition});
  const count=meshes.length;
  finishImport(request,`${options.format||'OBJ'} imported • ${count} object${count===1?'':'s'} • ${request.kind==='reference'?'locked reference':'editable'}${detail}`);
}

function loadOBJ(request) {
  const reader=request.reader=new FileReader();
  reader.onload=()=>{
    if(!importCurrent(request))return;
    try{
      const text=String(reader.result||'');
      const meshes=request.kind==='editable'?parseEditableOBJ(text,{splitByGroups:request.splitByGroups}):(()=>{const root=new OBJLoader().parse(text);return importedMeshes(root);})();
      if(!meshes.length)throw new Error('No mesh geometry was found in this OBJ.');
      importSuccess(request,meshes,{format:'OBJ'});
    }catch(error){importFailure(request,error,'Unsupported OBJ');}
  };
  reader.onerror=()=>importFailure(request,null,'could not read OBJ');
  reader.readAsText(request.file);
}

function loadGLTF(request) {
  const reader=request.reader=new FileReader();
  reader.onload=()=>{
    if(!importCurrent(request))return;
    try{
      const loader=new GLTFLoader();
      loader.parse(reader.result,'',gltf=>{
        if(!importCurrent(request))return;
        try{
          const meshes=importedMeshes(gltf.scene,{splitByGroups:request.splitByGroups,associations:gltf.parser?.associations,sourceJSON:gltf.parser?.json});
          if(!meshes.length)throw new Error('No mesh geometry was found in this file.');
          const standalone=/\.gltf$/i.test(request.file.name),passthrough=request.splitByGroups?null:parseGLBPassthrough(reader.result,standalone?gltf.parser?.json:null);
          if(passthrough)attachGLTFPassthrough(meshes,passthrough);
          const detail=standalone&&!request.splitByGroups&&!passthrough?' • Materials not retained; use a self-contained GLB or glTF with embedded PNG/JPEG images.':'';
          importSuccess(request,meshes,{reconstructQuads:true,format:'GLTF'},detail);
          if(detail&&status)status.textContent+=detail;
        }catch(error){importFailure(request,error,'Unsupported GLTF');}
      },error=>importFailure(request,error,'GLB/GLTF could not be read'));
    }catch(error){importFailure(request,error,'GLB/GLTF could not be read');}
  };
  reader.onerror=()=>importFailure(request,null,'could not read GLB/GLTF');
  reader.readAsArrayBuffer(request.file);
}

async function loadNOM(request){
  try{
    const file=request.file;
    if(file.size>128*1024*1024)throw Error('NOM file exceeds 128 MiB; decimate in Nomad first');
    const {parseNomadMeshes}=await import('./nomad-import-core.js?v=0.36.18.1501');
    if(!importCurrent(request))return;
    const bytes=await file.arrayBuffer();
    if(!importCurrent(request))return;
    const result=parseNomadMeshes(bytes,{nativeCandidates:request.kind!=='reference',vertexMaterials:request.kind!=='reference'});
    if(request.kind!=='reference'&&result.meshes.some(e=>e.nativeCandidate)){
      const {recogniseNativeImport}=await import('./native-nomad-primitive.js?v=0.36.18.1501');
      if(!importCurrent(request))return;
      let retained=0;
      for(const entry of result.meshes){if(!entry.nativeCandidate)continue;const recipe=await recogniseNativeImport(entry);if(!importCurrent(request))return;if(recipe){entry.nativeNomadRecipe=recipe;retained++;}delete entry.nativeCandidate;}
      if(retained)result.warnings.push(retained+' verified live Nomad primitive'+(retained===1?'':'s')+' retained for editable NOM re-export');
    }
    const detail=result.warnings.length?' • '+result.warnings.join(' • '):'';
    importSuccess(request,result.meshes,{format:'NOM'},detail);
    if(detail&&status)status.textContent+=detail;
  }catch(error){importFailure(request,error,'NOM could not be read');}
}

function importFile(file){
  if(!file)return;
  cancelPendingImport('Previous import replaced');
  const manager=globalThis.__boxlabObjectManager;
  const request={revision:++importRevision,file,manager,projectIdentity:manager?.projectIdentity,mode:globalThis.__boxlabSelectionBridge?.mode?.(),kind:importKind,splitByGroups:!!splitGroupsToggle?.checked,keepSourceScale:!!keepScaleToggle?.checked,keepSourcePosition:!!keepScaleToggle?.checked&&!!keepPositionToggle?.checked};
  pendingImport=request;
  if(sizeReport){sizeReport.hidden=true;sizeReport.textContent='';}
  const extension=file.name.split('.').pop()?.toLowerCase();
  const message=`Importing ${file.name}… • ${request.kind==='reference'?'locked reference':'editable'}`;
  setStatus(message);importNotice(message);
  try{
    if(extension==='obj')return loadOBJ(request);
    if(extension==='glb'||extension==='gltf')return loadGLTF(request);
    if(extension==='nom')return loadNOM(request);
    importFailure(request,null,'choose an OBJ, GLB, GLTF or NOM file');
  }catch(error){importFailure(request,error,'could not read file');}
}
function syncKeepPosition(){if(!keepPositionToggle)return;keepPositionToggle.disabled=!keepScaleToggle?.checked;if(keepPositionToggle.disabled)keepPositionToggle.checked=false;}
kindButtons.forEach(item=>item.addEventListener('click',()=>{importKind=item.dataset.importKind;kindButtons.forEach(button=>button.classList.toggle('active',button===item));}));
keepScaleToggle?.addEventListener('change',syncKeepPosition);syncKeepPosition();
button?.addEventListener('click',()=>input?.click());input?.addEventListener('change',()=>{importFile(input.files?.[0]);input.value='';});
document.querySelector('#cancelMeshImport')?.addEventListener('click',()=>cancelPendingImport());
if(!globalThis.__boxlabObjectManager)window.addEventListener('boxlab-object-manager-ready',()=>{},{once:true});
globalThis.__boxlabImportMesh={version:VERSION,cancelPending:cancelPendingImport,weldEditableMesh,parseEditableOBJ,geometryToEditableMesh,importedMeshes,mergeEditableMeshes,reconstructImportedQuads,parseGLBPassthrough,topologySignature,geometrySignature};
