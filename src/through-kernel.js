// Through v0.36.18.242: cavity-aware ordered Through targets. No UI or mesh prototype hooks.
import * as THREE from 'three';
import './topology-foundation.js?v=0.36.16.0';
const V = THREE.Vector3;
const topology = () => globalThis.__boxlabTopology;
const fail = reason => { throw new Error(reason); };
const center = p => p.reduce((s,v)=>s.add(v),new V()).multiplyScalar(1/p.length);
function areaVector(p) { const n=new V(),o=p[0]; for(let i=1;i<p.length-1;i++) n.add(new V().crossVectors(p[i].clone().sub(o),p[i+1].clone().sub(o))); return n.multiplyScalar(.5); }
function clean(p,eps) { const out=[]; for(const v of p) if(!out.length||v.distanceTo(out.at(-1))>eps)out.push(v); if(out.length>1&&out[0].distanceTo(out.at(-1))<=eps)out.pop(); return out.length>=3&&areaVector(out).length()>eps*eps?out:[]; }
function plane(n,p) { return {n:n.clone(),w:n.dot(p)}; }
function split(poly,pl,eps) {
  const d=poly.map(p=>pl.n.dot(p)-pl.w);
  if(d.every(x=>x<=eps))return [poly,[]];
  if(d.every(x=>x>=-eps))return [[],poly];
  const a=[],b=[];
  for(let i=0;i<poly.length;i++) {const j=(i+1)%poly.length,p=poly[i],q=poly[j]; if(d[i]<=eps)a.push(p); if(d[i]>=-eps)b.push(p); if((d[i]>eps&&d[j]<-eps)||(d[i]<-eps&&d[j]>eps)){const x=p.clone().lerp(q,d[i]/(d[i]-d[j]));a.push(x);b.push(x);}}
  return [clean(a,eps),clean(b,eps)];
}
function subtract(poly,planes,eps) {let inside=poly;const outside=[];for(const pl of planes){if(!inside.length)break;const [a,b]=split(inside,pl,eps);if(b.length)outside.push(b);inside=a;}return {outside,inside};}
function triangles(poly,eps) {
  const n=areaVector(poly);if(n.length()<=eps*eps)fail('zero-area-input-face');n.normalize();
  if(poly.some(p=>Math.abs(p.clone().sub(poly[0]).dot(n))>eps*4))fail('nonplanar-input-face');
  const u=poly[1].clone().sub(poly[0]).normalize(),v=new V().crossVectors(n,u),p2=poly.map(p=>{const d=p.clone().sub(poly[0]);return new THREE.Vector2(d.dot(u),d.dot(v));});
  const ts=THREE.ShapeUtils.triangulateShape(p2,[]).map(t=>t.map(i=>poly[i]));
  if(!ts.length||Math.abs(ts.reduce((s,t)=>s+areaVector(t).length(),0)-areaVector(poly).length())>eps*poly.length*10)fail('invalid-face-triangulation');
  return ts;
}
// Rounded Bevel end caps can be warped n-gons. The displayed surface uses a
// first-vertex fan; use that exact surface privately for solid classification.
// Planar faces retain Earcut and polygon-preserving clipping. Selected source
// faces still require planarity so their extrusion has one unambiguous normal.
function surfaceTriangles(poly,eps) {
  const n=areaVector(poly);
  if(n.length()<=eps*eps)fail('zero-area-input-face');
  n.normalize();
  const warped=poly.some(p=>Math.abs(p.clone().sub(poly[0]).dot(n))>eps*4);
  if(!warped)return {warped:false,parts:triangles(poly,eps)};
  const parts=[];
  for(let i=1;i<poly.length-1;i++){
    const triangle=[poly[0],poly[i],poly[i+1]];
    if(areaVector(triangle).length()>eps*eps)parts.push(triangle);
  }
  if(!parts.length)fail('zero-area-input-face');
  return {warped:true,parts};
}
// Classification planes may partition one cutter wall/cap. Rejoin adjacent
// accepted pieces along a complete reversed edge; retain separate pieces when
// their union would repeat a vertex (holes or ambiguous boundaries).
function mergeBoundaryParts(parts,eps){
  // Keep bounded coalescing optional on densely intersected walls.
  if(parts.length>256)return parts;
  parts=parts.map(p=>[...p]);
  for(let changed=true;changed;){
    changed=false;
    outer:for(let a=0;a<parts.length;a++)for(let b=a+1;b<parts.length;b++){
      const A=parts[a],B=parts[b];
      for(let i=0;i<A.length;i++)for(let j=0;j<B.length;j++){
        if(A[i].distanceTo(B[(j+1)%B.length])>eps||A[(i+1)%A.length].distanceTo(B[j])>eps)continue;
        const rotate=(p,k)=>p.slice(k).concat(p.slice(0,k));
        const merged=rotate(A,(i+1)%A.length).concat(rotate(B,(j+1)%B.length).slice(1,-1));
        if(merged.some((p,k)=>merged.slice(k+1).some(q=>p.distanceTo(q)<=eps)))continue;
        const expected=areaVector(A).add(areaVector(B)),actual=areaVector(merged);
        if(actual.length()<=eps*eps||actual.distanceTo(expected)>eps*eps*32)continue;
        parts[a]=merged;parts.splice(b,1);changed=true;break outer;
      }
    }
  }
  return parts;
}
// Classification planes can subdivide opposite sides of the same seam differently.
// Conform the private pieces before cancelling internal edges. Only a single,
// unambiguous convex boundary per connected component is coalesced; holes, branches
// and concave unions retain the established conservative piece merger.
function coalesceBoundaryParts(parts,eps){
  if(parts.length<2)return parts;
  // Use the cutter's existing 10,000-piece generation limit. The old 256-piece
  // shortcut published hundreds of artificial cells even for one rectangular
  // wall. Spatial lookup keeps dense private seam conformance bounded in practice.
  const points=[],buckets=new Map(),cell=p=>[p.x,p.y,p.z].map(v=>Math.floor(v/eps));
  const id=p=>{
    const c=cell(p);let found=Infinity;
    for(let x=-1;x<=1;x++)for(let y=-1;y<=1;y++)for(let z=-1;z<=1;z++){
      for(const i of buckets.get(`${c[0]+x}:${c[1]+y}:${c[2]+z}`)||[])if(i<found&&p.distanceTo(points[i])<=eps)found=i;
    }
    if(found!==Infinity)return found;
    const i=points.length,key=c.join(':');points.push(p);if(!buckets.has(key))buckets.set(key,[]);buckets.get(key).push(i);return i;
  };
  const faces=parts.map(p=>p.map(id));
  const axes=['x','y','z'],ordered=axes.map(axis=>points.map((p,k)=>({k,value:p[axis]})).sort((a,b)=>a.value-b.value));
  const lower=(items,value)=>{let a=0,b=items.length;while(a<b){const mid=(a+b)>>>1;if(items[mid].value<value)a=mid+1;else b=mid;}return a;};
  const conform=faces.map(f=>f.flatMap((a,i)=>{
    const b=f[(i+1)%f.length],ab=points[b].clone().sub(points[a]),length=ab.length(),entries=[];
    if(length<=eps)return[a];
    const axis=axes.reduce((best,key)=>Math.abs(ab[key])>Math.abs(ab[best])?key:best,'x'),items=ordered[axes.indexOf(axis)],end=Math.max(points[a][axis],points[b][axis])+eps;
    for(let j=lower(items,Math.min(points[a][axis],points[b][axis])-eps);j<items.length&&items[j].value<=end;j++){
      const k=items[j].k,p=points[k];if(k===a||k===b)continue;const t=p.clone().sub(points[a]).dot(ab)/(length*length);
      if(t>eps/length&&t<1-eps/length&&points[a].clone().addScaledVector(ab,t).distanceTo(p)<=eps)entries.push({k,t});
    }
    entries.sort((x,y)=>x.t-y.t);return[a,...entries.map(e=>e.k)];
  }));
  const uses=new Map(),parent=conform.map((_,i)=>i),find=i=>{let root=i;while(parent[root]!==root)root=parent[root];while(parent[i]!==i){const next=parent[i];parent[i]=root;i=next;}return root;};
  conform.forEach((f,fi)=>f.forEach((a,i)=>{const b=f[(i+1)%f.length],key=a<b?`${a}:${b}`:`${b}:${a}`;
    if(!uses.has(key))uses.set(key,[]);uses.get(key).push({a,b,fi});}));
  for(const owners of uses.values())if(owners.length===2&&owners[0].a===owners[1].b&&owners[0].b===owners[1].a)parent[find(owners[1].fi)]=find(owners[0].fi);
  const components=new Map();conform.forEach((_,i)=>{const key=find(i);if(!components.has(key))components.set(key,[]);components.get(key).push(i);});
  const out=[];
  for(const ids of components.values()){
    const originals=ids.map(i=>parts[i]),edges=[],members=new Set(ids);let ambiguous=false;
    for(const owners of uses.values()){
      const own=owners.filter(o=>members.has(o.fi));if(!own.length)continue;
      if(own.length===2&&own[0].a===own[1].b&&own[0].b===own[1].a)continue;
      if(own.length!==1){ambiguous=true;break;}edges.push(own[0]);
    }
    const next=new Map(),incoming=new Set();
    for(const {a,b} of edges){if(next.has(a)||incoming.has(b)){ambiguous=true;break;}next.set(a,b);incoming.add(b);}
    const loop=[];let current=edges[0]?.a;
    if(!ambiguous)while(current!==undefined&&!loop.includes(current)){loop.push(current);current=next.get(current);}
    if(ambiguous||current!==loop[0]||loop.length!==edges.length){out.push(...mergeBoundaryParts(originals,eps));continue;}
    let polygon=loop.map(i=>points[i]);
    // Discard only straight-line partition vertices; assemble restores any that
    // are needed by neighbouring output faces as canonical seam vertices.
    polygon=polygon.filter((p,i)=>{const a=polygon[(i+polygon.length-1)%polygon.length],b=polygon[(i+1)%polygon.length],ab=b.clone().sub(a),length=ab.length();
      if(length<=eps)return true;const t=p.clone().sub(a).dot(ab)/(length*length);return t<=0||t>=1||a.clone().addScaledVector(ab,t).distanceTo(p)>eps;});
    const normal=areaVector(polygon).normalize(),expected=originals.reduce((n,p)=>n.add(areaVector(p)),new V());
    const convex=polygon.length>=3&&polygon.every((a,i)=>{const side=new V().crossVectors(polygon[(i+1)%polygon.length].clone().sub(a),normal);return polygon.every(p=>side.dot(p.clone().sub(a))<=eps*side.length());});
    if(!convex||areaVector(polygon).distanceTo(expected)>eps*eps*32)out.push(...mergeBoundaryParts(originals,eps));
    else out.push(polygon);
  }
  return out;
}
// Winding number is independent of ray direction and triangle edge ownership.
function insideSolid(p,ts) {let sum=0;for(const t of ts){const [a,b,c]=t.map(v=>v.clone().sub(p)),la=a.length(),lb=b.length(),lc=c.length();sum+=2*Math.atan2(a.dot(new V().crossVectors(b,c)),la*lb*lc+a.dot(b)*lc+b.dot(c)*la+c.dot(a)*lb);}return Math.abs(sum)>2*Math.PI;}
function edgeUses(m){const uses=new Map();m.faces.forEach((f,fi)=>f.forEach((a,i)=>{const b=f[(i+1)%f.length],k=topology().edgeKey(a,b);if(!uses.has(k))uses.set(k,[]);uses.get(k).push({a,b,fi});}));return uses;}
export function validateThrough(m,eps=1e-7) {
  const base=topology().validateTopology(m,{allowBoundary:false});if(!base.ok)return {ok:false,reason:'invalid-edge-or-face-topology',details:base};
  for(const [k,owners] of edgeUses(m))if(owners.length!==2||owners[0].a!==owners[1].b)return{ok:false,reason:'inconsistent-edge-winding',edge:k};
  for(const f of m.faces){if(new Set(f).size!==f.length||f.some(id=>!m.vertices[id]||![m.vertices[id].x,m.vertices[id].y,m.vertices[id].z].every(Number.isFinite)))return{ok:false,reason:'invalid-face-vertices'};if(areaVector(f.map(id=>m.vertices[id])).length()<=eps*eps)return{ok:false,reason:'zero-area-face'};}
  // A closed edge manifold can still contain a bow-tie vertex. Its incident
  // face fan must be one connected cycle.
  const uses=edgeUses(m),incident=new Map();
  m.faces.forEach((f,fi)=>f.forEach(v=>{if(!incident.has(v))incident.set(v,new Set());incident.get(v).add(fi);}));
  // Index edge uses once, in original order. The per-vertex validation below
  // remains identical; no adjacency is retained across edits or history restores.
  const incidentEdges=new Map([...incident.keys()].map(v=>[v,[]]));
  for(const owners of uses.values())for(const v of [owners[0].a,owners[0].b])incidentEdges.get(v).push(owners);
  for(const [v,faces] of incident){const adjacency=new Map([...faces].map(fi=>[fi,[]]));for(const owners of incidentEdges.get(v)){const [a,b]=owners;adjacency.get(a.fi).push(b.fi);adjacency.get(b.fi).push(a.fi);}const seen=new Set(),stack=[faces.values().next().value];while(stack.length){const fi=stack.pop();if(seen.has(fi))continue;seen.add(fi);stack.push(...adjacency.get(fi).filter(x=>!seen.has(x)));}if(seen.size!==faces.size)return{ok:false,reason:'nonmanifold-vertex-fan',vertex:v};}
  return {ok:true};
}
function context(m,fi) {
  if(!Number.isInteger(fi)||!m.faces[fi])fail('single-source-face-required');
  const box=new THREE.Box3().setFromPoints(m.vertices),scale=box.getSize(new V()).length(),eps=Math.max(scale*5e-7,1e-10);
  const valid=validateThrough(m,eps);if(!valid.ok)fail('input-'+valid.reason);
  const source=m.faces[fi].map(id=>m.vertices[id]),n=areaVector(source).normalize(),dir=n.clone().negate();
  triangles(source,eps); // A selected source still needs one planar sweep normal.
  const surfaces=m.faces.map(f=>surfaceTriangles(f.map(id=>m.vertices[id]),eps));
  const ts=surfaces.flatMap((s,index)=>s.parts.map(p=>({p,index})));
  const sides=source.map((a,i)=>plane(new V().crossVectors(source[(i+1)%source.length].clone().sub(a),n).normalize(),a));
  if(source.some(p=>sides.some(pl=>pl.n.dot(p)-pl.w>eps)))fail('concave-source-not-supported');
  const start=plane(n,source[0]);
  const hits=[];
  for(const t of ts){if(t.index===fi)continue;let p=t.p;for(const pl of [...sides,start]){p=split(p,pl,eps)[0];if(!p.length)break;}if(!p.length)continue;
    const depths=p.map(v=>v.clone().sub(source[0]).dot(dir));
    if(areaVector(p).dot(dir)>eps*eps&&Math.max(...depths)>eps)hits.push({min:Math.max(eps,Math.min(...depths)),max:Math.max(...depths)});
  }
  if(!hits.length)fail('no-exit-shell');
  hits.sort((a,b)=>a.min-b.min);
  // v242: keep each distinct SOLID->VOID exit band as an ordered Through target.
  // Triangles belonging to the same physical shell are merged by overlapping depth range.
  const targets=[];
  for(const h of hits){
    const last=targets.at(-1);
    if(last&&h.min<=last.depth+eps*8){last.first=Math.min(last.first,h.min);last.depth=Math.max(last.depth,h.max);}
    else targets.push({first:h.min,depth:h.max});
  }
  const first=targets[0].first,endDepth=targets.at(-1).depth;
  return {source,n,dir,sides,start,eps,ts:ts.map(t=>t.p),first,depth:endDepth,targets,fi,multiExit:targets.length>1,warped:surfaces.some(s=>s.warped)};
}
export function planThrough(m,fi) {try {const c=context(m,fi);return {ok:true,sourceFaceIndex:fi,distance:-c.depth,firstDistance:-c.first,targets:c.targets.map(t=>({...t}))};}catch(e){return{ok:false,reason:e.message};}}
// Split every incident face together before replacing shell fragments. Generated seam
// vertices are then inserted in *all* output edges, including tunnel wall edges.
// Static broad phase for the final output-edge conformance pass. The actual
// projection/distance test remains authoritative; keep the original used order
// so equal-t seam entries retain exactly the same stable sort order.
function seamVertexCandidates(vertices,used,eps){
  const axes=['x','y','z'];
  if(!(eps>0)||!Number.isFinite(eps)||used.some(id=>axes.some(axis=>!Number.isFinite(vertices[id][axis]))))return ()=>used;
  const ordered=axes.map(axis=>used.map((id,rank)=>({id,rank,value:vertices[id][axis]})).sort((a,b)=>a.value-b.value));
  const bound=(items,value,upper=false)=>{let lo=0,hi=items.length;while(lo<hi){const mid=(lo+hi)>>>1;if(items[mid].value<value||(upper&&items[mid].value===value))lo=mid+1;else hi=mid;}return lo;};
  return (a,b)=>{
    // Expand beyond the exact distance tolerance, including coordinate-rounding
    // headroom. This index only rejects clearly distant candidates.
    const pad=eps*2+Number.EPSILON*32*Math.max(...axes.flatMap(axis=>[Math.abs(a[axis]),Math.abs(b[axis])])),ranges=axes.map((axis,i)=>{
      const min=Math.min(a[axis],b[axis])-pad,max=Math.max(a[axis],b[axis])+pad,items=ordered[i];return {axis,min,max,items,lo:bound(items,min),hi:bound(items,max,true)};
    });
    if(ranges.some(r=>!Number.isFinite(r.min)||!Number.isFinite(r.max)))return used;
    const best=ranges.reduce((a,b)=>a.hi-a.lo<=b.hi-b.lo?a:b),found=[];
    for(let i=best.lo;i<best.hi;i++){const item=best.items[i],p=vertices[item.id];if(ranges.every(r=>p[r.axis]>=r.min&&p[r.axis]<=r.max))found.push(item);}
    found.sort((a,b)=>a.rank-b.rank);return found.map(item=>item.id);
  };
}
// Invocation-local broad phase for the original first-ID distance lookup.
// Canonical splits and direct appends only add vertices during this assembly.
function assemblyVertexLookup(vertices,eps){
  const axes=['x','y','z'],finite=p=>axes.every(k=>Number.isFinite(p[k]));
  const linear=p=>vertices.findIndex(q=>q.distanceTo(p)<=eps);
  if(vertices.length<2048||!(eps>0)||!Number.isFinite(eps)||vertices.some(p=>!finite(p)))return linear;
  const bound=(list,value,upper=false)=>{let lo=0,hi=list.length;while(lo<hi){const mid=(lo+hi)>>>1;if(list[mid].value<value||(upper&&list[mid].value===value))lo=mid+1;else hi=mid;}return lo;};
  const ordered=axes.map(axis=>vertices.map((p,id)=>({id,value:p[axis]})).sort((a,b)=>a.value-b.value||a.id-b.id));
  let indexed=vertices.length,valid=true;
  return p=>{
    // Include every canonical split appended since the last uncached query.
    while(valid&&indexed<vertices.length){const id=indexed++,v=vertices[id];if(!finite(v)){valid=false;break;}axes.forEach((axis,i)=>{const list=ordered[i],item={id,value:v[axis]};list.splice(bound(list,item.value,true),0,item);});}
    if(!valid||!finite(p))return linear(p);
    const ranges=axes.map((axis,i)=>{const pad=eps*2+Number.EPSILON*32*Math.max(1,Math.abs(p[axis])),min=p[axis]-pad,max=p[axis]+pad,list=ordered[i];return{axis,min,max,list,lo:bound(list,min),hi:bound(list,max,true)};});
    if(ranges.some(r=>!Number.isFinite(r.min)||!Number.isFinite(r.max)))return linear(p);
    const best=ranges.reduce((a,b)=>a.hi-a.lo<=b.hi-b.lo?a:b),[rx,ry,rz]=ranges,matches=q=>q.distanceTo(p)<=eps;let first=-1;
    for(let i=best.lo;i<best.hi;i++){const {id}=best.list[i],q=vertices[id];if((first<0||id<first)&&q.x>=rx.min&&q.x<=rx.max&&q.y>=ry.min&&q.y<=ry.max&&q.z>=rz.min&&q.z<=rz.max&&matches(q))first=id;}
    return first;
  };
}
function assemble(before,polys,eps,groups=null) {
  const m=Object.create(Object.getPrototypeOf(before));Object.assign(m,topology().cloneMeshState(before));
  // Prevent EditableMesh.edges()'s UI observer from publishing the private trial mesh.
  m.edges=()=>[];
  // This private assembly only appends vertices; existing positions never move.
  // Repeated coordinate queries therefore keep the same first matching ID.
  const vertexQueries=new Map(),findVertex=m.vertices.length>=2048?assemblyVertexLookup(m.vertices,eps):null;
  function vertex(p){const key=Number.isFinite(eps)&&eps>=0&&[p.x,p.y,p.z].every(Number.isFinite)?`${p.x}:${p.y}:${p.z}`:null;if(key!==null&&vertexQueries.has(key))return vertexQueries.get(key);
    let id=findVertex?findVertex(p):m.vertices.findIndex(q=>q.distanceTo(p)<=eps);if(id>=0){if(key!==null)vertexQueries.set(key,id);return id;}
    // The canonical t guard can reuse an endpoint beyond eps: never cache that non-match.
    for(const owners of edgeUses(m).values()){const {a,b}=owners[0],ab=m.vertices[b].clone().sub(m.vertices[a]),t=p.clone().sub(m.vertices[a]).dot(ab)/ab.lengthSq();if(t>0&&t<1&&m.vertices[a].clone().addScaledVector(ab,t).distanceTo(p)<=eps){const r=topology().canonicalEdgeSplit(m,a,b,p,{tolerance:eps});if(!r.ok)fail(r.reason);if(key!==null&&m.vertices[r.vertex].distanceTo(p)<=eps)vertexQueries.set(key,r.vertex);return r.vertex;}}
    m.vertices.push(p.clone());id=m.vertices.length-1;if(key!==null)vertexQueries.set(key,id);return id;
  }
  const faces=polys.map(p=>p.map(vertex));m.faces=faces;
  const used=[...new Set(faces.flat())],candidates=seamVertexCandidates(m.vertices,used,eps);
  m.faces=faces.map(f=>f.flatMap((a,i)=>{const b=f[(i+1)%f.length],ab=m.vertices[b].clone().sub(m.vertices[a]),l2=ab.lengthSq();if(l2<=eps*eps)fail('collapsed-output-edge');const entries=[];for(const id of candidates(m.vertices[a],m.vertices[b])){if(id===a||id===b)continue;const t=m.vertices[id].clone().sub(m.vertices[a]).dot(ab)/l2;if(t>eps/Math.sqrt(l2)&&t<1-eps/Math.sqrt(l2)&&m.vertices[a].clone().addScaledVector(ab,t).distanceTo(m.vertices[id])<=eps)entries.push({id,t});}entries.sort((x,y)=>x.t-y.t);return[a,...entries.map(e=>e.id)];}));
  // EditableMesh.faceNormal uses its first three vertices. Canonical seam
  // subdivisions can make that triple collinear; rotate, never reverse winding.
  m.faces=m.faces.map(f=>{
    // An untouched warped polygon's first vertex defines its displayed fan.
    // Rotating that anchor would change the surface even with equal boundaries.
    const p=f.map(id=>m.vertices[id]),n=areaVector(p).normalize();
    if(p.some(v=>Math.abs(v.clone().sub(p[0]).dot(n))>eps*4))return f;
    for(let i=0;i<f.length;i++){const a=m.vertices[f[i]],b=m.vertices[f[(i+1)%f.length]],c=m.vertices[f[(i+2)%f.length]];if(new V().crossVectors(b.clone().sub(a),c.clone().sub(a)).length()>eps*eps)return [...f.slice(i),...f.slice(0,i)];}fail('zero-area-output-face');});
  if(groups)m.faceGroups=[...groups];
  const keys=new Set(edgeUses(m).keys());m.creases=new Map([...m.creases].filter(([k])=>keys.has(k)));
  return m;
}
// A rectangular opening wholly inside one parallel quad needs four frame
// quads, not clipping strips extended across its neighbouring corners. Keep
// unsupported/cross-face exits on the original conservative clipping path.
function quadExitFrame(p,source,n,dir,depth,eps){
  if(p.length!==4||source.length!==4)return null;
  const normal=areaVector(p).normalize();
  if(normal.dot(n)>-.999999)return null;
  const travel=normal.dot(p[0].clone().sub(source[0]))/normal.dot(dir);
  if(travel<=eps*32||travel>depth+eps*4)return null;
  const inner=source.map(v=>v.clone().addScaledVector(dir,travel)).reverse();
  return quadAnnulusFrame(p,inner,eps);
}
// Shared frame planner for exit holes and coplanar inward-band wall patches.
// It only connects existing boundary points; it never offsets a surface.
function quadAnnulusFrame(p,inner,eps){
  const normal=areaVector(p).normalize();
  if(p.some(v=>Math.abs(normal.dot(v.clone().sub(p[0])))>eps)||inner.some(v=>Math.abs(normal.dot(v.clone().sub(p[0])))>eps))return null;
  const turn=(a,b,c)=>b.clone().sub(a).cross(c.clone().sub(b)).dot(normal);
  if(p.some((a,i)=>turn(a,p[(i+1)%4],p[(i+2)%4])<=eps*eps))return null;
  if(inner.some(v=>p.some((a,i)=>p[(i+1)%4].clone().sub(a).cross(v.clone().sub(a)).dot(normal)<=eps*p[(i+1)%4].distanceTo(a))))return null;
  const expected=areaVector(p).length()-areaVector(inner).length(),candidates=[];
  for(let offset=0;offset<4;offset++){
    const hole=inner.map((_,i)=>inner[(i+offset)%4]),faces=p.map((a,i)=>[a,p[(i+1)%4],hole[(i+1)%4],hole[i]]);
    if(faces.some(f=>f.some((a,i)=>turn(a,f[(i+1)%4],f[(i+2)%4])<=eps*eps)))continue;
    if(Math.abs(faces.reduce((a,f)=>a+areaVector(f).length(),0)-expected)>Math.max(eps*eps*32,expected*1e-8))continue;
    candidates.push({faces,cost:p.reduce((sum,v,i)=>sum+v.distanceToSquared(hole[i]),0)});
  }
  candidates.sort((a,b)=>a.cost-b.cost);return candidates[0]?.faces||null;
}
// Directed boundaries of an already conformed manifold face patch.
function patchLoops(faces){
  const uses=new Map();
  for(const f of faces)for(let i=0;i<f.length;i++){const a=f[i],b=f[(i+1)%f.length],key=topology().edgeKey(a,b);if(!uses.has(key))uses.set(key,[]);uses.get(key).push({a,b});}
  if([...uses.values()].some(u=>u.length>2))return null;
  const next=new Map(),incoming=new Set();
  for(const u of uses.values())if(u.length===1){const {a,b}=u[0];if(next.has(a)||incoming.has(b))return null;next.set(a,b);incoming.add(b);}
  const unseen=new Set(next.keys()),loops=[];
  while(unseen.size){const start=unseen.values().next().value,loop=[];let id=start;
    do{if(!unseen.delete(id))return null;loop.push(id);id=next.get(id);}while(id!==start);
    if(loop.length<3)return null;loops.push(loop);
  }
  return loops;
}
function straightAt(vertices,f,i,eps){
  const p=vertices[f[(i+f.length-1)%f.length]],q=vertices[f[i]],r=vertices[f[(i+1)%f.length]],a=q.clone().sub(p),b=r.clone().sub(q);
  return a.dot(b)>0&&a.clone().cross(b).length()<=eps*(a.length()+b.length());
}
function selectedFaceComponents(mesh,ids){
  const selected=new Set(ids),adjacency=new Map(ids.map(id=>[id,new Set()])),owners=new Map();
  for(const fi of ids){const face=mesh.faces[fi];for(let i=0;i<face.length;i++){
    const key=topology().edgeKey(face[i],face[(i+1)%face.length]);
    if(!owners.has(key))owners.set(key,[]);owners.get(key).push(fi);
  }}
  for(const faces of owners.values())for(let i=0;i<faces.length;i++)for(let j=i+1;j<faces.length;j++){
    if(selected.has(faces[i])&&selected.has(faces[j])){adjacency.get(faces[i]).add(faces[j]);adjacency.get(faces[j]).add(faces[i]);}
  }
  const unseen=new Set(ids),components=[];
  for(const seed of ids){if(!unseen.delete(seed))continue;const component=[],pending=[seed];
    while(pending.length){const fi=pending.pop();component.push(fi);for(const next of adjacency.get(fi)||[])if(unseen.delete(next))pending.push(next);}
    components.push(component);
  }
  return components;
}
// Retopologize only proven convex four-corner annuli around one-row bands.
// Multi-region selections are partitioned by shared edges, then each independent
// band uses the same conservative planner. Concave/unequal boundaries, authored
// internal creases and mixed wall groups retain the original cut geometry.
function rebuildInwardBandFrames(before,trial,ids,eps){
  if(ids.length<4||ids.some(i=>before.faces[i].length!==4))return trial;
  const components=selectedFaceComponents(before,ids);
  if(components.length===1)return rebuildSingleInwardBandFrame(before,trial,components[0],eps);
  let rebuilt=trial;
  for(const component of components){
    if(component.length<4||patchLoops(component.map(i=>before.faces[i]))?.length!==2)continue;
    rebuilt=rebuildSingleInwardBandFrame(before,rebuilt,component,eps);
  }
  return rebuilt;
}
// A three-face corner cut against an already extruded cage can leave a straight
// seam across each shoulder. The desired outer-to-cap corner edges already
// exist. Join the two surface patches across each unwanted seam, anchoring the
// displayed fan at the old corner so its triangles retain the exact surface.
function rebuildThreeFaceShoulders(before,trial,ids,eps){
  if(ids.length!==3||ids.some(i=>before.faces[i].length!==4))return trial;
  const normals=ids.map(i=>areaVector(before.faces[i].map(v=>before.vertices[v])).normalize());
  if(normals.some((n,i)=>normals.some((m,j)=>i<j&&Math.abs(n.dot(m))>1e-5)))return trial;
  const sourceVertices=new Set(ids.flatMap(i=>before.faces[i]));
  const caps=before.faces.filter((face,i)=>!ids.includes(i)&&face.every(v=>!sourceVertices.has(v)));
  let mesh=trial;
  for(const fi of ids){
    const source=before.faces[fi].map(v=>before.vertices[v]),origin=source[0],normal=normals[ids.indexOf(fi)];
    const onSource=v=>source.some(p=>p.distanceTo(mesh.vertices[v])<=eps*4);
    const candidates=[];
    mesh.faces.forEach((f,index)=>{
      if(areaVector(f.map(v=>mesh.vertices[v])).normalize().dot(normal)<.999999||
         f.some(v=>Math.abs(mesh.vertices[v].clone().sub(origin).dot(normal))>eps*4))return;
      f.forEach((a,k)=>{
        const b=f[(k+1)%f.length],c=f[(k+2)%f.length];
        if(!onSource(a)||onSource(b)||onSource(c))return;
        const capOwners=caps.reduce((count,face)=>count+(face.some(v=>before.vertices[v].distanceTo(mesh.vertices[c])<=eps*4)?1:0),0);
        if(capOwners<2)return;
        const adjacent=mesh.faces.findIndex((g,j)=>j!==index&&g.some((v,t)=>v===b&&g[(t+1)%g.length]===a));
        if(adjacent<0||mesh.faceGroups?.[index]!==mesh.faceGroups?.[adjacent]||(mesh.creases.get(topology().edgeKey(a,b))||0)>0)return;
        candidates.push({index,adjacent,a,b,c});
      });
    });
    if(candidates.length!==1)continue;
    const {index,adjacent,a,b}=candidates[0],f=mesh.faces[index],g=mesh.faces[adjacent];
    const path=(face,start,end)=>{const out=[start];for(let k=(face.indexOf(start)+1)%face.length;k!==face.indexOf(end);k=(k+1)%face.length){if(out.length>face.length)return null;out.push(face[k]);}out.push(end);return out;};
    const merged=path(f,b,a).concat(path(g,a,b).slice(1,-1));
    if(merged.length<3||new Set(merged).size!==merged.length)continue;
    const rotated=merged.slice(merged.indexOf(a)).concat(merged.slice(0,merged.indexOf(a)));
    const candidate=Object.assign(Object.create(Object.getPrototypeOf(mesh)),mesh,{faces:mesh.faces.map(face=>[...face])});
    candidate.faces[index]=rotated;candidate.faces.splice(adjacent,1);
    candidate.faceGroups=mesh.faceGroups.filter((_,j)=>j!==adjacent);
    const oldVolume=mesh.faces.reduce((sum,face)=>{for(let k=1;k<face.length-1;k++)sum+=mesh.vertices[face[0]].dot(mesh.vertices[face[k]].clone().cross(mesh.vertices[face[k+1]]))/6;return sum;},0);
    const newVolume=candidate.faces.reduce((sum,face)=>{for(let k=1;k<face.length-1;k++)sum+=candidate.vertices[face[0]].dot(candidate.vertices[face[k]].clone().cross(candidate.vertices[face[k+1]]))/6;return sum;},0);
    if(Math.abs(newVolume-oldVolume)>Math.max(eps**3*64,Math.abs(oldVolume)*1e-8)||!validateThrough(candidate,eps).ok)continue;
    mesh=candidate;
  }
  return mesh;
}
// Retopologize one connected convex four-corner annulus around a one-row band.
// The clipping/classification and solid volume never change.
function rebuildSingleInwardBandFrame(before,trial,ids,eps){
  const sourceLoops=patchLoops(ids.map(i=>before.faces[i]));if(sourceLoops?.length!==2)return trial;
  const sourceVertices=new Set(ids.flatMap(i=>before.faces[i]));
  if(sourceLoops.flat().length!==sourceVertices.size)return trial;
  const normals=sourceLoops.map(loop=>areaVector(loop.map(i=>before.vertices[i])).normalize());
  if(Math.abs(normals[0].dot(normals[1]))<.999999||Math.abs(before.vertices[sourceLoops[0][0]].clone().sub(before.vertices[sourceLoops[1][0]]).dot(normals[0]))<=eps*4)return trial;
  const first=new Set(sourceLoops[0]);
  if(ids.some(fi=>{const f=before.faces[fi];return f.filter(i=>first.has(i)).length!==2||f.some((a,i)=>{const b=f[(i+1)%4];return first.has(a)!==first.has(b)&&before.vertices[b].clone().sub(before.vertices[a]).cross(normals[0]).length()>eps*4;});}))return trial;
  const creaseVertices=new Set([...trial.creases].filter(([,v])=>v>0).flatMap(([key])=>key.split(':').map(Number))),plans=[];
  for(let side=0;side<2;side++){
    const loop=sourceLoops[side],normal=normals[side],origin=before.vertices[loop[0]],corners=loop.filter((_,i)=>!straightAt(before.vertices,loop,i,eps));
    if(corners.length!==4||loop.some(i=>Math.abs(before.vertices[i].clone().sub(origin).dot(normal))>eps*4))continue;
    const outer=corners.map(i=>before.vertices[i]);
    if(outer.some((a,i)=>outer[(i+1)%4].clone().sub(a).cross(outer[(i+2)%4].clone().sub(outer[(i+1)%4])).dot(normal)<=eps*eps))continue;
    const within=p=>outer.every((a,i)=>outer[(i+1)%4].clone().sub(a).cross(p.clone().sub(a)).dot(normal)>=-eps*outer[(i+1)%4].distanceTo(a)*4);
    // Do not rewrite pre-existing coplanar faces/cuts at a band endpoint.
    if(before.faces.some(f=>{const p=f.map(i=>before.vertices[i]);return p.every(v=>Math.abs(v.clone().sub(origin).dot(normal))<=eps*4)&&within(center(p));}))continue;
    const patch=[];
    trial.faces.forEach((f,fi)=>{const p=f.map(i=>trial.vertices[i]);if(areaVector(p).normalize().dot(normal)>.999999&&p.every(v=>Math.abs(v.clone().sub(origin).dot(normal))<=eps*4&&within(v)))patch.push(fi);});
    if(!patch.length)continue;const patchSet=new Set(patch),group=trial.faceGroups?.[patch[0]]??null;
    if(patch.some(i=>(trial.faceGroups?.[i]??null)!==group))continue;
    const boundaries=patchLoops(patch.map(i=>trial.faces[i]));if(boundaries?.length!==2)continue;
    const outside=boundaries.find(f=>areaVector(f.map(i=>trial.vertices[i])).dot(normal)>0),inside=boundaries.find(f=>areaVector(f.map(i=>trial.vertices[i])).dot(normal)<0);
    if(!outside||!inside)continue;
    // Keep original cage vertices, creases, and every real seam into a neighbour.
    const keep=new Set([...creaseVertices,...Array.from({length:before.vertices.length},(_,i)=>i)]);
    trial.faces.forEach((f,fi)=>{if(patchSet.has(fi))return;const p=f.map(i=>trial.vertices[i]),n=areaVector(p).normalize(),warped=p.some(v=>Math.abs(v.clone().sub(p[0]).dot(n))>eps*4);f.forEach((id,i)=>{if(warped||!straightAt(trial.vertices,f,i,eps))keep.add(id);});});
    const retain=f=>f.filter((id,i)=>keep.has(id)||!straightAt(trial.vertices,f,i,eps));
    const A=retain(outside),B=retain([...inside].reverse()),ac=A.filter((_,i)=>!straightAt(trial.vertices,A,i,eps)),bc=B.filter((_,i)=>!straightAt(trial.vertices,B,i,eps));
    if(ac.length!==4||bc.length!==4||ac.some(i=>!outer.some(p=>p.distanceTo(trial.vertices[i])<=eps*4)))continue;
    const frames=quadAnnulusFrame(ac.map(i=>trial.vertices[i]),bc.map(i=>trial.vertices[i]),eps);if(!frames)continue;
    const inner=frames.map(f=>B.find(id=>trial.vertices[id].distanceTo(f[3])<=eps)),pieces=[];
    const run=(f,a,b)=>{const out=[a];for(let i=(f.indexOf(a)+1)%f.length;i!==f.indexOf(b);i=(i+1)%f.length){if(out.length>f.length)return null;out.push(f[i]);}out.push(b);return out;};
    let good=inner.every(Number.isInteger);
    for(let i=0;good&&i<4;i++){const a=run(A,ac[i],ac[(i+1)%4]),b=run(B,inner[i],inner[(i+1)%4]);if(!a||!b||a.length!==b.length){good=false;break;}for(let j=0;j<a.length-1;j++)pieces.push([a[j],a[j+1],b[j+1],b[j]]);}
    if(!good||pieces.some(f=>f.some((id,i)=>trial.vertices[f[(i+1)%4]].clone().sub(trial.vertices[id]).cross(trial.vertices[f[(i+2)%4]].clone().sub(trial.vertices[f[(i+1)%4]])).dot(normal)<=eps*eps)))continue;
    const oldArea=patch.reduce((n,i)=>n+areaVector(trial.faces[i].map(id=>trial.vertices[id])).length(),0),newArea=pieces.reduce((n,f)=>n+areaVector(f.map(id=>trial.vertices[id])).length(),0);
    if(Math.abs(oldArea-newArea)>Math.max(eps*eps*32,oldArea*1e-7))continue;
    const boundariesKeys=new Set(boundaries.flatMap(f=>f.map((a,i)=>topology().edgeKey(a,f[(i+1)%f.length]))));
    if([...edgeUses({faces:patch.map(i=>trial.faces[i])})].some(([key])=>!boundariesKeys.has(key)&&(trial.creases.get(key)||0)>0))continue;
    if(plans.some(p=>p.patch.some(i=>patchSet.has(i))))continue;
    plans.push({patch,pieces,group});
  }
  if(!plans.length)return trial;
  const removed=new Set(plans.flatMap(p=>p.patch)),starts=new Map(plans.map(p=>[p.patch[0],p])),faces=[],groups=[];
  trial.faces.forEach((f,fi)=>{const p=starts.get(fi);if(p)for(const piece of p.pieces){faces.push(piece);groups.push(p.group);}if(!removed.has(fi)){faces.push([...f]);groups.push(trial.faceGroups?.[fi]??null);}});
  // Only erase newly introduced straight partition points; never authored cage
  // vertices, a crease endpoint, or a warped polygon's displayed fan anchor.
  const removable=new Set(faces.flat().filter(id=>id>=before.vertices.length&&!creaseVertices.has(id)));
  for(const f of faces){const p=f.map(i=>trial.vertices[i]),n=areaVector(p).normalize(),warped=p.some(v=>Math.abs(v.clone().sub(p[0]).dot(n))>eps*4);f.forEach((id,i)=>{if(warped||!straightAt(trial.vertices,f,i,eps))removable.delete(id);});}
  const polys=faces.map(f=>f.filter(id=>!removable.has(id)).map(id=>trial.vertices[id]));
  if(polys.some(p=>p.length<3))return trial;
  try{const candidate=assemble(trial,polys,eps,groups),valid=validateThrough(candidate,eps);delete candidate.edges;return valid.ok?candidate:trial;}
  catch{return trial;} // Optional retopology must not turn a valid cut into a refusal.
}
// Finite inward prism subtraction. Reuse Through's clipping, solid classification
// and canonical seam assembly; private trials never publish into the live scene.
// Each source face supplies its own sweep. Shared/coplanar walls disappear when
// subtracting the next prism, so separated bands and adjacent faces use one rule.
// Corner-only cavities need a finite material junction; welding their exact
// vertical contact creates a four-owner edge. Retry only diagnosed contacts with
// a tolerance-sized corner relief, keeping every other footprint/depth unchanged.
function relieveCutCorners(source,points,eps){
 return source.flatMap((p,i)=>{
  if(!points.some(q=>q.distanceTo(p)<=eps*4))return[p];
  const a=source[(i+source.length-1)%source.length],b=source[(i+1)%source.length],length=Math.min(a.distanceTo(p),b.distanceTo(p)),amount=Math.min(eps*128,length*.01);
  if(amount<=eps*32)fail('corner-junction-too-small');
  return[p.clone().lerp(a,amount/a.distanceTo(p)),p.clone().lerp(b,amount/b.distanceTo(p))];
 });
}
export function buildNegativeExtrude(before,faceIndices,distance,relief={points:[],attempt:0}) {
  try {
    if(!Number.isFinite(distance)||distance>=0)fail('negative-distance-required');
    const ids=[...new Set(faceIndices||[])];
    if(!ids.length||ids.some(fi=>!Number.isInteger(fi)||!before.faces[fi]))fail('source-faces-required');
    const scale=new THREE.Box3().setFromPoints(before.vertices).getSize(new V()).length(),eps=Math.max(scale*5e-7,1e-10),depth=-distance;
    if(depth<=eps*32)fail('cut-too-small');
    const input=validateThrough(before,eps);if(!input.ok)fail('input-'+input.reason);
    const cutters=ids.map(fi=>{
      let source=before.faces[fi].map(id=>before.vertices[id].clone());const n=areaVector(source).normalize();
      if(relief.points.length)source=relieveCutCorners(source,relief.points,eps);
      triangles(source,eps); // Validate planarity and triangulation before any trial.
      const sides=source.map((a,i)=>plane(new V().crossVectors(source[(i+1)%source.length].clone().sub(a),n).normalize(),a));
      if(source.some(p=>sides.some(pl=>pl.n.dot(p)-pl.w>eps)))fail('concave-source-not-supported');
      return {source,n,dir:n.clone().negate(),sides,group:before.faceGroups?.[fi]??null};
    });
    // Every retry must add a previously untreated source corner. Bound repair by
    // that finite set, rather than eight passes regardless of selection size.
    const reliefLimit=new Set(ids.flatMap(fi=>before.faces[fi])).size;
    let trial=before;
    for(const {source,n,dir,sides,group} of cutters){
      // Earcut can emit numerical zero-area triangles along a subdivided straight
      // boundary after rotation. They must never become arbitrary split planes.
      const surfaces=trial.faces.map(f=>surfaceTriangles(f.map(id=>trial.vertices[id]),eps));
      const ts=surfaces.flatMap(s=>s.parts).filter(t=>areaVector(t).length()>eps*eps),shellPlanes=[];
      for(const t of ts){const pl=plane(areaVector(t).normalize(),t[0]);if(!shellPlanes.some(q=>q.n.distanceTo(pl.n)<1e-8&&Math.abs(q.w-pl.w)<=eps))shellPlanes.push(pl);}
      // Start exactly on the source plane. An outward epsilon slab can nick an
      // adjacent corner wall outside the solid, leaving an unfillable open sliver.
      const end=source.map(p=>p.clone().addScaledVector(dir,depth)),planes=[...sides,plane(n,source[0]),plane(dir,end[0])],polys=[],groups=[];
      const add=(p,g)=>{if(p.length){polys.push(p);groups.push(g);}};
      for(let fi=0;fi<trial.faces.length;fi++){
        const p=trial.faces[fi].map(id=>trial.vertices[id]),normal=areaVector(p).normalize();
        const convex=p.every((a,i)=>{const side=new V().crossVectors(p[(i+1)%p.length].clone().sub(a),normal);return p.every(v=>side.dot(v.clone().sub(a))<=eps*side.length());});
        const parts=(!surfaces[fi].warped&&convex?[p]:surfaces[fi].parts.filter(t=>areaVector(t).length()>eps*eps)).map(t=>subtract(t,planes,eps));
        if(parts.every(r=>!r.inside.length))add(p,trial.faceGroups?.[fi]??null);
        else {const frame=quadExitFrame(p,source,n,dir,depth,eps);if(frame)for(const piece of frame)add(piece,trial.faceGroups?.[fi]??null);else for(const r of parts)for(const piece of r.outside)add(piece,trial.faceGroups?.[fi]??null);}
      }
      const boundary=[...source.map((a,i)=>({p:[a,source[(i+1)%source.length],end[(i+1)%source.length],end[i]],outside:sides[i].n})),{p:end,outside:dir}];
      for(const {p,outside} of boundary){
        let parts=[p];
        for(const pl of shellPlanes){parts=parts.flatMap(piece=>split(piece,pl,eps).filter(q=>q.length));if(parts.length>10000)fail('intersection-complexity-limit');}
        const accepted=parts.filter(piece=>insideSolid(center(piece).addScaledVector(outside,eps*16),ts));
        for(const piece of coalesceBoundaryParts(accepted,eps))add(piece,group);
      }
      trial=assemble(trial,polys,eps,groups);
      const valid=validateThrough(trial,eps);
      if(!valid.ok){
        const bad=valid.details?.nonManifold||[];
        if(relief.attempt<reliefLimit&&bad.length&&bad.every(edge=>edge.faces.length===4)&&!(valid.details?.boundary?.length)&&!valid.details.degenerateFaces.length&&!valid.details.duplicateFaces.length){
          const points=[...relief.points];
          for(const edge of bad)for(const id of edge.edge)for(const fi of ids)for(const vertex of before.faces[fi]){const p=before.vertices[vertex];if(p.distanceTo(trial.vertices[id])<=eps*4&&!points.some(q=>q.distanceTo(p)<=eps*4))points.push(p.clone());}
          if(points.length>relief.points.length)return buildNegativeExtrude(before,faceIndices,distance,{points,attempt:relief.attempt+1});
        }
        fail(valid.reason);
      }
      if(!trial.faces.length)fail('entire-solid-removal');
      delete trial.edges;
    }
    if(!relief.points.length){trial=rebuildInwardBandFrames(before,trial,ids,eps);trial=rebuildThreeFaceShoulders(before,trial,ids,eps);}
    trial.compactUnusedVertices?.({preserveLoose:true});
    // Identify surviving recessed caps geometrically, after every cutter has run.
    const faceIndicesOut=[];
    trial.faces.forEach((f,fi)=>{
      const p=f.map(id=>trial.vertices[id]),normal=areaVector(p).normalize();
      if(cutters.some(c=>normal.dot(c.n)>.999999&&p.every(v=>Math.abs(v.clone().sub(c.source[0]).dot(c.dir)-depth)<=eps*4&&c.sides.every(pl=>pl.n.dot(v)-pl.w<=eps*4))))faceIndicesOut.push(fi);
    });
    return {ok:true,mesh:trial,faceIndices:faceIndicesOut,distance,mode:'negative-cut'};
  }catch(e){return {ok:false,reason:e.message};}
}
export function buildThrough(before,plan) {
  try {
    const c=context(before,plan.sourceFaceIndex),{source,dir,n,sides,start,eps,ts}=c,depth=Number.isFinite(plan?.targetDepth)?Math.min(c.depth,Math.max(c.first,plan.targetDepth)):c.depth;
    if(c.warped){
      // Use the same represented solid and polygon-preserving finite cutter as
      // inward extrusion. Keep the selected ordered exit, with a tiny overshoot.
      const built=buildNegativeExtrude(before,[c.fi],-(depth+eps*32));
      if(!built.ok)return built;
      return {...built,validation:validateThrough(built.mesh,eps),finiteWarpedTarget:true};
    }
    const end=plane(dir,source[0].clone().addScaledVector(dir,depth+eps*32)),planes=[...sides,start,end],polys=[];
    for(let fi=0;fi<before.faces.length;fi++) {if(fi===c.fi)continue;const p=before.faces[fi].map(id=>before.vertices[id]),tris=triangles(p,eps),pieces=tris.map(t=>subtract(t,planes,eps));if(pieces.every(r=>!r.inside.length))polys.push(p);else {const frame=quadExitFrame(p,source,n,dir,depth,eps);if(frame)polys.push(...frame);else for(const r of pieces)polys.push(...r.outside);}}
    const shellPlanes=ts.map(t=>plane(areaVector(t).normalize(),t[0]));
    for(let i=0;i<source.length;i++) {
      const a=source[i],b=source[(i+1)%source.length];let parts=[[a,b,b.clone().addScaledVector(dir,depth+eps*32),a.clone().addScaledVector(dir,depth+eps*32)]];
      for(const pl of shellPlanes){parts=parts.flatMap(p=>split(p,pl,eps).filter(q=>q.length));if(parts.length>10000)fail('intersection-complexity-limit');}
      for(const p of parts){const mid=center(p),outside=mid.clone().addScaledVector(sides[i].n,eps*16);if(insideSolid(outside,ts))polys.push(p);}
    }
    const trial=assemble(before,polys,eps),validation=validateThrough(trial,eps);if(!validation.ok)return{ok:false,reason:validation.reason,validation};
    const boundaries=topology().extractBoundaryLoops(trial);if(!boundaries.ok||boundaries.loops.length)return{ok:false,reason:'unintended-opening'};
    if(!trial.faces.length)return{ok:false,reason:'entire-solid-removal'};
    // Transaction operates only on the private trial; live mesh is never modified here.
    const transaction=topology().topologyTransaction(trial,()=>({ok:true}),{validation:{allowBoundary:false}});
    if(!transaction.ok)return transaction;
    delete trial.edges;return{ok:true,mesh:trial,validation};
  } catch(e) {return{ok:false,reason:e.message};}
}
// Contact guard for unsupported input. Geometry only; no incident-face exclusions.
export function firstThroughContact(m,fi,maxDistance){
  try{const p=m.faces[fi].map(id=>m.vertices[id]),n=areaVector(p).normalize(),dir=n.clone().negate(),eps=1e-6;
    const sides=p.map((a,i)=>plane(new V().crossVectors(p[(i+1)%p.length].clone().sub(a),n).normalize(),a));let best=null;
    for(let i=0;i<m.faces.length;i++){if(i===fi)continue;for(const tri of triangles(m.faces[i].map(id=>m.vertices[id]),eps)){let q=tri;for(const pl of sides){q=split(q,pl,eps)[0];if(!q.length)break;}if(!q.length)continue;const depths=q.map(v=>v.clone().sub(p[0]).dot(dir)).filter(d=>d>eps);if(!depths.length)continue;const d=Math.min(...depths);if(d<=maxDistance+eps&&(!best||d<best.distance))best={faceIndex:i,distance:d};}}return best;
  }catch{return {distance:0,reason:'unclassifiable-input'};}
}
