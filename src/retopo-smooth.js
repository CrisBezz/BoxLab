// Quad-shape brush, not topology editing or free-space Laplacian smoothing.
// Retopo supplies its visible-reference picker and existing face guards.
export function createRetopoSmooth(mesh){
  if(mesh.faces.length>20000||mesh.vertices.length>24000)return null;
  const fans=mesh.vertices.map(()=>[]),neighbors=mesh.vertices.map(()=>new Set()),fixed=new Set();
  mesh.faces.forEach((face,i)=>face.forEach(index=>fans[index].push(i)));
  for(const {a,b,faces} of mesh.edges()){
    if(faces.length!==2||mesh.creases.get(mesh.edgeKey(a,b))>0){
      fixed.add(a);fixed.add(b);
    }
    neighbors[a].add(b);neighbors[b].add(a);
  }
  return fans.flatMap((faces,index)=>!fixed.has(index)&&faces.length===4&&neighbors[index].size===4&&
    faces.every(i=>mesh.faces[i].length===4)?[{index,faces,neighbors:[...neighbors[index]]}]:[]);
}
function tangent(v,n){return v.addScaledVector(n,-v.dot(n));}
function shape(mesh,fan,p,n){
  let score=0;
  for(const i of fan.faces){
    const face=mesh.faces[i],points=face.map(j=>j===fan.index?p:mesh.vertices[j]);
    const edges=points.map((v,j)=>tangent(points[(j+1)%4].clone().sub(v),n));
    const lengths=edges.map(v=>v.length());
    const scale=Math.max(...lengths);
    if(!(scale>1e-10)||lengths.some(v=>v<scale*.02))return Infinity;
    for(let j=0;j<4;j++){
      const k=(j+1)%4,opposite=(j+2)%4;
      if(edges[j].clone().cross(edges[k]).dot(n)<=scale*scale*.0005)return Infinity;
      const cosine=edges[j].dot(edges[k])/(lengths[j]*lengths[k]);
      const aspect=Math.log(lengths[j]/lengths[k]);
      const imbalance=Math.log(lengths[j]/lengths[opposite]);
      score+=cosine*cosine+.22*aspect*aspect+.15*imbalance*imbalance;
    }
  }
  return score;
}
export function smoothRetopoDab(mesh,fans,{weight,reference,project,valid,strength=.5,limit=16}){
  const targets=fans.map(fan=>({fan,w:weight(fan.index,mesh.vertices[fan.index])}))
    .filter(({w})=>w>.015).sort((a,b)=>b.w-a.w).slice(0,limit);
  let changed=false;
  for(const {fan,w} of targets){
    const vertex=mesh.vertices[fan.index],hit=reference(vertex);
    if(!hit)continue;
    const n=hit.normal;
    const scale=Math.min(...fan.neighbors.map(index=>vertex.distanceTo(mesh.vertices[index])));
    const old=vertex.clone(),score=shape(mesh,fan,old,n);
    if(!(scale>1e-8)||!Number.isFinite(score)||score<1e-9)continue;
    const u=tangent(mesh.vertices[fan.neighbors[0]].clone().sub(old),n).normalize();
    if(u.lengthSq()<.5)continue;
    const v=n.clone().cross(u),delta=.02*scale;
    const slope=axis=>(shape(mesh,fan,old.clone().addScaledVector(axis,delta),n)-
      shape(mesh,fan,old.clone().addScaledVector(axis,-delta),n))*.5;
    const du=slope(u),dv=slope(v),magnitude=Math.hypot(du,dv);
    if(!Number.isFinite(magnitude)||magnitude<1e-8)continue;
    const direction=u.multiplyScalar(-du/magnitude).addScaledVector(v,-dv/magnitude);
    for(const fraction of [.24,.12,.06]){
      const guess=old.clone().addScaledVector(direction,scale*fraction*strength*w),next=project(guess,hit);
      if(!next||next.shell!==hit.shell||next.normal.dot(n)<.65||old.distanceTo(next.point)>scale*.3||
        !(shape(mesh,fan,next.point,n)<score-1e-8))continue;
      vertex.copy(next.point);
      if(valid(fan.faces)){changed=true;break;}
      vertex.copy(old);
    }
  }
  return changed;
}
