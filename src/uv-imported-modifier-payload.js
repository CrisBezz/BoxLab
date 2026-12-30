import {autoUnwrapTargetError} from './imported-uv-edit.js?v=0.36.18.1481';

import {inspectImportedUV} from './imported-uv-inspection.js?v=0.36.18.951';
import {validateNomadResource,nomadColourSurfaceSource} from './nomad-material-resource.js?v=0.36.18.1033';

// Only opt-in Modifier Bake may preserve a mapped import. Auto Unwrap keeps
// its separate protected texture-free preparation path.
export function importedColourSubdError(object,mesh,signature){
 const p=object?.glbPassthrough;
 if(p?.source!=='nomad'||typeof signature!=='function')return 'Choose a native NOM colour-textured mesh.';
 if(!object.settings?.subd||Object.values(object.settings?.mirror||{}).some(Boolean))return 'Imported colour texture Bake supports Subdivision without Mirror.';
 if(mesh?.looseEdges?.size||mesh?.looseVertices?.size||mesh?.materialSlots)return 'Finish loose geometry or separate material slots before baking.';
 try{validateNomadResource(p);}catch{return 'Imported NOM material resources are invalid.';}
 const report=inspectImportedUV(mesh,p,signature);
 if(report.state!=='ready'||report.missingFaces||report.mappedFaces!==mesh.faces.length)return 'Bake needs complete matching imported UVs.';
 const m=p.nomadMaterial,t=m.textures?.color;
 if(Object.keys(m.textures||{}).length!==1||!t||p.images.length!==1||t.index!==0)return 'Only a single native NOM colour map is supported; other maps remain protected.';
 const colour=nomadColourSurfaceSource(p);
 // Baseline native colour sampling in both the existing NOM and GLB export
 // owners. Unsupported projection/transform/alpha/PBR variants stay guarded.
 if(!colour||m.always_unlit===true||(m.reflectance??.5)!==.5||m.absorption_enable===true||
    ![-1,0,1,undefined].includes(m.two_sided)||![0,false,undefined].includes(m.use_color_opacity)||
    (!Array.isArray(m.color??[1,1,1])||(m.color??[1,1,1]).length!==3||(m.color??[1,1,1]).some(v=>v!==1))||colour.repeat.some(v=>v!==1)||colour.offset.some(v=>v!==0)||colour.rotation!==0||
    (t.wrapS??'repeat')!=='repeat'||(t.wrapT??'repeat')!=='repeat'||(t.minFilter??'auto')!=='auto'||(t.magFilter??'auto')!=='auto')return 'Bake currently needs a standard opaque UV colour texture, without custom mapping.';
 const data=colour.choice.data;
 if(colour.choice.mime!=='image/png'||data.length<33)return 'Imported colour Bake currently supports RGB/RGBA PNG textures.';
 const png=new DataView(data.buffer,data.byteOffset,data.byteLength);
 if(png.getUint32(8)!==13||png.getUint32(12)!==0x49484452||[png.getUint32(16),png.getUint32(20)].some(n=>n<1||n>2048)||data[24]!==8||![2,6].includes(data[25])||data[28]!==0)return 'Bake currently supports non-interlaced 8-bit RGB/RGBA PNG textures up to 2048 pixels.';
 return null;
}

export function importedColourSubdPayload(object,candidate,cornerUVs,signature){
 const payload={...object.glbPassthrough,uvTopologySignature:signature(candidate),uvCorners:cornerUVs};
 const report=inspectImportedUV(candidate,payload,signature);
 if(report.state!=='ready'||report.missingFaces||report.mappedFaces!==candidate.faces.length||cornerUVs.some(f=>f.some(p=>p.some(v=>!Number.isFinite(Math.fround(v))))))return {ok:false,reason:'Evaluated imported UVs are incomplete or invalid.'};
 return {ok:true,payload};
}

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
