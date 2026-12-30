import * as THREE from 'three';
import {transformEditableMesh} from './instance-core.js?v=0.36.18.343';
import {meshRefinementBlock,hasMeshRefinement} from './whole-mesh-refine.js?v=0.36.18.1490';
import {meshTopologySignature} from './mesh-topology-signature.js?v=0.36.18.939';
export const SHEAR_LIMIT=60;
const axes=['x','y','z'];
const plainKeys=new Set(['version','source','uvTopologySignature','uvCorners']);

export function baseShearBlock(object,mesh){
 if(!object||object.visible===false||object.retopoReferenceId)return 'Select a visible independent Base mesh.';
 const p=object.glbPassthrough;
 const nativeUV=p?.version===1&&p.source==='boxlab'&&Array.isArray(p.uvCorners)&&Object.keys(p).every(k=>plainKeys.has(k));
 const block=meshRefinementBlock(nativeUV?{...object,glbPassthrough:null}:object,mesh,{allowNativeUV:false});
 if(block)return block.replace('Whole-mesh refinement needs an unpainted mesh with no UVs or imported maps.','Deform Base supports plain meshes and native UVs without paint or imported maps.');
 if(nativeUV&&p.uvTopologySignature!==meshTopologySignature(mesh))return 'This object’s UVs no longer match its Base.';
 const s=object.settings;
 if(s?.subd||Object.values(s?.mirror||{}).some(Boolean)||hasMeshRefinement(s))return 'Turn off or bake live modifiers before deforming the Base.';
 return '';
}

// Apply a single off-diagonal term in world coordinates. The low source plane
// stays still, the drive coordinate is unchanged, and determinant remains 1.
export function shearBase(mesh,move,drive,degrees){
 if(!axes.includes(move)||!axes.includes(drive)||move===drive||!Number.isFinite(degrees)||Math.abs(degrees)>SHEAR_LIMIT)
   throw Error('Choose different axes and an angle from −60° to 60°.');
 if(!mesh?.vertices?.length||!mesh.faces?.length)throw Error('Select a mesh with faces.');
 let low=Infinity,high=-Infinity;
 for(const v of mesh.vertices){
  if(!axes.every(k=>Number.isFinite(v[k])))throw Error('The mesh has invalid coordinates.');
  low=Math.min(low,v[drive]);high=Math.max(high,v[drive]);
 }
 if(high-low<1e-8)throw Error('The mesh has no depth along that axis.');
 const factor=Math.tan(THREE.MathUtils.degToRad(degrees));
 const m=new THREE.Matrix4(),row=axes.indexOf(move);
 m.elements[axes.indexOf(drive)*4+row]=factor;
 m.elements[12+row]=-low*factor;
 const candidate=transformEditableMesh(mesh,m);
 if(!candidate?.vertices.every(v=>axes.every(k=>Number.isFinite(v[k])&&Number.isFinite(Math.fround(v[k])))))
   throw Error('The sheared mesh exceeds the viewport range.');
 return {mesh:candidate,offset:(high-low)*factor};
}
