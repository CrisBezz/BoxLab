// One native Base-mesh brush kernel. Relax redistributes tangentially;
// Smooth also rounds along the normal. No topology or UV changes.
const MAX_VERTICES=8000;
export function createRefineBrushPlan(mesh,triangleCache=null){
 const vertices=mesh?.vertices,faces=mesh?.faces;
 if(!vertices?.length||vertices.length>MAX_VERTICES||!faces?.length||faces.length>8000)return null;
 const bendCosines=new Float64Array(vertices.length).fill(1);
 const neighbors=vertices.map(()=>[]),incident=vertices.map(()=>[]),rails=vertices.map(()=>[]),normals=faces.map((face,faceIndex)=>{
  const origin=vertices[face[0]],normal=origin.clone().set(0,0,0);
  for(let i=1;i+1<face.length;i++)normal.add(triangleCache?triangleCache[faceIndex][i-1]:vertices[face[i]].clone().sub(origin).cross(vertices[face[i+1]].clone().sub(origin)));
  return normal.normalize();
 }),fixed=new Set();
 for(const {a,b,faces:owners} of mesh.edges()){
  neighbors[a].push(b);neighbors[b].push(a);
  if(owners.length!==2||(mesh.creases?.get(mesh.edgeKey(a,b))??0)>0){fixed.add(a);fixed.add(b);}
  else{
   const cosine=normals[owners[0]].dot(normals[owners[1]]);
   bendCosines[a]=Math.min(bendCosines[a],cosine);
   bendCosines[b]=Math.min(bendCosines[b],cosine);
   if(cosine<.68){rails[a].push(b);rails[b].push(a);}
  }
 }
 faces.forEach((f,i)=>f.forEach(j=>incident[j].push(i)));
 return {neighbors,incident,fixed,rails,bendCosines};
}
function triangle(a,b,c){return b.clone().sub(a).cross(c.clone().sub(a));}
function refinementDelta(mesh,plan,source,index,{kind,strength,view,weight=1,triangleCache=null}){
  const p=source[index],adjacent=plan.neighbors[index],faces=plan.incident[index];
  const normal=p.clone().set(0,0,0),mean=p.clone().set(0,0,0);
  let distance=Infinity;
  for(const j of adjacent){mean.add(source[j]);distance=Math.min(distance,p.distanceTo(source[j]));}
  if(!(distance>1e-8))return null;
  for(const fi of faces){
   if(triangleCache){for(const t of triangleCache[fi])normal.add(t);}
   else{const [a,...rest]=mesh.faces[fi].map(i=>source[i]);for(let i=0;i+1<rest.length;i++)normal.add(triangle(a,rest[i],rest[i+1]));}
  }
  if(normal.lengthSq()<1e-16)return null;
  normal.normalize();
  const eye=view?.(p);
  if(eye&&normal.dot(eye)<=.14)return null;
  const delta=mean.multiplyScalar(1/adjacent.length).sub(p);
  if(kind==='relax'){
   const rail=plan.rails[index];
   if(rail.length){
    if(rail.length!==2)return null;
    const a=source[rail[0]],b=source[rail[1]];
    const da=a.clone().sub(p),db=b.clone().sub(p);
    // Even spacing along a straight sharp edge, not across a bend.
    if(da.normalize().dot(db.normalize())>-.985)return null;
    delta.copy(a).lerp(b,.5).sub(p);
   }else delta.addScaledVector(normal,-delta.dot(normal));
  }
  const amount=delta.length();
  if(amount<distance*.001)return null;
  delta.multiplyScalar(Math.min(amount,distance*.33)*Math.min(1,strength)*weight/amount);
 return delta;
}
export function applyRefineBrushDab(mesh,plan,weights,{kind,strength=.5,view=null,pins=null,roundEdges=true,bendAngle=null}={}){
 if(!plan||!['relax','smooth'].includes(kind)||!(strength>0))return false;
 // A finite angle protects bends steeper than its surface-normal difference.
 const angleLimit=kind==='smooth'&&Number.isFinite(bendAngle)?Math.cos(Math.max(0,Math.min(180,bendAngle))*Math.PI/180):null;
 const source=mesh.vertices.map(v=>v.clone()),targets=[];
 for(let index=0;index<source.length;index++){
  const w=weights[index],adjacent=plan.neighbors[index];
  const protectsBend=kind==='smooth'&&(angleLimit===null?(!roundEdges&&plan.rails[index].length>0):plan.bendCosines[index]+1e-9<angleLimit);
  if(!(w>.025)||plan.fixed.has(index)||pins?.has(index)||protectsBend||adjacent.length<3||plan.incident[index].length<3)continue;
  targets.push({index,w});
 }
 targets.sort((a,b)=>b.w-a.w);
 let changed=false;
 for(const {index,w} of targets.slice(0,128)){
  const faces=plan.incident[index],delta=refinementDelta(mesh,plan,source,index,{kind,strength,view,weight:w});
  if(!delta)continue;
  const old=mesh.vertices[index].clone(),trial=old.clone().add(delta);
  const valid=faces.every(fi=>{
   const face=mesh.faces[fi],points=face.map(j=>mesh.vertices[j]);
   for(let i=1;i+1<points.length;i++){
    const ids=[0,i,i+1],before=ids.map(j=>points[j]),after=ids.map(j=>face[j]===index?trial:points[j]);
    const oldNormal=triangle(...before),newNormal=triangle(...after),scale=oldNormal.length();
    if(scale<1e-10||newNormal.dot(oldNormal)<scale*scale*.25)return false;
   }
   return true;
  });
  if(valid){mesh.vertices[index].copy(trial);changed=true;}
 }
 return changed;
}

// Global pass: all candidates read the same starting positions, then a
// single triangle audit checks the combined result. No Pencil/view/dab caps.
export function refineWholeMeshPass(mesh,kind,strength){
 if(!(strength>0))return mesh;
 // The pass never mutates its input. Cache its raw fan-triangle normals
 // once, retaining the original ordered summation for exact Float64 parity.
 // Do not persist the cache across a pass, brush dab, or scene change.
 if(!mesh?.vertices?.length||mesh.vertices.length>MAX_VERTICES||!mesh?.faces?.length||mesh.faces.length>8000)return mesh;
 const source=mesh.vertices;
 const triangleCache=mesh.faces.length>=2048&&mesh.faces.reduce((n,f)=>n+f.length,0)<=32000?mesh.faces.map(face=>{const triangles=[];for(let i=1;i+1<face.length;i++)triangles.push(triangle(source[face[0]],source[face[i]],source[face[i+1]]));return triangles;}):null;
 const plan=createRefineBrushPlan(mesh,triangleCache);
 if(!plan)return mesh;
 const deltas=source.map((p,i)=>plan.fixed.has(i)||plan.neighbors[i].length<3||plan.incident[i].length<3
   ?null:refinementDelta(mesh,plan,source,i,{kind,strength,triangleCache}));
 if(!deltas.some(Boolean))return mesh;
 let scale=1;
 for(let attempt=0;attempt<6;attempt++,scale*=.5){
  const positions=source.map((p,i)=>deltas[i]?p.clone().addScaledVector(deltas[i],scale):p);
  const valid=mesh.faces.every((face,fi)=>{
   if(!face.some(i=>deltas[i]))return true;
   for(let i=1;i+1<face.length;i++){
    const [a,b,c]=[face[0],face[i],face[i+1]],before=triangleCache?triangleCache[fi][i-1]:triangle(source[a],source[b],source[c]);
    if(before.lengthSq()<1e-20||triangle(positions[a],positions[b],positions[c]).dot(before)<before.lengthSq()*.25)return false;
   }
   return true;
  });
  if(!valid)continue;
  const out=mesh.clone();positions.forEach((p,i)=>out.vertices[i].copy(p));return out;
 }
 return mesh;
}
