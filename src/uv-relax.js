import {measureUVOverlap} from './uv-overlap-metric.js?v=0.36.18.1492';

const cross=(a,b,c)=>(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);
const edgeKey=(a,b)=>a<b?`${a}:${b}`:`${b}:${a}`;
const fail=reason=>({reason});

// Fixed-boundary chart redistribution. Index by both mesh vertex and exact UV
// position so distinct seam copies are never welded together by this tool.
export function planUVRelax(mesh,payload,report,island){
 const source=payload?.uvCorners;
 if(report?.state!=='ready'||report.mappedFaces!==report.faces||!report.edgeOwners||report.nonManifoldEdges||!source?.length||source.length>512||report.outsideCorners)return fail('Relax needs a complete, manifold UV layout in tile 0–1 (up to 512 faces).');
 const faces=report.faceIslands.flatMap((id,fi)=>id===island?[fi]:[]);
 if(!faces.length||faces.some(fi=>source[fi].length>4))return fail('Select an island made of triangles or quads.');
 const overlap=measureUVOverlap(payload,report,{pairLimit:24000});
 if(overlap?.state!=='ready'||overlap.faces)return fail('Relax needs a layout without overlapping faces.');
 const keys=new Map(),nodes=[],charts=new Map();
 for(const fi of faces){
  const ids=mesh.faces[fi].map((vertex,j)=>{
   const p=source[fi][j],key=`${vertex}:${p[0]}:${p[1]}`;
   if(!keys.has(key)){keys.set(key,nodes.length);nodes.push({p,vertex,neighbours:new Set(),rim:false});}
   return keys.get(key);
  });
  charts.set(fi,ids);
 }
 for(const [fi,ids] of charts)for(let j=0;j<ids.length;j++){
  const k=(j+1)%ids.length,a=ids[j],b=ids[k];
  nodes[a].neighbours.add(b);nodes[b].neighbours.add(a);
  const owners=report.edgeOwners.get(edgeKey(mesh.faces[fi][j],mesh.faces[fi][k]));
  const other=owners?.find(o=>o.fi!==fi),adjacent=other&&charts.get(other.fi);
  if(!adjacent||adjacent[other.i]!==b||adjacent[(other.i+1)%adjacent.length]!==a)nodes[a].rim=nodes[b].rim=true;
 }
 const originals=nodes.map(n=>n.p);
 const sign=Math.sign(cross(...charts.get(faces[0]).slice(0,3).map(i=>originals[i])));
 function oriented(points){
  for(const ids of charts.values())for(let j=0;j<ids.length;j++){
   const p=[0,1,2].map(k=>points[ids[(j+k)%ids.length]]);
   if(!(sign*cross(...p)>1e-12)||!(sign*cross(...p.map(v=>v.map(Math.fround)))>1e-12))return false;
  }
  return true;
 }
 if(!sign||!oriented(originals))return fail('Relax needs consistently oriented, non-collapsed triangles or convex quads.');
 if(!nodes.some(n=>n.rim)||!nodes.some(n=>!n.rim))return fail('This island has no movable interior UV points.');
 function validate(dest,operation){
  if(!oriented(dest))return fail(operation==='Relax'?'This strength would fold a UV face. Try a lower strength.':'Tweak would fold a UV face. Try a smaller adjustment.');
  if(operation==='Tweak'){
   // Guard against almost collapsed faces even if their winding is retained.
   for(const ids of charts.values())for(let j=0;j<ids.length;j++){
    const ids3=[0,1,2].map(k=>ids[(j+k)%ids.length]);
    if(Math.abs(cross(...ids3.map(i=>dest[i])))<Math.abs(cross(...ids3.map(i=>originals[i])))*.10)return fail('Tweak would pinch a UV face. Try a smaller adjustment.');
   }
  }
  if(!dest.some((p,i)=>p.some((v,k)=>Math.abs(v-originals[i][k])>1e-10)))return {changed:false};
  if(dest.some(p=>p.some(v=>v<0||v>1)))return fail(operation+' would leave tile 0–1.');
  const uvCorners=source.map((face,fi)=>charts.has(fi)?charts.get(fi).map(i=>dest[i]):face);
  const check=measureUVOverlap({...payload,uvCorners},report,{pairLimit:24000});
  if(check?.state!=='ready'||check.faces)return fail(operation==='Relax'?'This strength cannot be verified free of overlap. Try a lower strength.':'Tweak cannot be verified free of overlap. Try a smaller adjustment.');
  return {changed:true,uvCorners,points:dest};
 }
 const validPins=pins=>Array.isArray(pins)&&pins.length<=nodes.length&&!pins.some(i=>!Number.isInteger(i)||!nodes[i]||nodes[i].rim);
 return {
  faces,
  points:nodes.map(({p,rim,vertex})=>({p,rim,vertex})),
  sample(amount,pins=[]){
   if(!Number.isFinite(amount)||amount<0||amount>1||!validPins(pins))return fail('Choose a valid Relax strength and interior pins.');
   const fixed=new Set(pins);let target=originals;
   for(let pass=0;pass<8;pass++)target=nodes.map(({rim,neighbours},i)=>{
    if(rim||fixed.has(i))return originals[i];
    let u=0,v=0;for(const j of neighbours){u+=target[j][0];v+=target[j][1];}
    return [(target[i][0]+u/neighbours.size)/2,(target[i][1]+v/neighbours.size)/2];
   });
   const dest=originals.map((p,i)=>p.map((v,k)=>v+(target[i][k]-v)*amount));
   return validate(dest,'Relax');
  },
  // Connected UV-node graph, never across a UV seam or a pinned/rim node.
  // The radius is a topological brush size (edge rings), not a physical unit.
  tweak({seed,u,v,radius,pins=[]}={}){
   if(!Number.isInteger(seed)||!nodes[seed]||nodes[seed].rim||!Number.isFinite(u)||!Number.isFinite(v)||!Number.isInteger(radius)||radius<1||radius>6||!validPins(pins)||pins.includes(seed))return fail('Choose a movable interior UV point and valid brush radius.');
   const fixed=new Set(pins),dist=new Map([[seed,0]]),queue=[seed];
   for(let q=0;q<queue.length;q++){
    const i=queue[q],d=dist.get(i)+1;if(d>=radius)continue;
    for(const j of nodes[i].neighbours)if(!dist.has(j)&&!nodes[j].rim&&!fixed.has(j)){dist.set(j,d);queue.push(j);}
   }
   const weights=nodes.map((_,i)=>{
    if(!dist.has(i))return 0;const t=1-dist.get(i)/radius;return t*t*(3-2*t);
   });
   const dest=originals.map((p,i)=>weights[i]?[p[0]+u*weights[i],p[1]+v*weights[i]]:p);
   const result=validate(dest,'Tweak');return result.changed?{...result,weights}:result;
  }
 };
}
