import {measureUVOverlap} from './uv-overlap-metric.js?v=0.36.18.1492';
import {planUVRelax} from './uv-relax.js?v=0.36.18.1493';
import {planFacegroupSeams,unwrapFacegroupCharts} from './facegroup-uv-core.js?v=0.36.18.1000';
import {meshTopologySignature} from './mesh-topology-signature.js?v=0.36.18.939';
import {inspectImportedUV,importedUVIslandCentre,importedUVIslandBounds,rotateImportedUVPoint} from './imported-uv-inspection.js?v=0.36.18.1502';
import {validateNomadResource} from './nomad-material-resource.js?v=0.36.18.1501';
// UV transforms keep the existing stored face-corner channel
// and native scene history. All untouched resource buffers remain read-only.
export function rotateImportedUV(object,mesh,topologySignature,history,scope){
 return editImportedUV(object,mesh,topologySignature,history,'rotate',scope);
}
export function flipImportedUV(object,mesh,topologySignature,history,axis,scope){
 if(axis!=='u'&&axis!=='v')return {ok:false,reason:'Choose UV axis U or V'};
 return editImportedUV(object,mesh,topologySignature,history,axis,scope);
}
export function moveImportedUV(object,mesh,topologySignature,history,u,v,scope){
 if(scope===undefined||!Number.isFinite(u)||!Number.isFinite(v))return {ok:false,reason:'Select an island and enter finite U / V offsets'};
 return editImportedUV(object,mesh,topologySignature,history,{kind:'move',u,v},scope);
}
export function scaleImportedUV(object,mesh,topologySignature,history,factor,scope){
 if(scope===undefined||!Number.isFinite(factor)||factor<=0)return {ok:false,reason:'Select an island and enter a positive scale factor'};
 return editImportedUV(object,mesh,topologySignature,history,{kind:'scale',factor},scope);
}
export function rotateImportedUVByAngle(object,mesh,topologySignature,history,degrees,scope){
 if(scope===undefined||!Number.isFinite(degrees))return {ok:false,reason:'Select an island and a finite rotation angle'};
 return editImportedUV(object,mesh,topologySignature,history,{kind:'angle',degrees},scope);
}
export function fitImportedUVToTile(object,mesh,topologySignature,history,scope){
 if(scope===undefined)return {ok:false,reason:'Select a UV island to fit'};
 return editImportedUV(object,mesh,topologySignature,history,{kind:'fit'},scope);
}
export function packImportedUVIslands(object,mesh,topologySignature,history,scope,spacing){
 if(!scope||scope.payload!==object?.glbPassthrough||scope.island!=null&&!Number.isInteger(scope.island))return {ok:false,reason:'Refresh the UV layout before packing'};
 if(spacing&&(![1024,2048].includes(spacing.mapSize)||![2,4,8,16].includes(spacing.gutter)||spacing.rotate!=null&&typeof spacing.rotate!=='boolean'))return {ok:false,reason:'Choose a 1024/2048 map, a 2/4/8/16 pixel gutter and chart rotation on/off'};
 return editImportedUV(object,mesh,topologySignature,history,{kind:'pack',spacing},scope.island==null?undefined:scope);
}
// Cut existing native islands through the original inspector and pack owner.
// No seam metadata: separated face-corner coordinates are the authored result.
export function cutNativeUVEdges(object,mesh,topologySignature,history,edgePairs){
 const error=nativeUVTargetError(object,mesh,topologySignature);if(error)return {ok:false,reason:error};
 if(object.colourPaint||object.roughnessPaint||object.metalnessPaint||object.opacityPaint)return {ok:false,reason:'Clear paint in Object → UV before cutting UVs; existing paint is retained'};
 if(mesh.faces.reduce((n,f)=>n+(Array.isArray(f)?f.length:0),0)>20000)return {ok:false,reason:'Cut UVs supports up to 20,000 face corners'};
 if(!Array.isArray(edgePairs)||!edgePairs.length||edgePairs.length>20000)return {ok:false,reason:'Select mesh edges to cut'};
 const previous=object.glbPassthrough,report=inspectImportedUV(mesh,previous,topologySignature,{includeEdgeOwners:true});
 if(report.state!=='ready'||report.missingFaces||report.mappedFaces!==report.faces)return {ok:false,reason:'Create complete matching native UVs in Object → UV first'};
 const key=(a,b)=>a<b?`${a}:${b}`:`${b}:${a}`,cuts=new Set();
 for(const pair of edgePairs){
  if(!Array.isArray(pair)||pair.length!==2||pair.some(id=>!Number.isInteger(id)||id<0||id>=mesh.vertices.length)||pair[0]===pair[1])return {ok:false,reason:'Select valid mesh edges again'};
  const k=key(...pair),owners=report.edgeOwners.get(k);
  if(!owners)return {ok:false,reason:'Selected edge no longer belongs to this mesh'};
  if(owners.length>2||owners.length===2&&(owners[0].fi===owners[1].fi||owners[0].a!==owners[1].b||owners[0].b!==owners[1].a))return {ok:false,reason:'Cut UVs needs unambiguous manifold edges'};
  cuts.add(k);
 }
 const split=inspectImportedUV(mesh,previous,topologySignature,{canJoinFaces:(a,b)=>!cuts.has(key(a.a,a.b))});
 // A slit ending inside a chart cannot be represented by moving whole islands.
 // Refuse the entire action rather than silently cutting additional boundaries.
 let needsCut=false;
 for(const k of cuts){
  const owners=report.edgeOwners.get(k);if(owners.length!==2)continue;
  const [a,b]=owners,points=o=>{const uv=previous.uvCorners[o.fi],j=(o.i+1)%uv.length;return o.a<o.b?[uv[o.i],uv[j]]:[uv[j],uv[o.i]];};
  const x=points(a),y=points(b);if(x.some((p,i)=>p.some((v,j)=>v!==y[i][j])))continue;
  if(split.faceIslands[a.fi]===split.faceIslands[b.fi])return {ok:false,reason:'Select a complete boundary-to-boundary cut or closed loop across the UV island'};
  needsCut=true;
 }
 if(!needsCut)return {ok:true,changed:false,islandCount:report.islandCount};
 const packed=packedLayout(previous.uvCorners,split);if(packed.reason)return {ok:false,reason:packed.reason};
 const check=inspectImportedUV(mesh,{...previous,uvCorners:packed.uvCorners},topologySignature);
 if(check.state!=='ready'||check.faceIslands.some((id,fi)=>id!==split.faceIslands[fi]))return {ok:false,reason:'Cut UVs would change an unselected UV connection'};
 const result=commitNativeUV(object,mesh,topologySignature,history,packed.uvCorners);
 return {...result,islandCount:check.islandCount};
}
// First stitch: two flat native charts. Reuse canonical Box coordinates only
// to recover their relative planar placement; retain existing connectivity/Pack/
// commit owners and refuse distorted or curved charts rather than flatten them.
export function stitchNativeUVEdge(object,mesh,topologySignature,history,pair){
 const error=nativeUVTargetError(object,mesh,topologySignature);if(error)return {ok:false,reason:error};
 if(object.colourPaint||object.roughnessPaint||object.metalnessPaint||object.opacityPaint)return {ok:false,reason:'Clear paint in Object → UV before stitching UVs; existing paint is retained'};
 if(mesh.faces.length>128||mesh.faces.reduce((n,f)=>n+(Array.isArray(f)?f.length:0),0)>20000)return {ok:false,reason:'Stitch UVs supports up to 128 faces and 20,000 corners'};
 if(!Array.isArray(pair)||pair.length!==2||pair.some(id=>!Number.isInteger(id)||id<0||id>=mesh.vertices.length)||pair[0]===pair[1])return {ok:false,reason:'Select one shared mesh edge to stitch'};
 const previous=object.glbPassthrough,report=inspectImportedUV(mesh,previous,topologySignature,{includeEdgeOwners:true});
 if(report.state!=='ready'||report.missingFaces||report.mappedFaces!==report.faces)return {ok:false,reason:'Complete matching native UVs are required'};
 const key=pair[0]<pair[1]?`${pair[0]}:${pair[1]}`:`${pair[1]}:${pair[0]}`,owners=report.edgeOwners.get(key);
 if(owners?.length!==2||owners[0].fi===owners[1].fi||owners[0].a!==owners[1].b||owners[0].b!==owners[1].a)return {ok:false,reason:'Stitch UVs needs one unambiguous shared manifold edge'};
 const [fixed,moving]=owners,[fixedId,movingId]=owners.map(o=>report.faceIslands[o.fi]);
 const endpoints=(uv,o)=>pair.map(id=>uv[o.fi][mesh.faces[o.fi].indexOf(id)]);
 if(fixedId===movingId){const a=endpoints(previous.uvCorners,fixed),b=endpoints(previous.uvCorners,moving);return a.every((p,i)=>p.every((v,k)=>v===b[i][k]))?{ok:true,changed:false,islandCount:report.islandCount}:{ok:false,reason:'Choose a seam between two separate flat UV islands'};}
 const candidate={},projected=createBoxUV(candidate,mesh,topologySignature,nativeUVCandidate);if(!projected.ok)return projected;
 const groups=coplanarFaceGroups(mesh),plane=groups[fixed.fi],touched=report.faceIslands.flatMap((id,fi)=>id===fixedId||id===movingId?[fi]:[]);
 if(touched.some(fi=>groups[fi]!==plane||new Set(mesh.faces[fi]).size!==mesh.faces[fi].length))return {ok:false,reason:'Stitch UVs currently needs two coplanar flat islands'};
 const canonical=candidate.glbPassthrough.uvCorners;let magnitude=1;
 for(const face of previous.uvCorners)for(const p of face)for(const v of p)magnitude=Math.max(magnitude,Math.abs(v));
 const normalized=previous.uvCorners.map(f=>f.map(p=>p.map(v=>v/magnitude)));
 function frame(island,owner){
  const [a,b]=endpoints(canonical,owner),[x,y]=endpoints(normalized,owner),d=b.map((v,k)=>v-a[k]),e=y.map((v,k)=>v-x[k]),length=d[0]*d[0]+d[1]*d[1];
  const ids=report.faceIslands.flatMap((id,fi)=>id===island?[fi]:[]),bounds=importedUVIslandBounds(normalized,ids),tolerance=Math.max(bounds.maxU-bounds.minU,bounds.maxV-bounds.minV)*1e-10;
  if(!(length>0)||!Math.hypot(...e)||!tolerance)return null;
  for(const sign of [1,-1]){
   const map=p=>{const du=p[0]-a[0],dv=p[1]-a[1],u=(du*d[0]+dv*d[1])/length,v=(d[0]*dv-d[1]*du)/length*sign;return [x[0]+u*e[0]-v*e[1],x[1]+u*e[1]+v*e[0]];};
   if(ids.every(fi=>canonical[fi].every((p,j)=>{const q=map(p),r=normalized[fi][j];return q.every(Number.isFinite)&&Math.hypot(q[0]-r[0],q[1]-r[1])<=tolerance;})))return {map,tolerance};
  }
  return null;
 }
 const anchor=frame(fixedId,fixed);if(!anchor||!frame(movingId,moving))return {ok:false,reason:'Stitch UVs needs planar charts with uniform scale and no internal distortion'};
 // Exact native connectivity uses vertex IDs, not geometric proximity. Snap
 // shared corners to the retained chart's ORIGINAL values after the fit check.
 const shared=new Map();
 for(let fi=0;fi<mesh.faces.length;fi++)if(report.faceIslands[fi]===fixedId)mesh.faces[fi].forEach((id,j)=>{
  const p=previous.uvCorners[fi][j],old=shared.get(id);shared.set(id,shared.has(id)&&(!old||old.some((v,k)=>v!==p[k]))?null:p);
 });
 const corners=previous.uvCorners.map((face,fi)=>report.faceIslands[fi]!==movingId?face:face.map((p,j)=>{
  const q=anchor.map(canonical[fi][j]),id=mesh.faces[fi][j];
  if(shared.has(id)){const exact=shared.get(id);if(!exact||Math.hypot(q[0]-exact[0]/magnitude,q[1]-exact[1]/magnitude)>anchor.tolerance)return null;return [...exact];}
  return q.map(v=>v*magnitude);
 }));
 if(corners.some(face=>face.some(p=>!p||p.some(v=>!Number.isFinite(v)))))return {ok:false,reason:'Stitch UVs could not align the shared boundary safely'};
 const ids=new Map(),faceIslands=report.faceIslands.map(id=>{const merged=id===movingId?fixedId:id;if(!ids.has(merged))ids.set(merged,ids.size);return ids.get(merged);}),joined={islandCount:ids.size,faceIslands};
 const packed=packedLayout(corners,joined);if(packed.reason)return {ok:false,reason:packed.reason};
 const check=inspectImportedUV(mesh,{...previous,uvCorners:packed.uvCorners},topologySignature);
 if(check.state!=='ready'||check.faceIslands.some((id,fi)=>id!==faceIslands[fi]))return {ok:false,reason:'Stitch UVs would change an unrelated island connection'};
 return {...commitNativeUV(object,mesh,topologySignature,history,packed.uvCorners),islandCount:check.islandCount};
}
// Equal average UV area per Base surface area; island centres/orientation stay fixed.
// This does not remove internal stretch or overlap. Pack all remains a separate action.
export function equalizeImportedUVDensity(object,mesh,topologySignature,history,scope){
 if(!Array.isArray(mesh?.faces)||!mesh.faces.length||mesh.faces.some(face=>!Array.isArray(face)||face.length<3))return {ok:false,reason:'Equalize density needs valid Base faces'};
 if(!scope||scope.payload!==object?.glbPassthrough||scope.island!=null&&!Number.isInteger(scope.island))return {ok:false,reason:'Refresh the UV layout before equalizing density'};
 return editImportedUV(object,mesh,topologySignature,history,{kind:'density'},scope.island==null?undefined:scope);
}
function densityLayout(mesh,payload,report,faceTriangles=null){
 const refuse=()=>({reason:'Equalize density needs non-degenerate UVs and finite planar Base faces'});
 const count=report.islandCount;if(count<1||count>4096)return {reason:'Equalize density supports 1–4096 UV islands'};
 const faces=Array.from({length:count},()=>[]);report.faceIslands.forEach((id,fi)=>faces[id].push(fi));
 const bounds=faces.map(ids=>importedUVIslandBounds(payload.uvCorners,ids));
 let worldMagnitude=0,uvMagnitude=0;
 for(const face of mesh.faces)for(const id of face){const p=mesh.vertices?.[id];if(!Number.isInteger(id)||!p||!['x','y','z'].every(k=>Number.isFinite(p[k])))return refuse();worldMagnitude=Math.max(worldMagnitude,Math.abs(p.x),Math.abs(p.y),Math.abs(p.z));}
 for(const b of bounds)for(const v of Object.values(b))uvMagnitude=Math.max(uvMagnitude,Math.abs(v));
 if(!worldMagnitude||!uvMagnitude)return refuse();
 const worldArea=Array(count).fill(0),uvArea=Array(count).fill(0);
 for(let fi=0;fi<mesh.faces.length;fi++){
  const face=mesh.faces[fi];if(face.length<3||new Set(face).size!==face.length)return refuse();
  const points=face.map(id=>{const p=mesh.vertices[id];return [p.x/worldMagnitude,p.y/worldMagnitude,p.z/worldMagnitude];});
  const origin=points[0],local=points.map(p=>p.map((v,k)=>v-origin[k])),normal=[0,0,0];
  for(let i=1;i<local.length-1;i++){const a=local[i],b=local[i+1];normal[0]+=a[1]*b[2]-a[2]*b[1];normal[1]+=a[2]*b[0]-a[0]*b[2];normal[2]+=a[0]*b[1]-a[1]*b[0];}
  let area=Math.hypot(...normal),extent=0;for(const p of local)extent=Math.max(extent,Math.hypot(...p));
  if(!(area>0)||!Number.isFinite(area)||!faceTriangles&&local.some(p=>Math.abs(p.reduce((sum,v,k)=>sum+v*(normal[k]/area),0))>extent*1e-7))return refuse();
  // Face atlas alone can measure warped polygons using the original preview's
  // validated triangles. The standalone density command retains its planar rule.
  if(faceTriangles){
   area=0;
   for(const [ia,ib,ic] of faceTriangles[fi]){const a=local[ia],b=local[ib].map((v,k)=>v-a[k]),c=local[ic].map((v,k)=>v-a[k]),value=Math.hypot(b[1]*c[2]-b[2]*c[1],b[2]*c[0]-b[0]*c[2],b[0]*c[1]-b[1]*c[0]);if(!(value>0)||!Number.isFinite(value))return {reason:`Face ${fi+1} has a collapsed surface triangle`};area+=value;}
   if(!(area>0)||!Number.isFinite(area))return {reason:`Face ${fi+1} has no finite surface area`};
  }
  const uv=payload.uvCorners[fi].map(p=>p.map(v=>v/uvMagnitude)),start=uv[0];let signed=0;
  for(let i=1;i<uv.length-1;i++)signed+=(uv[i][0]-start[0])*(uv[i+1][1]-start[1])-(uv[i][1]-start[1])*(uv[i+1][0]-start[0]);
  if(!Number.isFinite(signed)||signed===0)return refuse();
  const id=report.faceIslands[fi];worldArea[id]+=area;uvArea[id]+=Math.abs(signed);
 }
 const target=uvArea.reduce((a,b)=>a+b,0)/worldArea.reduce((a,b)=>a+b,0);
 const scales=uvArea.map((area,id)=>Math.sqrt(target/(area/worldArea[id])));
 if(scales.some(s=>!Number.isFinite(s)||s<=0))return refuse();
 // An already-equal layout is a real no-op, including after roundoff on repeat.
 if(scales.every(s=>Math.abs(s-1)<=1e-12))return {uvCorners:payload.uvCorners};
 const centres=bounds.map(b=>[b.minU/2+b.maxU/2,b.minV/2+b.maxV/2]);
 const uvCorners=payload.uvCorners.map((face,fi)=>{const id=report.faceIslands[fi],centre=centres[id];return face.map(p=>p.map((v,k)=>centre[k]+(v-centre[k])*scales[id]));});
 if(uvCorners.some(face=>face.some(p=>p.some(v=>!Number.isFinite(v)||!Number.isFinite(Math.fround(v))))))return {reason:'Equalizing density exceeds the export coordinate range'};
 if(uvCorners.some((face,fi)=>face.some((p,j)=>{const a=payload.uvCorners[fi][j],b=payload.uvCorners[fi][(j+1)%face.length],q=face[(j+1)%face.length];return (a[0]!==b[0]||a[1]!==b[1])&&p[0]===q[0]&&p[1]===q[1]||(Math.fround(a[0])!==Math.fround(b[0])||Math.fround(a[1])!==Math.fround(b[1]))&&Math.fround(p[0])===Math.fround(q[0])&&Math.fround(p[1])===Math.fround(q[1]);})))return {reason:'Equalizing density would collapse an existing UV edge'};
 return {uvCorners};
}
// Deterministic grid packing, not an optimal atlas solver. One common scale
// preserves existing relative UV density; island bounds stay in separate cells.
function packedLayout(uvCorners,report,spacing){
 const count=report.islandCount;if(count<1||count>4096)return {reason:'Pack all supports 1–4096 UV islands'};
 const faces=Array.from({length:count},()=>[]);report.faceIslands.forEach((id,fi)=>faces[id].push(fi));
 const bounds=faces.map(ids=>importedUVIslandBounds(uvCorners,ids));let magnitude=0;
 for(const b of bounds)for(const value of Object.values(b))magnitude=Math.max(magnitude,Math.abs(value));
 if(!magnitude)return {reason:'UV islands need extent to pack'};
 const normalized=bounds.map(b=>({minU:b.minU/magnitude,minV:b.minV/magnitude,width:b.maxU/magnitude-b.minU/magnitude,height:b.maxV/magnitude-b.minV/magnitude}));
 if(normalized.some(b=>!b.width&&!b.height))return {reason:'A UV island has no packable extent'};
 const width=Math.max(...normalized.map(b=>b.width)),height=Math.max(...normalized.map(b=>b.height));let best=null;
 // Keep accepted small layouts exact. Dense atlases reserve ~20% per axis for
 // gaps instead of exhausting the tile with a fixed 2% gap per island.
 const gap=spacing?spacing.gutter/spacing.mapSize:count<=128?.02:.2/Math.ceil(Math.sqrt(count));
 const margin=spacing?Math.max(.02,gap):.02,available=1-2*margin;
 for(let columns=count;columns>=1;columns--){
  const rows=Math.ceil(count/columns),cellWidth=(available-(columns-1)*gap)/columns,cellHeight=(available-(rows-1)*gap)/rows;
  if(cellWidth<=0||cellHeight<=0)continue;
  const scale=Math.min(width?cellWidth/width:Infinity,height?cellHeight/height:Infinity);
  if(Number.isFinite(scale)&&scale>0&&(!best||scale>best.scale*(1+32*Number.EPSILON)))best={columns,rows,cellWidth,cellHeight,scale};
 }
 if(!best)return {reason:'UV island scale is out of range'};
 // Try height-sorted shelves alongside the accepted grid. Bounded 24-pass
 // scale search; retain grid unless shelves increase the common scale.
 const order=normalized.map((b,id)=>({...b,id})).sort((a,b)=>b.height-a.height||b.width-a.width||a.id-b.id);
 function shelves(scale){
  let x=0,y=0,rowHeight=0;const placements=Array(count);
  for(const b of order){const w=b.width*scale,h=b.height*scale;
   if(w>available||h>available)return null;
   if(x+w>available){y+=rowHeight+gap;x=0;rowHeight=0;}
   if(y+h>available)return null;
   placements[b.id]={u:margin+x+w/2,v:margin+y+h/2};x+=w+gap;rowHeight=Math.max(rowHeight,h);
  }
  return placements;
 }
 let low=best.scale,high=Math.min(width?available/width:Infinity,height?available/height:Infinity),shelf=null;
 for(let pass=0;pass<24;pass++){const scale=(low+high)/2,placed=shelves(scale);if(placed){low=scale;shelf=placed;}else high=scale;}
 if(shelf&&low>best.scale*(1+1e-9))best={...best,scale:low,placements:shelf};
 // Opt-in: try 90° orientations in each grid cell. Keep the accepted unrotated
 // grid/shelf result unless this improves the common island scale.
 if(spacing?.rotate)for(let columns=count;columns>=1;columns--){
  const rows=Math.ceil(count/columns),cellWidth=(available-(columns-1)*gap)/columns,cellHeight=(available-(rows-1)*gap)/rows;
  if(cellWidth<=0||cellHeight<=0)continue;
  const rotations=normalized.map(b=>{
   const plain=Math.min(b.width?cellWidth/b.width:Infinity,b.height?cellHeight/b.height:Infinity);
   const turned=Math.min(b.height?cellWidth/b.height:Infinity,b.width?cellHeight/b.width:Infinity);
   return turned>plain*(1+32*Number.EPSILON);
  });
  const scale=Math.min(...normalized.map((b,id)=>{const w=rotations[id]?b.height:b.width,h=rotations[id]?b.width:b.height;return Math.min(w?cellWidth/w:Infinity,h?cellHeight/h:Infinity);}));
  if(Number.isFinite(scale)&&scale>best.scale*(1+1e-9))best={columns,rows,cellWidth,cellHeight,scale,rotations};
 }
 const result=uvCorners.map((face,fi)=>{const id=report.faceIslands[fi],b=normalized[id],u=best.placements?best.placements[id].u:margin+(id%best.columns)*(best.cellWidth+gap)+best.cellWidth/2,v=best.placements?best.placements[id].v:margin+Math.floor(id/best.columns)*(best.cellHeight+gap)+best.cellHeight/2;return face.map(([x,y])=>{const dx=x/magnitude-b.minU-b.width/2,dy=y/magnitude-b.minV-b.height/2;return best.rotations?.[id]?[u-dy*best.scale,v+dx*best.scale]:[u+dx*best.scale,v+dy*best.scale];});});
 // Refuse numeric collapse of any existing island extent rather than losing it.
 if(faces.some((ids,id)=>{const b=importedUVIslandBounds(result,ids),old=bounds[id];return old.maxU>old.minU&&b.maxU===b.minU||old.maxV>old.minV&&b.maxV===b.minV;}))return {reason:'UV packing exceeds the coordinate range'};
 if(result.some((face,fi)=>face.some((uv,j)=>{const k=(j+1)%face.length,a=uvCorners[fi][j],b=uvCorners[fi][k],next=face[k];return (a[0]!==b[0]||a[1]!==b[1])&&uv[0]===next[0]&&uv[1]===next[1]||(Math.fround(a[0])!==Math.fround(b[0])||Math.fround(a[1])!==Math.fround(b[1]))&&Math.fround(uv[0])===Math.fround(next[0])&&Math.fround(uv[1])===Math.fround(next[1]);})))return {reason:'UV packing would collapse an existing UV edge'};
 return {uvCorners:result};
}
function editImportedUV(object,mesh,topologySignature,history,operation,scope){
 if(!object||object.locked||object.kind==='reference'||object.sourceId||object.booleanRecipe||object.arrayRecipe||object.curveProfile||object.glbPassthrough?.version!==1||!['glb','boxlab'].includes(object.glbPassthrough?.source))return {ok:false,reason:'Select an independent UV mesh'};
 const report=inspectImportedUV(mesh,object.glbPassthrough,topologySignature);
 if(report.state!=='ready'||report.missingFaces||report.mappedFaces!==report.faces)return {ok:false,reason:'Complete matching UVs are required'};
 const previous=object.glbPassthrough;
 let selectedFaces=null,centreU=.5,centreV=.5;
 if(scope!==undefined){
  if(scope?.payload!==previous||!Number.isInteger(scope.island)||scope.island<0||scope.island>=report.islandCount)return {ok:false,reason:'Select the UV island again'};
  selectedFaces=report.faceIslands.flatMap((id,fi)=>id===scope.island?[fi]:[]);
  if(!selectedFaces.length)return {ok:false,reason:'Select the UV island again'};
  const centre=importedUVIslandCentre(previous.uvCorners,selectedFaces);
  if(!centre)return {ok:false,reason:'Select the UV island again'};
  [centreU,centreV]=centre;
 }
 let fit=null;
 if(operation.kind==='fit'){
  const bounds=importedUVIslandBounds(previous.uvCorners,selectedFaces);
  const magnitude=Math.max(1,...Object.values(bounds).map(Math.abs));
  const span=Math.max(bounds.maxU/magnitude-bounds.minU/magnitude,bounds.maxV/magnitude-bounds.minV/magnitude);
  if(!span)return {ok:false,reason:'The selected UV island has no extent to fit'};
  // Avoid repeated history from floating-point noise after an already-fitted island.
  if(magnitude===1&&Math.abs(span-.96)<=8*Number.EPSILON&&Math.abs(centreU-.5)<=8*Number.EPSILON&&Math.abs(centreV-.5)<=8*Number.EPSILON)return {ok:true,changed:false,selectedFaces};
  fit={magnitude,span,minU:bounds.minU/magnitude,minV:bounds.minV/magnitude,width:bounds.maxU/magnitude-bounds.minU/magnitude,height:bounds.maxV/magnitude-bounds.minV/magnitude};
 }
 const packing=operation.kind==='pack'?packedLayout(previous.uvCorners,report,operation.spacing):operation.kind==='density'?densityLayout(mesh,previous,report):null;
 if(packing?.reason)return {ok:false,reason:packing.reason};
 const selected=selectedFaces&&new Set(selectedFaces);
 const uvCorners=packing?packing.uvCorners:previous.uvCorners.map((face,fi)=>selected&&!selected.has(fi)?face:face.map(([u,v])=>{
  if(fit)return [.5+((u/fit.magnitude-fit.minU)/fit.span-fit.width/fit.span/2)*.96,.5+((v/fit.magnitude-fit.minV)/fit.span-fit.height/fit.span/2)*.96];
  if(operation.kind==='angle')return rotateImportedUVPoint([u,v],[centreU,centreV],operation.degrees);
  if(operation.kind==='move')return [u+operation.u,v+operation.v];
  if(operation.kind==='scale')return operation.factor===1?[u,v]:[centreU+(u-centreU)*operation.factor,centreV+(v-centreV)*operation.factor];
  if(!selected)return operation==='u'?[1-u,v]:operation==='v'?[u,1-v]:[1-v,u];
  return operation==='u'?[centreU+(centreU-u),v]:operation==='v'?[u,centreV+(centreV-v)]:[centreU+(centreV-v),centreV+(u-centreU)];
 }));
 if(uvCorners.some(face=>face.some(uv=>!uv.every(Number.isFinite))))return {ok:false,reason:'UV transform exceeds the coordinate range'};
 if(operation.kind==='density'){
  const nextReport=inspectImportedUV(mesh,{...previous,uvCorners},topologySignature);
  if(nextReport.state!=='ready'||nextReport.faceIslands.some((id,i)=>id!==report.faceIslands[i]))return {ok:false,reason:'Equalizing density would change UV island connectivity'};
 }
 if(operation.kind==='pack'&&uvCorners.every((face,i)=>face.every((uv,j)=>uv.every((value,k)=>Math.abs(value-previous.uvCorners[i][j][k])<=32*Number.EPSILON))))return selectedFaces?{ok:true,changed:false,selectedFaces}:{ok:true,changed:false};
 if(uvCorners.every((face,i)=>face.every((uv,j)=>uv.every((value,k)=>value===previous.uvCorners[i][j][k]))))return selectedFaces?{ok:true,changed:false,selectedFaces}:{ok:true,changed:false};
 if(!history?.capture||!history?.checkpointSnapshot)return {ok:false,reason:'Scene history is not ready'};
 const next={...previous,uvCorners};
 // Imported tangents describe the old UV basis; never export them as current.
 delete next.tangentCorners;delete next.tangentTopologySignature;delete next.tangentGeometrySignature;
 const before=history.capture();
 if(!before||!history.checkpointSnapshot(before,mesh))return {ok:false,reason:'Could not record the UV edit'};
 object.glbPassthrough=next;
 return selectedFaces?{ok:true,changed:true,selectedFaces}:{ok:true,changed:true};
}

// Native BoxLab UVs reuse the established read-only resource/history transport,
// with explicit boxlab provenance; they never impersonate an imported GLB.
export function createPlanarUV(object,mesh,topologySignature,history,plane){
 const axes={xy:['x','y'],xz:['x','z'],yz:['y','z']}[plane];
 if(!['xy','xz','yz'].includes(plane))return {ok:false,reason:'Choose planar UV axes XY, XZ or YZ'};
 const error=nativeUVTargetError(object,mesh,topologySignature);if(error)return {ok:false,reason:error};
 const values=[];
 for(const face of mesh.faces){
  if(!Array.isArray(face)||face.length<3)return {ok:false,reason:'Invalid mesh faces'};
  const corners=[];
  for(const id of face){const vertex=mesh.vertices[id];if(!Number.isInteger(id)||!vertex||!['x','y','z'].every(axis=>Number.isFinite(vertex[axis])))return {ok:false,reason:'Invalid mesh coordinates'};corners.push(axes.map(axis=>vertex[axis]));}
  values.push(corners);
 }
 // Normalize before subtracting so large/tiny finite coordinates stay safe.
 let magnitude=0;for(const face of values)for(const p of face)for(const v of p)magnitude=Math.max(magnitude,Math.abs(v));
 if(!magnitude)return {ok:false,reason:'This projection plane has no extent'};
 let minU=Infinity,maxU=-Infinity,minV=Infinity,maxV=-Infinity;
 for(const face of values)for(const [u,v] of face){minU=Math.min(minU,u/magnitude);maxU=Math.max(maxU,u/magnitude);minV=Math.min(minV,v/magnitude);maxV=Math.max(maxV,v/magnitude);}
 const width=maxU-minU,height=maxV-minV,span=Math.max(width,height);
 if(!span)return {ok:false,reason:'This projection plane has no extent'};
 const uvCorners=values.map(face=>face.map(([u,v])=>[.5+((u/magnitude-minU)/span-width/span/2)*.96,.5+((v/magnitude-minV)/span-height/span/2)*.96]));
 return commitNativeUV(object,mesh,topologySignature,history,uvCorners);
}
function nativeUVTargetError(object,mesh,topologySignature){
 if(!object||object.locked||object.kind==='reference'||object.sourceId||object.booleanRecipe||object.arrayRecipe||object.curveProfile||object.materials||object.textures||mesh?.uvs||mesh?.faceUVs||mesh?.uvLayers||(object.settings?.meshRelax>0||object.settings?.meshSmooth>0)||object.settings?.subd||Object.values(object.settings?.mirror||{}).some(Boolean)||object.glbPassthrough&&(object.glbPassthrough.source!=='boxlab'||object.glbPassthrough.version!==1))return 'UV projection requires a plain independent Base mesh';
 if(typeof topologySignature!=='function'||!mesh?.faces?.length||!mesh?.vertices?.length)return 'UV projection is not ready';
 return null;
}
// Preview and Apply share validation and sampling. Apply rebuilds the plan
// against the exact current payload instead of accepting preview pixels as data.
export function relaxNativeUVIsland(object,mesh,signature,history,scope,settings){
 const refuse=reason=>({reason});
 const error=nativeUVTargetError(object,mesh,signature);if(error)return refuse(error);
 const payload=object.glbPassthrough;
 if(payload?.source!=='boxlab'||payload!==scope?.payload||!Number.isInteger(scope.island))return refuse('Select a current native UV island.');
 if(object.colourPaint||object.roughnessPaint||object.metalnessPaint||object.opacityPaint||object.normalPaint||object.paint||Object.keys(payload).some(k=>!['version','source','uvTopologySignature','uvCorners'].includes(k)))return refuse('Relax is for unpainted native UVs. No paint or maps were changed.');
 const report=inspectImportedUV(mesh,payload,signature,{includeEdgeOwners:true});
 const plan=planUVRelax(mesh,payload,report,scope.island);
 if(plan.reason||settings===undefined)return plan;
 const sample=settings.kind==='tweak'?plan.tweak(settings):plan.sample(settings.amount,settings.pins);
 if(sample.reason||!sample.changed)return sample;
 const next=inspectImportedUV(mesh,{...payload,uvCorners:sample.uvCorners},signature);
 if(next.state!=='ready'||next.faceIslands.some((id,i)=>id!==report.faceIslands[i]))return refuse('Relax would change UV island connectivity.');
 const result=commitNativeUV(object,mesh,signature,history,sample.uvCorners);
 return {...result,selectedFaces:plan.faces};
}
// Explicit oriented anchors remove the ambiguity of matching symmetric charts.
// Traverse only UV-joined manifold half-edges and require a complete bijection
// of polygon cycles and mesh vertices. No geometric nearest-neighbour guessing.
export function cloneNativeUVIsland(object,mesh,signature,history,scope,{apply=false,share=false}={}){
 const fail=reason=>({ok:false,reason}),error=nativeUVTargetError(object,mesh,signature);
 if(error)return fail(error);
 const payload=object.glbPassthrough;
 if(payload!==scope?.payload||payload?.source!=='boxlab'||Object.keys(payload).some(k=>!['version','source','uvTopologySignature','uvCorners'].includes(k)))return fail('Choose current native UVs.');
 if(object.colourPaint||object.roughnessPaint||object.metalnessPaint||object.opacityPaint||object.normalPaint||object.paint)return fail('Clone is for unpainted native UVs.');
 const faces=mesh.faces,uvs=payload.uvCorners;
 if(faces.length>512||faces.reduce((n,f)=>n+f.length,0)>2048)return fail('Clone supports up to 512 faces / 2048 corners.');
 const report=inspectImportedUV(mesh,payload,signature,{includeEdgeOwners:true});
 if(report.state!=='ready'||report.missingFaces||report.outsideCorners||report.nonManifoldEdges)return fail('Clone needs complete manifold UVs in tile 0–1.');
 const overlap=measureUVOverlap(payload,report,{pairLimit:24000});
 if(overlap?.state!=='ready'||overlap.faces)return fail('Clone needs an initially non-overlapping UV layout.');
 const {source,target}=scope;
 const valid=a=>Number.isInteger(a?.face)&&Number.isInteger(a?.corner)&&faces[a.face]?.length>a.corner&&a.corner>=0;
 if(!valid(source)||!valid(target))return fail('Choose an explicit source and target corner.');
 const sIsland=report.faceIslands[source.face],tIsland=report.faceIslands[target.face];
 if(sIsland===tIsland)return fail('Choose a different target island.');
 const sFaces=report.faceIslands.flatMap((id,i)=>id===sIsland?[i]:[]),tFaces=report.faceIslands.flatMap((id,i)=>id===tIsland?[i]:[]);
 if(sFaces.length!==tFaces.length)return fail('Islands must have matching face counts.');
 const members=new Set([...sFaces,...tFaces]);
 for(const fi of members){
  const poly=faces[fi],uv=uvs[fi];
  if(poly.length<3||poly.length>4||new Set(poly).size!==poly.length)return fail('Clone supports triangle and quad charts.');
  const cross=(a,b,c)=>(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]),sign=Math.sign(cross(...uv.slice(0,3)));
  if(!sign||uv.some((_,j)=>sign*cross(uv[j],uv[(j+1)%uv.length],uv[(j+2)%uv.length])<=1e-12||sign*cross(...[uv[j],uv[(j+1)%uv.length],uv[(j+2)%uv.length]].map(p=>p.map(Math.fround)))<=1e-12))return fail('Clone needs non-collapsed convex UV faces.');
 }
 const sv=new Set(sFaces.flatMap(fi=>faces[fi])),tv=new Set(tFaces.flatMap(fi=>faces[fi]));
 if(sv.size!==tv.size||[...sv].some(v=>tv.has(v)))return fail('Choose distinct charts with matching vertex counts and no shared mesh vertices.');
 const mod=(x,n)=>(x%n+n)%n,same=(a,b)=>a[0]===b[0]&&a[1]===b[1];
 const adjacent=(fi,j)=>{
  const f=faces[fi],a=f[j],b=f[(j+1)%f.length],uses=report.edgeOwners.get(a<b?a+':'+b:b+':'+a);
  if(uses?.length!==2)return null;
  const other=uses.find(u=>u.fi!==fi);
  if(!other||other.a!==b||other.b!==a)return false;
  return same(uvs[fi][j],uvs[other.fi][(other.i+1)%faces[other.fi].length])&&same(uvs[fi][(j+1)%f.length],uvs[other.fi][other.i])?other:null;
 };
 const forward=new Map(),backward=new Map(),vertexMap=new Map(),vertexBack=new Map(),pending=[[source.face,target.face,source.corner,target.corner]],corners=uvs.slice();
 for(let q=0;q<pending.length;q++){
  const [sf,tf,sc,tc]=pending[q],a=faces[sf],b=faces[tf];
  if(report.faceIslands[sf]!==sIsland||report.faceIslands[tf]!==tIsland||a.length!==b.length)return fail('Chart polygon cycles do not match.');
  const n=a.length,offset=mod(tc-sc,n);
  if(forward.has(sf)){const prev=forward.get(sf);if(prev.tf!==tf||prev.offset!==offset)return fail('Inconsistent oriented face correspondence.');continue;}
  if(backward.has(tf))return fail('Chart mapping is not one-to-one.');
  forward.set(sf,{tf,offset});backward.set(tf,sf);
  corners[tf]=new Array(n);
  for(let j=0;j<n;j++){
   const k=mod(j+offset,n),x=a[j],y=b[k];
   if(vertexMap.has(x)&&vertexMap.get(x)!==y||vertexBack.has(y)&&vertexBack.get(y)!==x)return fail('Inconsistent chart vertex correspondence.');
   vertexMap.set(x,y);vertexBack.set(y,x);corners[tf][k]=uvs[sf][j].slice();
   const sa=adjacent(sf,j),ta=adjacent(tf,k);
   if(sa===false||ta===false||!!sa!==!!ta)return fail('Chart seams or oriented edge adjacency differ.');
   if(sa)pending.push([sa.fi,ta.fi,sa.i,ta.i]);
  }
 }
 if(forward.size!==sFaces.length||backward.size!==tFaces.length||vertexMap.size!==sv.size)return fail('Could not prove the complete chart correspondence.');
 const next=inspectImportedUV(mesh,{...payload,uvCorners:corners},signature);
 if(next.state!=='ready'||next.faceIslands.some((id,i)=>id!==report.faceIslands[i]))return fail('Clone would join or split an existing chart.');
 const shared=measureUVOverlap({...payload,uvCorners:corners},next,{pairLimit:24000});
 if(shared?.state!=='ready'||shared.faces!==sFaces.length+tFaces.length)return fail('Could not verify only the selected chart overlap.');
 if(!apply)return {ok:true,uvCorners:corners,sourceFaces:sFaces,targetFaces:tFaces};
 if(!share)return fail('Confirm intentionally shared / overlapping UVs.');
 return {...commitNativeUV(object,mesh,signature,history,corners),targetFaces:tFaces};
}
// Only createNativeUVCandidate can access this token. Scene projections still
// require their original checkpoint; creation stages a private payload before Add.
const nativeUVCandidate=Symbol('native UV candidate');
export function createNativeUVCandidate(mesh,projection){
 const project={box:createBoxUV,xz:(o,m,s,h)=>createPlanarUV(o,m,s,h,'xz'),cylinder:createCylinderUV,sphere:createSphereUV,torus:createTorusUV}[projection];
 if(!project)throw new Error('This shape has no automatic UV projection yet');
 const candidate={},result=project(candidate,mesh,meshTopologySignature,nativeUVCandidate);
 if(!result.ok)throw new Error(result.reason);
 return candidate.glbPassthrough;
}
function commitNativeUV(object,mesh,topologySignature,history,uvCorners,preserveImport=false){
 if(uvCorners.some(face=>face.some(p=>!p.every(Number.isFinite))))return {ok:false,reason:'UV projection exceeds the coordinate range'};
 const signature=topologySignature(mesh);if(typeof signature!=='string'||!signature)return {ok:false,reason:'Topology signature is not ready'};
 const previous=object.glbPassthrough;
 if(previous?.uvTopologySignature===signature&&JSON.stringify(previous.uvCorners)===JSON.stringify(uvCorners))return {ok:true,changed:false};
 if(history!==nativeUVCandidate){
  if(!history?.capture||!history?.checkpointSnapshot)return {ok:false,reason:'Scene history is not ready'};
  const before=history.capture();if(!before||!history.checkpointSnapshot(before,mesh))return {ok:false,reason:'Could not record UV projection'};
 }
 // Auto Unwrap replaces only the UV channel of a texture-free import. GLB
 // tangents depend on the old UVs; NOM resources have their own strict schema.
 object.glbPassthrough=preserveImport?previous.source==='nomad'?{...previous,uvTopologySignature:signature,uvCorners}:{...previous,uvTopologySignature:signature,uvCorners,tangentCorners:null,tangentTopologySignature:null,tangentGeometrySignature:null}:{version:1,source:'boxlab',uvTopologySignature:signature,uvCorners};
 return {ok:true,changed:true};
}

// Both atlases stage original Box projections, density and packing privately.
// Coplanar mode only restricts the existing UV inspector's connectivity owner.
export function createFaceAtlasUV(object,mesh,topologySignature,history,owner=globalThis.__boxlabExportAs){
 return createAtlasUV(object,mesh,topologySignature,history,owner,false);
}
export function createCoplanarAtlasUV(object,mesh,topologySignature,history,owner=globalThis.__boxlabExportAs,maxAngle=0){
 return createAtlasUV(object,mesh,topologySignature,history,owner,true,maxAngle);
}
// Facegroup charts reuse native UV validation, density, packing and ONE checkpoint.
export async function createFacegroupAtlasUV(object,mesh,topologySignature,history,owner=globalThis.__boxlabExportAs,options={}){
 const error=nativeUVTargetError(object,mesh,topologySignature);if(error)return {ok:false,reason:error};
 if(object.colourPaint||object.roughnessPaint||object.metalnessPaint||object.opacityPaint)return {ok:false,reason:'Clear paint before Facegroup unwrap; existing paint is retained'};
 const signature=JSON.stringify([mesh.vertices,mesh.faces,mesh.faceGroups]),previous=object.glbPassthrough;
 const plan=planFacegroupSeams(mesh);if(!plan.ok)return plan;
 const flat=await unwrapFacegroupCharts(mesh,plan,options);if(!flat.ok)return flat;
 if(options.cancelled?.()||JSON.stringify([mesh.vertices,mesh.faces,mesh.faceGroups])!==signature||object.glbPassthrough!==previous)return {ok:false,reason:'Mesh, Facegroups or UVs changed; preview the seams again'};
 const payload={version:1,source:'boxlab',uvTopologySignature:topologySignature(mesh),uvCorners:flat.uvCorners};
 const triangles=faceAtlasTriangles(mesh,payload,owner);if(triangles.reason)return {ok:false,reason:triangles.reason};
 const density=densityLayout(mesh,payload,plan,triangles.triangles);if(density.reason)return {ok:false,reason:density.reason};
 const packed=packedLayout(density.uvCorners,plan);if(packed.reason)return {ok:false,reason:packed.reason};
 const validation=inspectImportedUV(mesh,{...payload,uvCorners:packed.uvCorners},topologySignature);
 if(validation.state!=='ready'||validation.islandCount!==plan.islandCount||validation.faceIslands.some((id,fi)=>id!==plan.faceIslands[fi]))return {ok:false,reason:'UV patch boundaries did not match Facegroups'};
 if(options.cancelled?.()||nativeUVTargetError(object,mesh,topologySignature)||object.colourPaint||object.roughnessPaint||object.metalnessPaint||object.opacityPaint)return {ok:false,reason:'Unwrap cancelled: target is no longer editable'};
 return {...commitNativeUV(object,mesh,topologySignature,history,packed.uvCorners),islandCount:plan.islandCount};
}
function createAtlasUV(object,mesh,topologySignature,history,owner,coplanar,maxAngle=0){
 if(!Number.isFinite(maxAngle)||maxAngle<0||maxAngle>30)return {ok:false,reason:'Choose an Auto atlas join angle from 0 to 30 degrees'};
 const error=nativeUVTargetError(object,mesh,topologySignature);if(error)return {ok:false,reason:error};
 if(object.colourPaint||object.roughnessPaint||object.metalnessPaint||object.opacityPaint)return {ok:false,reason:'Clear paint before creating a Face atlas; existing paint is retained'};
 if(mesh.faces.length>4096||mesh.faces.reduce((sum,face)=>sum+(Array.isArray(face)?face.length:0),0)>20000)return {ok:false,reason:'Atlas supports up to 4096 faces and 20,000 corners'};
 const candidate={},projected=createBoxUV(candidate,mesh,topologySignature,nativeUVCandidate);
 if(!projected.ok)return projected;
 const grouped=coplanar?coplanarFaceGroups(mesh,maxAngle):null,groups=maxAngle?grouped.groups:grouped,cosine=Math.cos(maxAngle*Math.PI/180);
 const report=coplanar?inspectImportedUV(mesh,candidate.glbPassthrough,topologySignature,{canJoinFaces:(a,b)=>a.a===b.b&&a.b===b.a&&groups[a.fi]===groups[b.fi]&&(!maxAngle||grouped.normals[a.fi].reduce((sum,v,k)=>sum+v*grouped.normals[b.fi][k],0)>=cosine-1e-12)}):{islandCount:mesh.faces.length,faceIslands:mesh.faces.map((_,fi)=>fi)};
 let density=densityLayout(mesh,candidate.glbPassthrough,report);
 if(density.reason==='Equalize density needs non-degenerate UVs and finite planar Base faces'){
  const source=faceAtlasTriangles(mesh,candidate.glbPassthrough,owner);
  if(source.reason)return {ok:false,reason:source.reason};
  density=densityLayout(mesh,candidate.glbPassthrough,report,source.triangles);
 }
 if(density.reason)return {ok:false,reason:density.reason};
 const packed=packedLayout(density.uvCorners,report);
 if(packed.reason)return {ok:false,reason:packed.reason};
 return commitNativeUV(object,mesh,topologySignature,history,packed.uvCorners);
}

// Fixed seed planes (0°) or normal cones avoid accumulated angle/tolerance drift.
// Flat-only mode isolates warped faces. The original inspector still requires
// manifold adjacency and matching Box UV endpoints; angle mode also checks both
// adjacent face normals at the chosen cutoff. No iterative chart relaxation.
function coplanarFaceGroups(mesh,maxAngle=0){
 let magnitude=0;
 for(const face of mesh.faces)for(const id of face){const v=mesh.vertices[id];magnitude=Math.max(magnitude,Math.abs(v.x),Math.abs(v.y),Math.abs(v.z));}
 const seeds=[],large=mesh.faces.length>128,buckets=new Map(),normals=[],cosine=Math.cos(maxAngle*Math.PI/180),step=maxAngle?Math.max(1e-9,2*Math.sin(maxAngle*Math.PI/360)):1e-9;
 const bucketKey=(n,d)=>[...n,d].map(v=>Math.floor(v/step));
 const groups=mesh.faces.map((face,fi)=>{
  const points=face.map(id=>{const v=mesh.vertices[id];return [v.x/magnitude,v.y/magnitude,v.z/magnitude];}),origin=points[0];
  const local=points.map(p=>p.map((v,k)=>v-origin[k])),normal=[0,0,0];
  let extent=0;
  for(let i=0;i<local.length;i++){
   const a=local[i],b=local[(i+1)%local.length];extent=Math.max(extent,...a.map(Math.abs));
   normal[0]+=a[1]*b[2]-a[2]*b[1];normal[1]+=a[2]*b[0]-a[0]*b[2];normal[2]+=a[0]*b[1]-a[1]*b[0];
  }
  const length=Math.hypot(...normal);if(!length||!Number.isFinite(length))return fi;
  const n=normal.map(v=>v/length),dot=(a,b)=>a.reduce((sum,v,k)=>sum+v*b[k],0);
  normals[fi]=n;
  if(!maxAngle&&local.some(p=>Math.abs(dot(p,n))>extent*1e-10))return fi;
  let candidates=seeds,key;
  if(large){
   key=bucketKey(n,maxAngle?0:dot(origin,n));const found=[];
   // Fixed lookup/comparison work: overloaded buckets conservatively leave
   // additional charts separate rather than scan a quadratic list of planes.
   lookup:for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++)for(let c=-1;c<=1;c++)for(let d=maxAngle?0:-1;d<=(maxAngle?0:1);d++){
    const list=buckets.get([key[0]+a,key[1]+b,key[2]+c,key[3]+d].join(':'))||[];
    for(const seed of list){found.push(seed);if(found.length===64)break lookup;}
   }
   candidates=found.sort((a,b)=>a.fi-b.fi);
  }
  const seed=candidates.find(s=>maxAngle?dot(n,s.n)>=cosine-1e-12:Math.hypot(...n.map((v,k)=>v-s.n[k]))<=1e-10&&points.every(p=>Math.abs(dot(p.map((v,k)=>v-s.origin[k]),s.n))<=Math.min(extent,s.extent)*1e-10));
  if(seed)return seed.fi;
  const next={fi,n,origin,extent};seeds.push(next);
  if(large){const k=key.join(':');if(!buckets.has(k))buckets.set(k,[]);buckets.get(k).push(next);}
  return fi;
 });
 return maxAngle?{groups,normals}:groups;
}

// Borrow triangle ownership from the SAME preview that will display/paint UVs.
// No triangulation, topology edits or persistent triangle metadata here.
function faceAtlasTriangles(mesh,payload,owner){
 if(typeof owner?.buildUVPreviewGeometry!=='function')return {reason:'Warped-face atlas needs the UV preview; try Refresh'};
 let geometry;
 try{
  geometry=owner.buildUVPreviewGeometry(mesh,payload,{faceIndices:true});
  const faces=geometry?.userData?.boxlabTriangleFaces,vertices=geometry?.userData?.boxlabTriangleVertices;
  if(!Array.isArray(faces)||!Array.isArray(vertices)||vertices.length!==faces.length*3)return {reason:'Face atlas could not read the current face triangles'};
  const corners=mesh.faces.map(face=>new Map(face.map((id,i)=>[id,i]))),triangles=mesh.faces.map(()=>[]);
  for(let i=0;i<faces.length;i++){
   const fi=faces[i];if(!Number.isInteger(fi)||!corners[fi])return {reason:'Face atlas received invalid face ownership'};
   const ids=vertices.slice(i*3,i*3+3).map(id=>corners[fi].get(id));
   if(ids.some(id=>!Number.isInteger(id))||new Set(ids).size!==3)return {reason:`Face ${fi+1} has invalid triangle ownership`};
   triangles[fi].push(ids);
  }
  for(let fi=0;fi<triangles.length;fi++){
   if(triangles[fi].length!==mesh.faces[fi].length-2)return {reason:`Face ${fi+1} could not be mapped completely`};
   let direction=0;
   for(const [ia,ib,ic] of triangles[fi]){const [a,b,c]=[ia,ib,ic].map(id=>payload.uvCorners[fi][id]),signed=(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);if(!Number.isFinite(signed)||signed===0||direction&&Math.sign(signed)!==direction)return {reason:`Face ${fi+1} folds or collapses in this projection; simplify that face or use another projection`};direction=Math.sign(signed);}
  }
  return {triangles};
 }catch{return {reason:'Face atlas could not read the current face triangles'};}
 finally{geometry?.dispose();}
}

// Six fixed directional cells. Faces in the same direction share one projection;
// all cells use one scale, preserving proportions and equal world-unit UV density.
export function createBoxUV(object,mesh,topologySignature,history){
 const error=nativeUVTargetError(object,mesh,topologySignature);if(error)return {ok:false,reason:error};
 let magnitude=0;
 for(const face of mesh.faces){
  if(!Array.isArray(face)||face.length<3)return {ok:false,reason:'Invalid mesh faces'};
  for(const id of face){const v=mesh.vertices[id];if(!Number.isInteger(id)||!v||!['x','y','z'].every(k=>Number.isFinite(v[k])))return {ok:false,reason:'Invalid mesh coordinates'};magnitude=Math.max(magnitude,Math.abs(v.x),Math.abs(v.y),Math.abs(v.z));}
 }
 if(!magnitude)return {ok:false,reason:'Box projection requires faces with area'};
 const normalized=mesh.vertices.map(v=>[v.x/magnitude,v.y/magnitude,v.z/magnitude]);
 const min=[Infinity,Infinity,Infinity],max=[-Infinity,-Infinity,-Infinity];
 for(const face of mesh.faces)for(const id of face)normalized[id].forEach((v,k)=>{min[k]=Math.min(min[k],v);max[k]=Math.max(max[k],v);});
 const span=Math.max(...max.map((v,k)=>v-min[k]));if(!span)return {ok:false,reason:'Box projection has no extent'};
 const directions=[{u:2,sign:-1,v:1},{u:2,sign:1,v:1},{u:0,sign:1,v:2,vsign:-1},{u:0,sign:1,v:2},{u:0,sign:1,v:1},{u:0,sign:-1,v:1}];
 const scale=(1/3-.04)/span,uvCorners=[];
 for(const face of mesh.faces){
  const n=[0,0,0];
  for(let j=0;j<face.length;j++){const a=normalized[face[j]],b=normalized[face[(j+1)%face.length]];n[0]+=(a[1]-b[1])*(a[2]+b[2]);n[1]+=(a[2]-b[2])*(a[0]+b[0]);n[2]+=(a[0]-b[0])*(a[1]+b[1]);}
  let axis=0;for(let k=1;k<3;k++)if(Math.abs(n[k])>Math.abs(n[axis]))axis=k;
  if(!Number.isFinite(n[axis])||n[axis]===0)return {ok:false,reason:'Box projection requires non-degenerate faces'};
  const cell=axis*2+(n[axis]<0?1:0),d=directions[cell],cu=(cell%3+.5)/3,cv=(Math.floor(cell/3)+.5)/2;
  const centreU=min[d.u]/2+max[d.u]/2,centreV=min[d.v]/2+max[d.v]/2;
  uvCorners.push(face.map(id=>[cu+(normalized[id][d.u]-centreU)*d.sign*scale,cv+(normalized[id][d.v]-centreV)*(d.vsign||1)*scale]));
 }
 return commitNativeUV(object,mesh,topologySignature,history,uvCorners);
}

// Upright, round aligned rings: unfold measured polygon edge lengths into one
// side strip, with a deterministic existing-vertex seam and separate planar caps.
export function createCylinderUV(object,mesh,topologySignature,history){
 const error=nativeUVTargetError(object,mesh,topologySignature);if(error)return {ok:false,reason:error};
 const used=new Set();let magnitude=0;
 for(const face of mesh.faces){
  if(!Array.isArray(face)||face.length<3)return {ok:false,reason:'Invalid mesh faces'};
  for(const id of face){const v=mesh.vertices[id];if(!Number.isInteger(id)||!v||!['x','y','z'].every(k=>Number.isFinite(v[k])))return {ok:false,reason:'Invalid mesh coordinates'};used.add(id);magnitude=Math.max(magnitude,Math.abs(v.x),Math.abs(v.y),Math.abs(v.z));}
 }
 if(!magnitude)return {ok:false,reason:'Cylinder mapping needs radial and Y extent'};
 const positions=new Map(),columns=new Map();let minY=Infinity,maxY=-Infinity;
 for(const id of used){const v=mesh.vertices[id],p=[v.x/magnitude,v.y/magnitude,v.z/magnitude];positions.set(id,p);minY=Math.min(minY,p[1]);maxY=Math.max(maxY,p[1]);const key=p[0]+':'+p[2];if(!columns.has(key))columns.set(key,{x:p[0],z:p[2],key});}
 const height=maxY-minY;if(!height)return {ok:false,reason:'Cylinder mapping needs Y height'};
 const points=[...columns.values()],cx=points.reduce((s,p)=>s+p.x/points.length,0),cz=points.reduce((s,p)=>s+p.z/points.length,0);
 let radius=0;for(const p of points){p.radius=Math.hypot(p.x-cx,p.z-cz);radius=Math.max(radius,p.radius);}
 if(!radius)return {ok:false,reason:'Cylinder mapping needs radial extent'};
 const ring=points.filter(p=>p.radius>radius*1e-8);
 if(ring.length<3||ring.some(p=>Math.abs(p.radius-radius)>radius*1e-7))return createRevolvedCylinderUV(object,mesh,topologySignature,history,positions);
 let anchor=ring[0];for(const p of ring)if(p.x>anchor.x||p.x===anchor.x&&p.z<anchor.z)anchor=p;
 const start=Math.atan2(anchor.z-cz,anchor.x-cx);
 for(const p of ring){p.angle=Math.atan2(p.z-cz,p.x-cx)-start;if(p.angle<0)p.angle+=2*Math.PI;}
 ring.sort((a,b)=>a.angle-b.angle);let circumference=0;
 for(let i=0;i<ring.length;i++){ring[i].u=circumference;const next=ring[(i+1)%ring.length];circumference+=Math.hypot(next.x-ring[i].x,next.z-ring[i].z);}
 const scale=Math.min(.96/circumference,.54/height,.36/(2*radius)),uvCorners=[];
 if(!Number.isFinite(scale)||scale<=0)return {ok:false,reason:'Cylinder UV scale is out of range'};
 for(const face of mesh.faces){
  const corners=face.map(id=>positions.get(id)),bottom=corners.every(p=>p[1]===minY),top=corners.every(p=>p[1]===maxY);
  if(bottom||top){uvCorners.push(corners.map(p=>[(bottom ? .25 : .75)+(p[0]-cx)*scale,.80+(p[2]-cz)*(bottom?1:-1)*scale]));continue;}
  const angular=corners.map(p=>columns.get(p[0]+':'+p[2]));
  if(angular.some(p=>!Number.isFinite(p.u))||corners.every(p=>p[1]===corners[0][1]))return createRevolvedCylinderUV(object,mesh,topologySignature,history,positions);
  const us=angular.map(p=>p.u);if(Math.max(...us)-Math.min(...us)>circumference/2)for(let i=0;i<us.length;i++)if(us[i]<circumference/2)us[i]+=circumference;
  if(Math.max(...us)>circumference*(1+1e-12)||Math.max(...us)-Math.min(...us)>circumference*(.5+1e-12))return {ok:false,reason:'Cylinder mapping needs an aligned seam column'};
  uvCorners.push(corners.map((p,i)=>[.5-(us[i]-circumference/2)*scale,.30+((p[1]-minY)-height/2)*scale]));
 }
 if(uvCorners.some(face=>{let area=0;for(let i=0;i<face.length;i++){const a=face[i],b=face[(i+1)%face.length];area+=a[0]*b[1]-a[1]*b[0];}return !Number.isFinite(area)||area===0;}))return {ok:false,reason:'Cylinder projection would collapse a face'};
 return commitNativeUV(object,mesh,topologySignature,history,uvCorners);
}

// Cones and applied Y-axis Revolves have a chain of concentric rings, rather
// than constant-radius columns. Recover that chain from the existing Base mesh;
// measured profile distance also unfolds horizontal shoulders and return walls.
// No procedural metadata is changed and ordinary cylinders retain their old UVs.
function createRevolvedCylinderUV(object,mesh,topologySignature,history,positions){
 const refuse=()=>({ok:false,reason:'Cylinder UVs require aligned round rings about world Y (cylinder, cone or upright Revolve)'});
 const tolerance=1e-7,levels=[];
 for(const [id,p] of positions){
  let level=levels.find(row=>Math.abs(row.y-p[1])<tolerance);
  if(!level){level={y:p[1],ids:[]};levels.push(level);}level.ids.push(id);
 }
 const widest=levels.reduce((a,b)=>a.ids.length>b.ids.length?a:b),centre=[0,0];
 for(const id of widest.ids){const p=positions.get(id);centre[0]+=p[0]/widest.ids.length;centre[1]+=p[2]/widest.ids.length;}
 const rings=[],membership=new Map();let radius=0;
 for(const level of levels)for(const id of level.ids){
  const p=positions.get(id),r=Math.hypot(p[0]-centre[0],p[2]-centre[1]);
  let ring=rings.find(row=>Math.abs(row.y-level.y)<tolerance&&Math.abs(row.radius-r)<tolerance);
  if(!ring){ring={y:level.y,radius:r,ids:[],links:new Set()};rings.push(ring);}
  ring.ids.push(id);membership.set(id,ring);radius=Math.max(radius,r);
 }
 if(!(radius>tolerance)||rings.length<2)return refuse();
 let reference=null;
 for(const ring of rings){
  ring.pole=ring.radius<tolerance;
  if(ring.pole){if(ring.ids.length!==1)return refuse();continue;}
  if(ring.ids.length<3)return refuse();
  ring.angular=ring.ids.map(id=>{const p=positions.get(id);return {id,angle:(Math.atan2(p[2]-centre[1],p[0]-centre[0])+2*Math.PI)%(2*Math.PI)};}).sort((a,b)=>a.angle-b.angle);
  if(!reference||ring.radius>reference.radius)reference=ring;
 }
 if(!reference)return refuse();
 const count=reference.ids.length,start=reference.angular[0].angle,angles=new Map();
 for(const ring of rings){
  if(ring.pole)continue;
  if(ring.ids.length!==count)return refuse();
  const columns=new Set();
  for(const p of ring.angular){
   const column=Math.round(((p.angle-start+2*Math.PI)%(2*Math.PI))*count/(2*Math.PI))%count;
   const expected=start+column*2*Math.PI/count,delta=Math.atan2(Math.sin(p.angle-expected),Math.cos(p.angle-expected));
   if(Math.abs(delta)>tolerance||columns.has(column))return refuse();columns.add(column);angles.set(p.id,column/count);
  }
 }
 for(const face of mesh.faces){
  const owners=[...new Set(face.map(id=>membership.get(id)))];
  if(new Set(face).size!==face.length||owners.length>2)return refuse();
  if(owners.length===2){owners[0].links.add(owners[1]);owners[1].links.add(owners[0]);}
  else if(owners[0].pole||face.length!==count)return refuse();
 }
 const ends=rings.filter(ring=>ring.links.size===1).sort((a,b)=>a.y-b.y||a.radius-b.radius);
 if(ends.length!==2||rings.some(ring=>ring.links.size<1||ring.links.size>2))return refuse();
 let previous=null,current=ends[0],distance=0;const visited=new Set();
 while(current&&!visited.has(current)){
  visited.add(current);current.v=distance;
  const next=[...current.links].find(ring=>ring!==previous);
  if(next)distance+=Math.hypot(next.y-current.y,next.radius-current.radius);
  previous=current;current=next;
 }
 if(visited.size!==rings.length||!Number.isFinite(distance)||distance<=0)return refuse();
 const circumference=2*count*radius*Math.sin(Math.PI/count),scale=Math.min(.96/circumference,.54/distance,.36/(2*radius)),uvCorners=[];
 for(const face of mesh.faces){
  const owners=face.map(id=>membership.get(id));
  if(owners.every(ring=>ring===owners[0])){
   const bottom=owners[0]===ends[0];
   uvCorners.push(face.map(id=>{const p=positions.get(id);return [(bottom ? .25 : .75)+(p[0]-centre[0])*scale,.80+(p[2]-centre[1])*(bottom?1:-1)*scale];}));continue;
  }
  const us=face.map(id=>angles.get(id)),regular=us.filter(Number.isFinite);
  if(regular.length<2)return refuse();
  if(Math.max(...regular)-Math.min(...regular)>.5)for(let i=0;i<us.length;i++)if(us[i]<.5)us[i]+=1;
  const low=Math.min(...us.filter(Number.isFinite)),high=Math.max(...us.filter(Number.isFinite));
  if(high-low>1/count+tolerance)return refuse();
  uvCorners.push(us.map((u,i)=>[.5-((Number.isFinite(u)?u:(low+high)/2)-.5)*circumference*scale,.30+(owners[i].v-distance/2)*scale]));
 }
 if(uvCorners.some(face=>{let area=0;for(let i=0;i<face.length;i++){const a=face[i],b=face[(i+1)%face.length];area+=a[0]*b[1]-a[1]*b[0];}return !Number.isFinite(area)||Math.abs(area)<Number.EPSILON;}))return refuse();
 return commitNativeUV(object,mesh,topologySignature,history,uvCorners);
}

// Equirectangular projection for round spheres with vertex poles on world Y.
// The UV pole is split per face wedge; geometry and existing export owners stay intact.
export function createSphereUV(object,mesh,topologySignature,history){
 const error=nativeUVTargetError(object,mesh,topologySignature);if(error)return {ok:false,reason:error};
 const refuse=()=>({ok:false,reason:'Sphere UVs require a round sphere with Y-axis vertex poles'});
 const used=new Set();let magnitude=0;
 for(const face of mesh.faces){
  if(!Array.isArray(face)||face.length<3||new Set(face).size!==face.length)return refuse();
  for(const id of face){const v=mesh.vertices[id];if(!Number.isInteger(id)||!v||!['x','y','z'].every(k=>Number.isFinite(v[k])))return refuse();used.add(id);magnitude=Math.max(magnitude,Math.abs(v.x),Math.abs(v.y),Math.abs(v.z));}
 }
 if(!magnitude)return refuse();
 const points=new Map([...used].map(id=>{const v=mesh.vertices[id];return [id,[v.x/magnitude,v.y/magnitude,v.z/magnitude]];}));
 let north=null,south=null;
 for(const p of points.values()){if(!north||p[1]>north[1])north=p;if(!south||p[1]<south[1])south=p;}
 const radius=(north[1]-south[1])/2,centre=[north[0]/2+south[0]/2,north[1]/2+south[1]/2,north[2]/2+south[2]/2];
 if(!(radius>0)||Math.hypot(north[0]-south[0],north[2]-south[2])>radius*1e-7)return refuse();
 const coords=new Map();let poles=0,seam=null;
 for(const [id,p] of points){
  const [x,y,z]=p.map((v,k)=>(v-centre[k])/radius),length=Math.hypot(x,y,z);
  if(Math.abs(length-1)>1e-7)return refuse();
  const pole=Math.hypot(x,z)<1e-7;
  if(pole)poles++;
  const angle=Math.atan2(z,x)/(2*Math.PI);if(!pole&&seam===null)seam=angle;
  let u=(angle-(seam??0)+1)%1;if(Math.abs(u-1)<1e-14||Math.abs(u)<1e-14)u=0;
  coords.set(id,{u,v:.5+Math.asin(Math.max(-1,Math.min(1,y)))/Math.PI,pole});
 }
 if(poles!==2)return refuse();
 const uvCorners=[];
 for(const face of mesh.faces){
  const corners=face.map(id=>coords.get(id)),ring=corners.filter(p=>!p.pole);
  if(ring.length<2||corners.length-ring.length>1)return refuse();
  let min=Math.min(...ring.map(p=>p.u)),max=Math.max(...ring.map(p=>p.u));
  const wrap=max-min>.5;
  const us=ring.map(p=>p.u+(wrap&&p.u<.5?1:0));
  min=Math.min(...us);max=Math.max(...us);if(max-min>.5+1e-12||max>1+1e-12)return refuse();
  const poleU=min/2+max/2;
  const uv=corners.map(p=>[.02+.96*(p.pole?poleU:p.u+(wrap&&p.u<.5?1:0)),.02+.96*p.v]);
  let area=0;for(let j=0;j<uv.length;j++){const a=uv[j],b=uv[(j+1)%uv.length];area+=a[0]*b[1]-a[1]*b[0];}
  if(Math.abs(area)<1e-14)return refuse();
  uvCorners.push(uv);
 }
 return commitNativeUV(object,mesh,topologySignature,history,uvCorners);
}

// Round upright torus: recover the regular angular grid from positions, then
// validate every original quad/cell. Corner splits cut BOTH periodic seams.
// No vertex-order assumption, remeshing, geometry edits or general unwrap.
export function createTorusUV(object,mesh,topologySignature,history){
 const error=nativeUVTargetError(object,mesh,topologySignature);if(error)return {ok:false,reason:error};
 const refuse=()=>({ok:false,reason:'Torus UVs require a round upright Y-axis torus with a regular quad grid'});
 if(mesh.faces.some(face=>!Array.isArray(face)||face.length!==4||new Set(face).size!==4))return refuse();
 const used=new Set();let magnitude=0;
 for(const face of mesh.faces)for(const id of face){const p=mesh.vertices[id];if(!Number.isInteger(id)||!p||!['x','y','z'].every(k=>Number.isFinite(p[k])))return refuse();used.add(id);magnitude=Math.max(magnitude,Math.abs(p.x),Math.abs(p.y),Math.abs(p.z));}
 if(!magnitude||used.size!==mesh.vertices.length||mesh.faces.length!==used.size)return refuse();
 const points=mesh.vertices.map(p=>[p.x/magnitude,p.y/magnitude,p.z/magnitude]),centre=[0,0,0];
 for(const p of points)for(let k=0;k<3;k++)centre[k]+=p[k]/points.length;
 const local=points.map(p=>p.map((n,k)=>n-centre[k])),radial=local.map(p=>Math.hypot(p[0],p[2])),major=radial.reduce((a,b)=>a+b/radial.length,0),minor=local.reduce((a,p,i)=>a+Math.hypot(radial[i]-major,p[1])/local.length,0);
 if(!(minor>0&&major>minor*(1+1e-7))||local.some((p,i)=>Math.abs(Math.hypot(radial[i]-major,p[1])-minor)>minor*1e-7))return refuse();
 const angle=(y,x)=>Math.atan2(y,x)/(2*Math.PI),seamU=angle(local[0][2],local[0][0]),seamV=angle(local[0][1],radial[0]-major);
 const wrap=n=>{const u=(n+2)%1;return u<1e-12||u>1-1e-12?0:u;};
 const coords=local.map((p,i)=>[wrap(angle(p[2],p[0])-seamU),wrap(angle(p[1],radial[i]-major)-seamV)]);
 const axes=[0,1].map(k=>{const unique=[];for(const n of coords.map(p=>p[k]).sort((a,b)=>a-b))if(!unique.length||n-unique.at(-1)>1e-7)unique.push(n);return unique;});
 if(axes.some(a=>a.length<3||a.length>64||a.some((n,i)=>Math.abs(n-i/a.length)>1e-7))||axes[0].length*axes[1].length!==points.length)return refuse();
 const counts=axes.map(a=>a.length),grid=coords.map(p=>p.map((n,k)=>Math.round(n*counts[k])%counts[k])),vertices=new Set(grid.map(p=>p.join(':')));
 if(vertices.size!==points.length)return refuse();
 const cells=new Set(),uvCorners=[];
 for(const face of mesh.faces){
  const corners=face.map(id=>grid[id]),pairs=[0,1].map(k=>[...new Set(corners.map(p=>p[k]))].sort((a,b)=>a-b));
  if(pairs.some((a,k)=>a.length!==2||a[1]-a[0]!==1&&!(a[0]===0&&a[1]===counts[k]-1)))return refuse();
  const cell=pairs.map((a,k)=>a[1]-a[0]===1?a[0]:counts[k]-1),key=cell.join(':');if(cells.has(key))return refuse();cells.add(key);
  for(let j=0;j<4;j++){const a=corners[j],b=corners[(j+1)%4];if(Number(a[0]!==b[0])+Number(a[1]!==b[1])!==1)return refuse();}
  uvCorners.push(corners.map(p=>p.map((n,k)=>.02+.96*((cell[k]===counts[k]-1&&n===0?counts[k]:n)/counts[k]))));
 }
 return commitNativeUV(object,mesh,topologySignature,history,uvCorners);
}

// Explicit restart, including stale bindings: detach resources, never mutate shared
// pixels/payloads or require the obsolete UVs to validate. Original scene history
// owns all three channels and the optional native UV removal in one transaction.
export function clearNativePaint(object,mesh,history,clearUVs=false){
 if(!object||object.locked||object.kind==='reference'||object.sourceId||object.booleanRecipe||object.arrayRecipe||object.curveProfile||object.materials||object.textures||object.glbPassthrough&&object.glbPassthrough.source!=='boxlab')return {ok:false,reason:'Select an independent BoxLab mesh'};
 if(!mesh?.faces||!history?.capture||!history?.checkpointSnapshot)return {ok:false,reason:'Scene history is not ready'};
 if(!object.colourPaint&&!object.roughnessPaint&&!object.metalnessPaint&&!object.opacityPaint&&!(clearUVs&&object.glbPassthrough))return {ok:true,changed:false};
 const before=history.capture();
 if(!before||!history.checkpointSnapshot(before,mesh))return {ok:false,reason:'Could not record paint reset'};
 delete object.colourPaint;delete object.roughnessPaint;delete object.metalnessPaint;delete object.opacityPaint;
 if(clearUVs)delete object.glbPassthrough;
 return {ok:true,changed:true};
}

// UV1 shares the original UV target policy and single scene checkpoint owner.
export function autoUnwrapTargetError(object,mesh,signature){
 const payload=object?.glbPassthrough;
 const imported=['glb','nomad'].includes(payload?.source)&&payload.version===1&&Array.isArray(payload.uvCorners)&&typeof signature==='function'&&payload.uvTopologySignature===signature(mesh);
 // UV6: only the Auto Unwrap transaction may replace an untextured imported
 // UV layout. Other projections still follow the original native-only gate.
 const error=nativeUVTargetError(imported?{...object,glbPassthrough:null}:object,mesh,signature);if(error)return error;
 if(object.colourPaint||object.roughnessPaint||object.metalnessPaint||object.opacityPaint)return 'Auto Unwrap currently needs an unpainted Base mesh; existing paint is retained';
 if(imported){
  if(payload.source==='nomad'){try{validateNomadResource(payload);}catch{return 'Native NOM material data is invalid; original resources are retained';}}
  if(payload.images?.length||payload.source==='nomad'&&Object.keys(payload.nomadMaterial?.textures||{}).length||payload.textures?.length||payload.samplers?.length||payload.materials?.some(material=>String(JSON.stringify(material)).includes('Texture'))||payload.tangentCorners?.some(Boolean))return 'Auto Unwrap currently needs an untextured Base mesh without authored tangents; original material data is retained';
 }else if(payload&&Object.keys(payload).some(key=>!['version','source','uvTopologySignature','uvCorners'].includes(key)))return 'Auto Unwrap currently needs an untextured Base mesh; original material data is retained';
 if(imported){const report=inspectImportedUV(mesh,payload,signature);if(report.state==='absent'?(payload.uvCorners.length!==mesh.faces.length||payload.uvCorners.some(face=>face!=null)):(report.state!=='ready'||report.missingFaces||report.mappedFaces!==mesh.faces.length))return 'Imported UVs must be absent or completely match this editable mesh';}
 return null;
}
export function commitAutoUnwrapUV(object,mesh,signature,history,candidate){
 const error=autoUnwrapTargetError(object,mesh,signature);if(error)return {ok:false,reason:error};
 const uv=candidate?.uvCorners;
 if(!Array.isArray(uv)||uv.length!==mesh.faces.length||uv.some((f,i)=>!Array.isArray(f)||f.length!==mesh.faces[i].length||f.some(p=>!Array.isArray(p)||p.length!==2||p.some(v=>!Number.isFinite(v)||v<0||v>1))))return {ok:false,reason:'Auto Unwrap returned invalid UV coverage'};
 return commitNativeUV(object,mesh,signature,history,uv,['glb','nomad'].includes(object.glbPassthrough?.source));
}
