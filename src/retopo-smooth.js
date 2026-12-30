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

// Redistribute a traced open rim along its original authored 3D polyline.
// Endpoints, significant corners and user anchors partition the path. No
// topology is replaced; project/validate are the existing Retopo owners.
export function spaceRetopoRim(mesh,path,{locked,reference,project,valid}){
  if(path.length<3||path.length>17||new Set(path).size!==path.length)return null;
  const topology=createRetopoBrushTopology(mesh);
  if(!topology)return null;
  const rim=new Set(topology.rim.map(f=>f.index));
  const original=path.map(i=>mesh.vertices[i]),hits=original.map(reference);
  if(hits.some(h=>!h||h.shell!==hits[0].shell))return null;
  const anchors=[0];
  for(let i=1;i<path.length-1;i++){
    const a=original[i-1].clone().sub(original[i]).normalize(),b=original[i+1].clone().sub(original[i]).normalize();
    if(locked(path[i])||!rim.has(path[i])||a.dot(b)>-.54)anchors.push(i);
  }
  anchors.push(path.length-1);
  const candidate=mesh.clone(),changed=new Set();
  const spread=lengths=>{const mean=lengths.reduce((s,v)=>s+v,0)/lengths.length;return lengths.reduce((s,v)=>s+(v/mean-1)**2,0);};
  for(let k=1;k<anchors.length;k++){
    const a=anchors[k-1],b=anchors[k];if(b-a<2)continue;
    const lengths=[0];for(let i=a+1;i<=b;i++)lengths.push(lengths.at(-1)+original[i].distanceTo(original[i-1]));
    const total=lengths.at(-1),step=total/(b-a);if(!(step>1e-8)||lengths.some((v,i)=>i&&v-lengths[i-1]<1e-8))return null;
    const prior=spread(lengths.slice(1).map((v,i)=>v-lengths[i]));let advanced=false;
    if(prior<1e-7)continue;
    for(let i=a+1;i<b;i++){
      const target=step*(i-a);let j=1;while(lengths[j]<target)j++;
      const guess=original[a+j-1].clone().lerp(original[a+j],(target-lengths[j-1])/(lengths[j]-lengths[j-1]));
      const next=project(guess,hits[i],path[i]);
      if(!next||next.shell!==hits[i].shell||next.normal.dot(hits[i].normal)<.65||guess.distanceTo(next.point)>step*.2)return null;
      candidate.vertices[path[i]].copy(next.point);if(original[i].distanceToSquared(next.point)>1e-16){changed.add(path[i]);advanced=true;}
    }
    const after=[];for(let i=a+1;i<=b;i++)after.push(candidate.vertices[path[i]].distanceTo(candidate.vertices[path[i-1]]));
    if(after.some(v=>v<step*.2)||advanced&&!(spread(after)<prior-1e-8))return null;
  }
  if(!changed.size)return null;
  const affected=[];mesh.faces.forEach((f,i)=>{if(f.some(v=>changed.has(v)))affected.push(i);});
  if(!valid(candidate,affected))return null;
  return {mesh:candidate,changed};
}
