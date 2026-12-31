import {inspectImportedUV,importedUVIslandBounds} from './imported-uv-inspection.js?v=0.36.18.1502';
import {measureUVStretch} from './uv-stretch-metric.js?v=0.36.18.1502';
import {prepareAutoUnwrapMesh,validateAutoUnwrapResult,validateMarkedUVSeams} from './auto-unwrap-core.js?v=0.36.18.1200';

// Group labels are part of the legacy signature. Reuse corners only when
// the ordered polygon vertex lists still match exactly.
export function refinementSource(mesh,payload,owner){
 if(!payload)return null;
 const signature=owner.topologySignature(mesh);
 const stored=payload.uvTopologySignature;
 if(stored!==signature){
  if(typeof stored!=='string')return null;
  const parts=stored.split('|');
  if(parts.some(part=>part.indexOf('@')<1))return null;
  const faceKeys=parts.map(part=>part.slice(0,part.indexOf('@')));
  if(faceKeys.length!==mesh.faces.length||faceKeys.some((key,index)=>key!==mesh.faces[index].join(',')))return null;
 }
 const source=stored===signature?payload:{...payload,uvTopologySignature:signature};
 const report=inspectImportedUV(mesh,source,owner.topologySignature);
 return report.state==='ready'&&!report.missingFaces&&!report.outsideCorners?source:null;
}

export function prepareIslandRefinement(mesh,payload,island,owner,markedEdges=[]){
 const source=refinementSource(mesh,payload,owner);
 if(!source)throw Error('Create a complete UV layout with Guided Unwrap first');
 const report=inspectImportedUV(mesh,source,owner.topologySignature);
 const faces=report.faceIslands.flatMap((id,index)=>id===island?[index]:[]);
 if(!faces.length)throw Error('Select a UV island first');
 return prepareRefinementFaces(mesh,payload,faces,owner,markedEdges);
}

export function prepareIslandsRefinement(mesh,payload,islands,owner,markedEdges=[]){
 const source=refinementSource(mesh,payload,owner);
 if(!source)throw Error('Create a complete UV layout with Guided Unwrap first');
 const report=inspectImportedUV(mesh,source,owner.topologySignature);
 if(!Array.isArray(islands)||new Set(islands).size<2||islands.some(id=>!Number.isInteger(id)||id<0||id>=report.islandCount))throw Error('Collect at least two UV islands');
 const selected=new Set(islands);
 const faces=report.faceIslands.flatMap((id,index)=>selected.has(id)?[index]:[]);
 return prepareRefinementFaces(mesh,payload,faces,owner,markedEdges);
}

export function prepareFacegroupRefinement(mesh,payload,group,owner,markedEdges=[]){
 if(!refinementSource(mesh,payload,owner))throw Error('Create a complete UV layout with Guided Unwrap first');
 const faces=mesh.faces.flatMap((_,index)=>mesh.faceGroups?.[index]===group?[index]:[]);
 if(!faces.length||typeof group!=='string'||!group.trim())throw Error('Choose a Facegroup first');
 return prepareRefinementFaces(mesh,payload,faces,owner,markedEdges);
}

function prepareRefinementFaces(mesh,payload,faces,owner,markedEdges,guideTogether=false){
 const bounds=importedUVIslandBounds(payload.uvCorners,faces);
 if(!(bounds.maxU>bounds.minU&&bounds.maxV>bounds.minV))throw Error('Selected island has no usable UV area');
 const vertexIDs=new Map(),vertices=[];
 const patchFaces=faces.map(face=>mesh.faces[face].map(id=>{
  if(!vertexIDs.has(id)){vertexIDs.set(id,vertices.length);vertices.push(mesh.vertices[id]);}
  return vertexIDs.get(id);
 }));
 const edgeUses=new Map();
 for(const face of patchFaces)face.forEach((a,i)=>{
  const b=face[(i+1)%face.length],key=a<b?a+':'+b:b+':'+a;
  edgeUses.set(key,(edgeUses.get(key)||0)+1);
 });
 const patchMarks=markedEdges.flatMap(([a,b])=>{
  const x=vertexIDs.get(a),y=vertexIDs.get(b);
  if(x===undefined||y===undefined)return [];
  const key=x<y?x+':'+y:y+':'+x;
  return edgeUses.get(key)===2?[[x,y]]:[];
 });
 return {faces,bounds,markedCount:patchMarks.length,full:prepareAutoUnwrapMesh(mesh,owner),patch:prepareAutoUnwrapMesh({vertices,faces:patchFaces,...(guideTogether?{faceGroups:patchFaces.map(()=>'stitch')}: {})},owner,{markedEdges:patchMarks,guided:guideTogether})};
}

export function fitRefinedIsland(plan,original,result){
 validateAutoUnwrapResult(plan.patch,result,{overlaps:false});
 validateMarkedUVSeams(plan.patch,result.uvCorners);
 const source=importedUVIslandBounds(result.uvCorners,plan.faces.map((_,i)=>i));
 const target=plan.bounds,spanU=source.maxU-source.minU,spanV=source.maxV-source.minV;
 const scale=.98*Math.min((target.maxU-target.minU)/spanU,(target.maxV-target.minV)/spanV);
 const centerU=(target.minU+target.maxU)/2,centerV=(target.minV+target.maxV)/2;
 const uvCorners=original.slice();
 plan.faces.forEach((face,index)=>{
  uvCorners[face]=result.uvCorners[index].map(([u,v])=>[
   centerU+(u-(source.minU+source.maxU)/2)*scale,
   centerV+(v-(source.minV+source.maxV)/2)*scale,
  ]);
 });
 validateAutoUnwrapResult(plan.full,{uvCorners});
 validateMarkedUVSeams(plan.patch,plan.faces.map(face=>uvCorners[face]));
 return {uvCorners};
}

// Explicit curved stitch only: re-unwrap the exact two adjacent charts, never
// silently merge another boundary or re-pack unrelated islands.
const stitchEdgeKey=([a,b])=>a<b?`${a}:${b}`:`${b}:${a}`;
function joinedEdge(uv,uses){
 const [a,b]=uses,points=o=>{const f=uv[o.fi];return o.a<o.b?[f[o.i],f[(o.i+1)%f.length]]:[f[(o.i+1)%f.length],f[o.i]];};
 const p=points(a),q=points(b);return p.every((v,i)=>v.every((n,j)=>n===q[i][j]));
}
export function prepareCurvedStitch(mesh,payload,pairOrPairs,owner,markedEdges=[]){
 const report=inspectImportedUV(mesh,payload,owner.topologySignature,{includeEdgeOwners:true});
 const pairs=Array.isArray(pairOrPairs)&&Array.isArray(pairOrPairs[0])?pairOrPairs:[pairOrPairs];
 if(report.state!=='ready'||report.missingFaces||report.outsideCorners||report.nonManifoldEdges||!pairs.length||pairs.length>64||pairs.some(pair=>!Array.isArray(pair)||pair.length!==2||pair[0]===pair[1]||pair.some(id=>!Number.isInteger(id))))throw Error('Curved Stitch requires complete valid unpainted 0–1 UVs and up to 64 manifold seam edges');
 const keys=new Set(pairs.map(stitchEdgeKey));
 if(keys.size!==pairs.length)throw Error('Choose each seam edge only once');
 const chosen=new Set(),marksKeys=new Set(markedEdges.map(stitchEdgeKey)),degree=new Map(),adjacency=new Map();
 for(const pair of pairs){
  const key=stitchEdgeKey(pair),uses=report.edgeOwners.get(key);
  if(uses?.length!==2||uses[0].a!==uses[1].b||uses[0].b!==uses[1].a)throw Error('Choose shared manifold UV seams');
  const ids=uses.map(o=>report.faceIslands[o.fi]);
  if(ids[0]===ids[1])throw Error('Choose a seam between two separate islands');
  ids.forEach(id=>chosen.add(id));if(chosen.size>2)throw Error('Trace one interface between exactly two islands');
  if(marksKeys.has(key))throw Error('Selected seam is a saved guide: erase its guide before stitching');
  for(const [a,b] of [pair,[pair[1],pair[0]]]){
   degree.set(a,(degree.get(a)||0)+1);
   if(!adjacency.has(a))adjacency.set(a,[]);adjacency.get(a).push(b);
  }
 }
 const faces=report.faceIslands.flatMap((id,fi)=>chosen.has(id)?[fi]:[]),target=new Set(faces),seams=[],edges=[];
 for(const [k,owners] of report.edgeOwners){
  if(owners.length!==2)continue;
  const [a,b]=owners,joined=joinedEdge(payload.uvCorners,owners);
  if(chosen.has(report.faceIslands[a.fi])&&chosen.has(report.faceIslands[b.fi])&&report.faceIslands[a.fi]!==report.faceIslands[b.fi]){
   if(!keys.has(k))throw Error('The islands share multiple edges; trace the complete interface before preview');
   if(joined||a.a!==b.b||a.b!==b.a)throw Error('The selected interface is not a valid oriented seam');
  }
  if(!keys.has(k)&&!joined&&target.has(a.fi)&&target.has(b.fi))seams.push([a.a,a.b]);
  edges.push({key:k,owners,joined});
 }
 // Restrict to one open unbranched chain, excluding closed loops and
 // disconnected interfaces even when every edge has been explicitly picked.
 if([...degree.values()].some(n=>n>2)||[...degree.values()].filter(n=>n===1).length!==2)throw Error('Trace one open, unbranched seam chain');
 const visited=new Set(),stack=[pairs[0][0]];
 while(stack.length){const v=stack.pop();if(visited.has(v))continue;visited.add(v);for(const n of adjacency.get(v)||[])stack.push(n);}
 if(visited.size!==degree.size)throw Error('Trace one connected seam chain');
 const ids=[...chosen];
 const marks=[...seams,...markedEdges];
 const plan=prepareRefinementFaces(mesh,payload,faces,owner,marks,true);
 // Existing full validator must also accept the starting layout. This avoids
 // imposing a new layout on unrelated overlapped or collapsed charts.
 validateAutoUnwrapResult(plan.full,{uvCorners:payload.uvCorners});
 const before=measureUVStretch(mesh,payload,report);
 if(before?.state!=='ready')throw Error('Could not establish baseline UV stretch');
 return {plan,keys,edges,report,ids,before,mesh,payload,owner};
}
export function fitCurvedStitch(stitch,result){
 if(result.chartCount!==1)throw Error('The solver could not unfold these islands into one safe chart');
 const {plan,keys,edges,report,ids,before,mesh,payload,owner}=stitch,layout=fitRefinedIsland(plan,payload.uvCorners,result);
 const candidate={...payload,uvCorners:layout.uvCorners};
 const after=inspectImportedUV(mesh,candidate,owner.topologySignature,{includeEdgeOwners:true});
 if(after.state!=='ready'||after.islandCount!==report.islandCount-1)throw Error('Curved Stitch did not create exactly one merged chart');
 for(const e of edges)if(joinedEdge(layout.uvCorners,e.owners)!==(keys.has(e.key)?true:e.joined))throw Error('Curved Stitch would alter an unselected UV connection');
 const target=new Set(plan.faces);
 if(layout.uvCorners.some((f,i)=>!target.has(i)&&f!==payload.uvCorners[i]))throw Error('Curved Stitch altered another chart');
 const stretch=measureUVStretch(mesh,candidate,after);
 const merged=after.faceIslands[plan.faces[0]],originalRatio=Math.max(...ids.map(id=>before.byIsland[id])),ratio=stretch?.byIsland?.[merged];
 // This explicitly allows a small amount of shape-changing re-unwrap, but
 // refuses a high-stretch result. Uniform atlas scaling is not distortion.
 if(stretch?.state!=='ready'||!Number.isFinite(ratio)||ratio>Math.min(3,Math.max(1.5,originalRatio*1.25)))throw Error('Curved Stitch would introduce excessive UV stretch');
 return {layout,payload:candidate,islandCount:after.islandCount,stretchBefore:originalRatio,stretchAfter:ratio};
}
