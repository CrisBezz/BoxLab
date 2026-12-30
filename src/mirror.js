import * as THREE from 'three';
import { EditableMesh } from './mesh.js';

const EPS=1e-6;
// Boolean true remains the legacy origin plane. A finite nonzero number
// is an enabled world-space plane; false (or absent) is disabled.
export const mirrorOffset=value=>typeof value==='number'&&Number.isFinite(value)&&Math.abs(value)<=1e6?value:0;
export const mirrorInputValue=input=>input.checked?(mirrorOffset(Number(input.dataset?.mirrorOffset))||true):false;

function vertexKey(v){
  const q=n=>Math.round(n/EPS);
  return `${q(v.x)},${q(v.y)},${q(v.z)}`;
}

function canonicalFaceKey(face){
  if(!face.length) return '';
  const variants=[];
  const addRotations=arr=>{
    for(let i=0;i<arr.length;i++) variants.push([...arr.slice(i),...arr.slice(0,i)].join(':'));
  };
  addRotations(face);
  addRotations([...face].reverse());
  variants.sort();
  return variants[0];
}

function variantsForAxes(axes){
  const enabled=['x','y','z'].filter(axis=>axes?.[axis]);
  const variants=[{x:1,y:1,z:1,reflections:0}];
  for(const axis of enabled){
    const current=[...variants];
    current.forEach(v=>variants.push({
      ...v,
      [axis]:-v[axis],
      reflections:v.reflections+1
    }));
  }
  return variants;
}

// The existing display evaluator and UV-bearing bake share the same face
// generation, winding, weld and dedup order. Only the latter checks whether
// the dropped duplicate face would lose a corner UV or face-group binding.
function evaluateMirror(mesh,axes,cornerUVs=null){
  if(!axes.x&&!axes.y&&!axes.z) return {mesh:mesh.clone(),cornerUVs};

  const vertices=[];
  const faces=[];
  const faceGroups=[];
  const vertexMap=new Map();
  const faceKeys=new Map(),outputUVs=cornerUVs?[]:null;

  const getVertexIndex=v=>{
    const key=vertexKey(v);
    if(vertexMap.has(key)) return vertexMap.get(key);
    const index=vertices.length;
    vertices.push(v.clone());
    vertexMap.set(key,index);
    return index;
  };

  for(const variant of variantsForAxes(axes)){
    for(let sourceFaceIndex=0;sourceFaceIndex<mesh.faces.length;sourceFaceIndex++){
      const sourceFace=mesh.faces[sourceFaceIndex];
      const transformed=sourceFace.map(index=>{
        const source=mesh.vertices[index];
        const v=new THREE.Vector3(source.x*variant.x,source.y*variant.y,source.z*variant.z);
        for(const axis of ['x','y','z'])if(variant[axis]===-1&&mirrorOffset(axes[axis]))v[axis]+=2*mirrorOffset(axes[axis]);
        return getVertexIndex(v);
      });
      const reversed=variant.reflections%2===1;
      if(reversed) transformed.reverse();
      const group=mesh.faceGroups?.[sourceFaceIndex]??null;
      const uv=cornerUVs?cornerUVs[sourceFaceIndex].map(p=>[...p]):null;
      if(uv&&reversed)uv.reverse();
      if(uv&&new Set(transformed).size!==transformed.length)throw Error('Mirror weld collapses a UV face.');
      const key=canonicalFaceKey(transformed);
      if(faceKeys.has(key)){
        if(uv){
          const fi=faceKeys.get(key),previous=faces[fi],points=outputUVs[fi];
          if(faceGroups[fi]!==group||transformed.some((id,i)=>{
            const other=points[previous.indexOf(id)];
            return !other||uv[i][0]!==other[0]||uv[i][1]!==other[1];
          }))throw Error('Mirror has coincident faces with different UVs or facegroups.');
        }
        continue;
      }
      faceKeys.set(key,faces.length);
      faces.push(transformed);
      faceGroups.push(group);
      if(uv)outputUVs.push(uv);
    }
  }

  return {mesh:new EditableMesh(vertices,faces,null,faceGroups),cornerUVs:outputUVs};
}

export function applyMirror(mesh,axes={x:false,y:false,z:false}){
  return evaluateMirror(mesh,axes).mesh;
}

export function applyMirrorWithCornerUVs(mesh,axes,cornerUVs){
  if(!Array.isArray(cornerUVs)||cornerUVs.length!==mesh.faces.length||cornerUVs.some((face,i)=>!Array.isArray(face)||face.length!==mesh.faces[i].length||face.some(p=>!Array.isArray(p)||p.length!==2||!p.every(Number.isFinite))))throw Error('Mirror needs complete face-corner UVs.');
  return evaluateMirror(mesh,axes,cornerUVs.map(face=>face.map(p=>[...p])));
}
