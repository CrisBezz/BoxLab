import * as THREE from 'three';
const key=(m,a,b)=>m.edgeKey(a,b);

function cleanFace(face,selected,keep){
  const mapped=face.map(v=>selected.has(v)?keep:v),clean=[];
  for(const v of mapped)if(!clean.length||clean[clean.length-1]!==v)clean.push(v);
  if(clean.length>1&&clean[0]===clean[clean.length-1])clean.pop();
  return clean;
}
function faceSignature(face){
  if(!face?.length)return'';
  const variants=[];
  const rotations=list=>{for(let i=0;i<list.length;i++)variants.push([...list.slice(i),...list.slice(0,i)].join(','));};
  rotations(face);rotations([...face].reverse());variants.sort();return variants[0];
}
function polygonAreaVector(m,face,keep,target){
  const out=new THREE.Vector3();
  for(let i=0;i<face.length;i++){
    const ia=face[i],ib=face[(i+1)%face.length];
    const a=ia===keep?target:m.vertices[ia],b=ib===keep?target:m.vertices[ib];
    if(!a||!b)return null;
    out.x+=(a.y-b.y)*(a.z+b.z);
    out.y+=(a.z-b.z)*(a.x+b.x);
    out.z+=(a.x-b.x)*(a.y+b.y);
  }
  return out;
}
export function mergeInfo(m,ids,mode){
  const vertices=[...new Set(ids||[])].filter(i=>Number.isInteger(i)&&m?.vertices?.[i]);
  if(vertices.length<2)return{ok:false,reason:'Select at least two vertices'};
  if(vertices.some(v=>m.looseVertices?.has?.(v)))return{ok:false,reason:'Loose vertices are not merged in this build'};
  const usedByFace=new Set(m.faces.flat());
  if(vertices.some(v=>!usedByFace.has(v)))return{ok:false,reason:'Select regular mesh vertices'};

  const keep=vertices[0],selected=new Set(vertices),target=new THREE.Vector3();
  if(mode==='first')target.copy(m.vertices[keep]);
  else{vertices.forEach(v=>target.add(m.vertices[v]));target.multiplyScalar(1/vertices.length);}

  const nextFaces=[];
  for(const face of m.faces){
    if(!Array.isArray(face)||face.length<3)continue;
    const clean=cleanFace(face,selected,keep);
    if(new Set(clean).size!==clean.length)return{ok:false,reason:'Merge would repeat a vertex inside a face'};
    if(clean.length<3)return{ok:false,reason:'Merge would remove a triangular face'};
    const area=polygonAreaVector(m,clean,keep,target);
    if(!area||area.lengthSq()<1e-14)return{ok:false,reason:'Merge would create a zero-area face'};
    nextFaces.push(clean);
  }

  const signatures=new Set();
  for(const face of nextFaces){const sig=faceSignature(face);if(signatures.has(sig))return{ok:false,reason:'Merge would create duplicate faces'};signatures.add(sig);}
  const uses=new Map();
  for(const face of nextFaces)for(let i=0;i<face.length;i++){
    const k=key(m,face[i],face[(i+1)%face.length]);uses.set(k,(uses.get(k)||0)+1);
  }
  if([...uses.values()].some(count=>count>2))return{ok:false,reason:'Merge would create non-manifold edges'};
  return{ok:true,vertices,selected,keep,target,nextFaces,mode};
}

function compact(m,keepOld){
  const used=new Set(m.faces.flat()),map=new Map(),vertices=[];
  m.vertices.forEach((v,i)=>{if(used.has(i)){map.set(i,vertices.length);vertices.push(v.clone());}});
  m.vertices=vertices;m.faces=m.faces.map(face=>face.map(v=>map.get(v)));
  const creases=new Map();
  for(const [k,value] of m.creases||[]){let[a,b]=String(k).split(':').map(Number);if(!map.has(a)||!map.has(b))continue;a=map.get(a);b=map.get(b);if(a===b)continue;const nk=key(m,a,b);creases.set(nk,Math.max(creases.get(nk)||0,value));}
  m.creases=creases;m.remapLooseTopology?.(map);m.edges();return {vertex:map.get(keepOld),map};
}


// Shared native merge application, on supplied mesh (private candidates supported).
export function applyMergeInfo(m,info,before){
  m.vertices[info.keep].copy(info.target);m.faces=info.nextFaces.map(face=>[...face]);

  const mergedCreases=new Map();
  for(const [k,value] of before.creases||[]){
    let[a,b]=String(k).split(':').map(Number);if(info.selected.has(a))a=info.keep;if(info.selected.has(b))b=info.keep;if(a===b)continue;
    const nk=key(m,a,b);mergedCreases.set(nk,Math.max(mergedCreases.get(nk)||0,value));
  }
  m.creases=mergedCreases;
  if(before.looseEdges instanceof Set)m.looseEdges=new Set(before.looseEdges);
  if(before.looseVertices instanceof Set)m.looseVertices=new Set(before.looseVertices);
  const mergeMap=new Map(m.vertices.map((_,i)=>[i,i]));for(const v of info.vertices)mergeMap.set(v,info.keep);m.remapLooseTopology?.(mergeMap);

  return compact(m,info.keep);
}
