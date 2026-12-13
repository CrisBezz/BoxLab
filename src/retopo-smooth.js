// Quad-shape brush, not topology editing or free-space Laplacian smoothing.
// Retopo supplies its visible-reference picker and existing face guards.
export function createRetopoBrushTopology(mesh){
  if(mesh.faces.length>20000||mesh.vertices.length>24000)return null;
  const fans=mesh.vertices.map(()=>[]),neighbors=mesh.vertices.map(()=>new Set()),boundary=mesh.vertices.map(()=>[]),fixed=new Set();
  mesh.faces.forEach((face,i)=>face.forEach(index=>fans[index].push(i)));
  for(const {a,b,faces} of mesh.edges()){
    if(faces.length===1){boundary[a].push(b);boundary[b].push(a);}
    if(faces.length===0||faces.length>2||mesh.creases.get(mesh.edgeKey(a,b))>0){
      fixed.add(a);fixed.add(b);
    }
    neighbors[a].add(b);neighbors[b].add(a);
  }
  const interior=[],rim=[];
  fans.forEach((faces,index)=>{
    if(fixed.has(index))return;
    const ring=boundary[index],valence=neighbors[index].size;
    if(!ring.length&&faces.length===4&&valence===4&&faces.every(i=>mesh.faces[i].length===4)){
      interior.push({index,faces,neighbors:[...neighbors[index]]});
    }
    if(ring.length===2&&faces.length>=2&&valence===faces.length+1){
      rim.push({index,faces,neighbors:ring});
    }
  });
  return {interior,rim};
}
export function createRetopoSmooth(mesh){return createRetopoBrushTopology(mesh)?.interior??null;}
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

// Both brushes can fair a bent rim as well as their own interior edit.
// Move across, not along, the boundary chord: Relax already evens spacing,
// and a perfectly straight rim should not drift toward the patch centre.
export function fairRetopoBoundary(mesh,rim,{origin,weight,reference,project,valid,strength=.5,limit=12}){
  const targets=rim.map(fan=>({fan,w:weight(fan.index,mesh.vertices[fan.index],true)}))
    .filter(({w})=>w>.015).sort((a,b)=>b.w-a.w).slice(0,limit);
  let changed=false;
  for(const {fan,w} of targets){
    const vertex=mesh.vertices[fan.index],a=mesh.vertices[fan.neighbors[0]],b=mesh.vertices[fan.neighbors[1]];
    const scale=Math.min(vertex.distanceTo(a),vertex.distanceTo(b));
    if(!(scale>1e-8))continue;
    const hit=reference(vertex);
    if(!hit)continue;
    const n=hit.normal,l=tangent(a.clone().sub(vertex),n),r=tangent(b.clone().sub(vertex),n);
    // Preserve real corners; the threshold still allows visibly bowed rims.
    if(l.lengthSq()<scale*scale*.02||r.lengthSq()<scale*scale*.02||l.normalize().dot(r.normalize())>-.54)continue;
    const chord=tangent(b.clone().sub(a),n).normalize();
    const midpoint=a.clone().lerp(b,.5),toward=tangent(midpoint.clone().sub(vertex),n);
    toward.addScaledVector(chord,-toward.dot(chord));
    const bow=toward.length();
    if(bow<scale*.012)continue;
    toward.multiplyScalar(1/bow);
    const old=vertex.clone(),start=origin[fan.index];
    const step=Math.min(bow,scale*.24)*strength*w;
    for(const amount of [1,.5,.25]){
      const next=project(old.clone().addScaledVector(toward,step*amount),hit);
      if(!next||next.shell!==hit.shell||next.normal.dot(n)<.72||old.distanceTo(next.point)>scale*.26)continue;
      // Prevent repeated dabs in one stroke from eating a rounded outline.
      if(!start||Math.abs(next.point.clone().sub(start).dot(toward))>scale*.38||
        Math.abs(midpoint.clone().sub(next.point).dot(toward))>=bow-1e-7)continue;
      vertex.copy(next.point);
      if(valid(fan.faces)){changed=true;break;}
      vertex.copy(old);
    }
  }
  return changed;
}
