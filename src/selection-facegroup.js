import {selectedFacegroupName} from './facegroup-authoring.js?v=0.36.18.995';

// Read-only selection query; the Facegroup authoring owner decides whether
// the seed selection denotes one valid named group.
export function matchingSelectedFacegroup(mesh,selection){
 const match=selectedFacegroupName(mesh,selection);
 if(!match.ok)return match;
 return {ok:true,name:match.name,indices:mesh.faces.flatMap((face,index)=>Array.isArray(face)&&(mesh.faceGroups?.[index]??null)===match.name?[index]:[])};
}
