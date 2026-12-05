import {autoUnwrapTargetError} from './imported-uv-edit.js?v=0.36.18.1290';

// The material may survive a topology-changing modifier only when none of its
// other channels is tied to the original faces or vertices.
export function importedModifierUVError(object,mesh,signature){
 const p=object?.glbPassthrough;
 if(!p)return null;
 if(!['glb','nomad'].includes(p.source)||p.version!==1||typeof signature!=='function')return 'Imported modifier preparation needs a supported texture-free GLB or NOM material';
 const plain={...object,settings:{...object.settings,subd:false,mirror:{x:false,y:false,z:false}}};
 const error=autoUnwrapTargetError(plain,mesh,signature);if(error)return error;
 if(p.source==='glb'&&(
  new Set(p.materialIndices||[]).size>1||p.vertexColorCorners?.some(Boolean)||p.morphTargets?.some(Boolean)||
  p.originalTopology?.targets?.some(Boolean)||p.originalTopology?.attributes?.some(attrs=>Object.keys(attrs||{}).some(key=>!['POSITION','NORMAL','TEXCOORD_0'].includes(key)))
 ))return 'Imported modifier preparation cannot transfer multiple materials, vertex colours or morphs';
 return null;
}

export function importedModifierUVPayload(object,mesh,candidate,signature){
 const error=importedModifierUVError(object,mesh,signature);if(error)return {ok:false,reason:error};
 if(!object.glbPassthrough)return {ok:true,payload:null};
 if(!candidate?.faces?.length||typeof signature!=='function')return {ok:false,reason:'Evaluated UV topology is not ready'};
 const p=object.glbPassthrough,topology=signature(candidate);
 if(typeof topology!=='string'||!topology)return {ok:false,reason:'Evaluated UV topology is not ready'};
 const absentUV=candidate.faces.map(()=>null);
 if(p.source==='nomad')return {ok:true,payload:{...p,uvTopologySignature:topology,uvCorners:absentUV}};
 return {ok:true,payload:{...p,uvTopologySignature:topology,uvCorners:absentUV,uvFaceCount:candidate.faces.length,
  tangentCorners:null,tangentTopologySignature:null,tangentGeometrySignature:null,
  vertexColorCorners:null,vertexColorTopologySignature:null,morphTargets:null,morphTopologySignature:null,
  faceMaterialIndices:null,materialTopologySignature:null,originalTopology:null,topologyBoundPreserved:false}};
}
