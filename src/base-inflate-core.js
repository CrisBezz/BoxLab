export const INFLATE_LIMIT=20;
const AXES=['x','y','z'];
const EPS=1e-8, TOL=1e-6;

// Offset supporting planes, not vertex averages. This preserves flat faces
// and sharp corners on a bounded, single convex shell.
export function inflateBase(mesh,percent){
 if(!Number.isFinite(percent)||Math.abs(percent)>INFLATE_LIMIT)
  throw Error('Choose an amount from −20% to +20%.');
 const vertices=mesh?.vertices,faces=mesh?.faces;
 if(!vertices||!faces||vertices.length<4||faces.length<4)
  throw Error('Inflate needs a closed convex solid.');
 if(vertices.length>1024||faces.length>512)
  throw Error('Inflate supports up to 1,024 vertices and 512 faces.');
 const lo=[Infinity,Infinity,Infinity],hi=[-Infinity,-Infinity,-Infinity];
 for(const v of vertices)for(const [i,k] of AXES.entries()){
  if(!Number.isFinite(v[k]))throw Error('The mesh has invalid coordinates.');
  lo[i]=Math.min(lo[i],v[k]);hi[i]=Math.max(hi[i],v[k]);
 }
 const spans=hi.map((v,i)=>v-lo[i]),scale=Math.max(...spans),width=Math.min(...spans);
 if(!Number.isFinite(scale)||width<1e-8||width/scale<TOL)
  throw Error('Inflate needs a solid with thickness on all three axes.');
 const origin=vertices[0].clone().set(...lo.map((v,i)=>v/2+hi[i]/2));
 const points=vertices.map(v=>v.clone().sub(origin).divideScalar(scale));
 const centre=origin.clone().set(0,0,0);
 for(const p of points)centre.add(p);
 centre.divideScalar(points.length);
 const incident=points.map(()=>[]),edges=new Map(),planes=[],links=faces.map(()=>[]);
 let winding=0;
 const area=(ids,ps)=>{
  const vector=origin.clone().set(0,0,0),a=ps[ids[0]];
  for(let k=1;k<ids.length-1;k++)vector.add(ps[ids[k]].clone().sub(a).cross(ps[ids[k+1]].clone().sub(a)));
  return vector;
 };
 for(const [f,ids] of faces.entries()){
  if(ids.length<3||new Set(ids).size!==ids.length||ids.some(i=>!Number.isInteger(i)||!points[i]))
   throw Error('The mesh has invalid face indices.');
  const n=area(ids,points),m=n.length();
  if(m<EPS)throw Error('Inflate needs faces with nonzero area.');
  n.divideScalar(m);
  let d=n.dot(points[ids[0]]),side=d-n.dot(centre);
  const sign=Math.sign(side);
  if(Math.abs(side)<EPS||(winding&&winding!==sign))
   throw Error('Inflate needs a closed convex solid with consistent face winding.');
  winding=sign;n.multiplyScalar(sign);d*=sign;
  if(ids.some(i=>Math.abs(n.dot(points[i])-d)>TOL))
   throw Error('Inflate needs planar faces. Bent or twisted faces may not qualify.');
  if(points.some(p=>n.dot(p)>d+TOL))
   throw Error('Inflate needs a convex solid with no inward dents or holes.');
  planes.push({n,d});
  for(let k=0;k<ids.length;k++){
   const a=ids[k],b=ids[(k+1)%ids.length],key=a<b?a+':'+b:b+':'+a;
   incident[a].push(n);
   const e=edges.get(key);
   if(!e)edges.set(key,{a,b,f,paired:false});
   else {
    if(e.paired||a!==e.b||b!==e.a)throw Error('Inflate needs a closed, consistently wound shell.');
    e.paired=true;links[e.f].push(f);links[f].push(e.f);
   }
  }
 }
 const seen=new Set([0]),queue=[0];
 for(let i=0;i<queue.length;i++)for(const n of links[queue[i]])if(!seen.has(n)){seen.add(n);queue.push(n);}
 if(seen.size!==faces.length||[...edges.values()].some(e=>!e.paired)||incident.some(list=>!list.length))
  throw Error('Inflate needs a single closed shell with no loose geometry.');
 const offset=width/scale*percent/100;
 if(offset===0)return {mesh:mesh.clone(),distance:0};
 const next=points.map((p,i)=>{
  const delta=origin.clone().set(0,0,0),basis=[];
  for(const n of incident[i]){
   const r=n.clone();
   for(const b of basis)r.addScaledVector(b,-r.dot(b));
   const norm=r.length();
   if(norm<EPS||basis.length===3)continue;
   r.divideScalar(norm);basis.push(r);
   delta.addScaledVector(r,(offset-n.dot(delta))/norm);
  }
  if(incident[i].some(n=>Math.abs(n.dot(delta)-offset)>TOL))
   throw Error('These corners cannot offset evenly while keeping their faces flat.');
  return p.clone().add(delta);
 });
 if(planes.some(({n,d})=>next.some(p=>!Number.isFinite(n.dot(p))||n.dot(p)>d+offset+TOL))||
    [...edges.values()].some(({a,b})=>next[b].clone().sub(next[a]).dot(points[b].clone().sub(points[a]))<=EPS*EPS)||
    faces.some((ids,i)=>winding*area(ids,next).dot(planes[i].n)<=EPS))
  throw Error('This amount would collapse or reverse part of the mesh. Reduce it.');
 const result=mesh.clone();
 for(const [i,v] of result.vertices.entries()){
  v.copy(next[i]).multiplyScalar(scale).add(origin);
  if(AXES.some(k=>!Number.isFinite(Math.fround(v[k]))))throw Error('The inflated mesh exceeds the viewport range.');
 }
 return {mesh:result,distance:percent*width/100};
}
