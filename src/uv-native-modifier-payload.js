// Native corner UVs may be carried through a topology-changing bake only by
// its matching evaluator. Do not reinterpret imported or painted resources.
import {inspectImportedUV} from './imported-uv-inspection.js?v=0.36.18.1502';
const keys=['version','source','uvTopologySignature','uvCorners'];

export function nativeModifierUVError(object,mesh,signature,options){
 const payload=object?.glbPassthrough;
 if(!options?.retainNativeUVs)return 'Bake is blocked to protect this object’s UVs.';
 if(payload?.version!==1||payload.source!=='boxlab'||Object.keys(payload).some(k=>!keys.includes(k)))return 'Bake needs plain native BoxLab UVs without extra resources.';
 if((!options.retainNativePaint&&(object.colourPaint||object.roughnessPaint||object.metalnessPaint||object.opacityPaint))||object.normalPaint||object.paint||mesh?.materialSlots)return 'Bake is blocked to protect this object’s paint or material channels.';
 if(!mesh?.faces?.length||mesh.faces.reduce((n,face)=>n+face.length,0)>20000)return 'Native UV source exceeds the preparation limit.';
 const report=inspectImportedUV(mesh,payload,signature);
 if(report.state!=='ready'||report.missingFaces||report.mappedFaces!==mesh.faces.length)return 'Bake needs complete matching native UVs. Undo topology changes or recreate the UVs.';
 const mirrors=Object.values(object.settings?.mirror||{}).some(Boolean);
 if(mirrors&&!options.shareMirroredUVs)return 'Use Modifiers → Bake to confirm shared UVs on mirrored faces.';
 if(mirrors&&[...(mesh.creases?.values()||[])].some(v=>v>0))return 'Mirror Bake cannot retain marked creases yet.';
 return null;
}

export function nativeModifierUVPayload(candidate,cornerUVs,signature){
 const topology=typeof signature==='function'?signature(candidate):null;
 if(typeof topology!=='string'||!topology)return {ok:false,reason:'Evaluated UV topology is not ready.'};
 const payload={version:1,source:'boxlab',uvTopologySignature:topology,uvCorners:cornerUVs};
 const report=inspectImportedUV(candidate,payload,signature);
 if(report.state!=='ready'||report.missingFaces||report.mappedFaces!==candidate.faces.length||cornerUVs.some(face=>face.some(p=>p.some(v=>!Number.isFinite(Math.fround(v))))))return {ok:false,reason:'Evaluated native UVs are incomplete or invalid.'};
 return {ok:true,payload};
}
