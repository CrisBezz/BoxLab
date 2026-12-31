// Native procedural cache and placement adapter. Donors are CrisBezz/tube-maker
// 64bc7a07 MeshUtilz RC2.4; their original configurations and cached polygons
// are retained, with thumbnail/settings removed. No speculative config fields.
import * as THREE from 'three';
import {EditableMesh} from './mesh.js';
import {readNomadImport,parseNomadMeshes} from './nomad-import-core.js?v=0.36.18.1501';
export const TUBE_PRESETS=['tube-4x6','tube','tube-8x8','tube-10x6','tube-12x6','tube-14x6','tube-6x12'];
export const PRIMITIVE_PRESETS=['box','cylinder','torus'];
const PRESETS=new Set([...TUBE_PRESETS,...PRIMITIVE_PRESETS]),MAX=384;
const fields={vertices:['f32vec3',3,4,'setFloat32'],uvs:['f32vec2',2,4,'setFloat32'],faces:['i32vec4',4,4,'setInt32'],faces_uv:['i32vec4',4,4,'setInt32'],faces_group:['u16',1,2,'setUint16']};
const up=new THREE.Vector3(0,1,0);
const cache=new Map();
export function parseNativePreset(bytes,preset){
 if(!PRESETS.has(preset))throw Error('Unknown native Nomad preset');
 const file=readNomadImport(bytes),source=file.json.meshes?.[0],expected=TUBE_PRESETS.includes(preset)?'tube':preset;
 if(file.json.meshes.length!==1||source?.mesh_type!==expected||!source['config_'+expected]||!source.config_primitive_post)throw Error('Invalid native Nomad preset');
 const parsed=parseNomadMeshes(bytes);if(parsed.meshes.length!==1)throw Error('Invalid primitive donor scene');
 const mesh=structuredClone(source),parts=[];let offset=0;
 // Decode known donor fields to uncompressed little-endian bytes. This keeps
 // cache valid under both v6 and v7 assemblies, regardless of source packing.
 for(const [key,[type,components,stride,set]] of Object.entries(fields)){
  const a=file.array(source,key,type);if(!a)throw Error('Missing native primitive cache '+key);
  const data=new Uint8Array(a.count*components*stride),v=new DataView(data.buffer);
  for(let i=0;i<a.count;i++)for(let j=0;j<components;j++)v[set]((i*components+j)*stride,a.get(i,j),true);
  mesh[key]={type,count:a.count,offset,length:data.length,lz4:false,only_zeros:false};parts.push(data);offset+=data.length;
 }
 const bin=new Uint8Array(offset);let at=0;for(const p of parts){bin.set(p,at);at+=p.length;}
 return {preset,mesh,bin,geometry:parsed.meshes[0].mesh,cornerUVs:parsed.meshes[0].cornerUVs,material:structuredClone(file.json.materials?.[source.material]||null)};
}
export async function loadNativePreset(preset){
 if(!PRESETS.has(preset))throw Error('Unknown preset');
 if(!cache.has(preset))cache.set(preset,fetch(new URL('./templates/live-nomad/'+preset+'.nom',import.meta.url)).then(r=>{if(!r.ok)throw Error('Native Nomad preset unavailable');return r.arrayBuffer();}).then(b=>parseNativePreset(b,preset)).catch(e=>{cache.delete(preset);throw e;}));
 return cache.get(preset);
}
export function validateNativeNomadRecipe(r){
 if(!r||![1,2].includes(r.version)||!PRESETS.has(r.preset)||!Array.isArray(r.matrices)||!r.matrices.length||r.matrices.length>MAX||PRIMITIVE_PRESETS.includes(r.preset)&&r.matrices.length!==1)throw Error('Invalid native Nomad recipe');
 for(const a of r.matrices){if(!Array.isArray(a)||a.length!==16||a.some(v=>!Number.isFinite(v)||Math.abs(v)>1e6)||a[3]!==0||a[7]!==0||a[11]!==0||a[15]!==1||!validMatrix(new THREE.Matrix4().fromArray(a)))throw Error('Invalid native Nomad placement');}
 const base={version:r.version,preset:r.preset,matrices:r.matrices.map(a=>a.map(v=>v===0?0:v))};
 if(r.version===1)return base;
 if(!TUBE_PRESETS.includes(r.preset)||r.matrices.length!==1||!Array.isArray(r.path)||r.path.length<2||r.path.length>13||r.path.some(p=>!Array.isArray(p)||p.length!==3||p.some(v=>!Number.isFinite(v)||Math.abs(v)>1e5))||!Number.isFinite(r.diameter)||r.diameter<.00001||r.diameter>1000||typeof r.capStart!=='boolean'||typeof r.capEnd!=='boolean')throw Error('Invalid continuous native Tube recipe');
 return {...base,path:r.path.map(p=>p.slice()),diameter:r.diameter,capStart:r.capStart,capEnd:r.capEnd};
}
function validMatrix(m){
 const a=m.elements,x=new THREE.Vector3(a[0],a[1],a[2]),y=new THREE.Vector3(a[4],a[5],a[6]),z=new THREE.Vector3(a[8],a[9],a[10]);
 if(Math.min(x.length(),y.length(),z.length())<1e-6||m.determinant()<=0)return false;
 x.normalize();y.normalize();z.normalize();
 return Math.max(Math.abs(x.dot(y)),Math.abs(y.dot(z)),Math.abs(z.dot(x)))<1e-5;
}
function normal(mesh,face){const n=new THREE.Vector3();for(let j=0;j<face.length;j++){const a=mesh.vertices[face[j]],b=mesh.vertices[face[(j+1)%face.length]];n.x+=(a.y-b.y)*(a.z+b.z);n.y+=(a.z-b.z)*(a.x+b.x);n.z+=(a.x-b.x)*(a.y+b.y);}return n.normalize();}
export function collectTubeEdges(mesh,{scope='all',selected=[],sharp=30,minLength=0}={}){
 if(!['selected','all','sharp','boundary','facegroup'].includes(scope)||!Number.isFinite(sharp)||sharp<0||sharp>180||!Number.isFinite(minLength)||minLength<0)throw Error('Invalid edge filter');
 const selection=new Set(selected),faces=mesh.faces,normals=scope==='sharp'?faces.map(f=>normal(mesh,f)):[],inc=new Map();
 const key=(a,b)=>a<b?a+':'+b:b+':'+a;
 faces.forEach((f,i)=>f.forEach((a,j)=>{const k=key(a,f[(j+1)%f.length]);if(!inc.has(k))inc.set(k,[]);inc.get(k).push(i);}));
 const result=[];
 mesh.edges().forEach((e,i)=>{
  const ids=inc.get(key(e.a,e.b))||[],a=mesh.vertices[e.a],b=mesh.vertices[e.b];
  if(!a||!b||a.distanceTo(b)<Math.max(minLength,1e-5))return;
  if(scope==='selected'&&!selection.has(i)||scope==='boundary'&&ids.length!==1||scope==='facegroup'&&(ids.length!==2||mesh.faceGroups?.[ids[0]]===mesh.faceGroups?.[ids[1]])||scope==='sharp'&&(ids.length!==2||normals[ids[0]].dot(normals[ids[1]])>Math.cos(sharp*Math.PI/180)+1e-9))return;
  result.push([a.clone(),b.clone()]);
 });
 if(!result.length)throw Error('No eligible edges for this filter');
 if(result.length>MAX)throw Error('Choose fewer edges (maximum '+MAX+' live tubes)');
 return result;
}
export function tubeNetworkRecipe(edges,{preset='tube',diameter=.08,overlap=0}={}){
 if(!TUBE_PRESETS.includes(preset)||!Number.isFinite(diameter)||diameter<.00001||diameter>1e3||!Number.isFinite(overlap)||overlap<0||overlap>1)throw Error('Invalid tube dimensions');
 const matrices=edges.map(([a,b])=>{const d=b.clone().sub(a),length=d.length();if(length<1e-5)throw Error('Degenerate tube edge');return new THREE.Matrix4().compose(a.clone().lerp(b,.5),new THREE.Quaternion().setFromUnitVectors(up,d.normalize()),new THREE.Vector3(diameter,length+overlap*diameter,diameter)).toArray();});
 return validateNativeNomadRecipe({version:1,preset,matrices});
}
export function nativePrimitiveRecipe(preset,scale=1,center=[0,0,0]){
 if(!PRIMITIVE_PRESETS.includes(preset)||!Number.isFinite(scale)||scale<.001||scale>1000||center.length!==3||!center.every(Number.isFinite))throw Error('Invalid primitive size');
 return validateNativeNomadRecipe({version:1,preset,matrices:[new THREE.Matrix4().makeScale(scale,scale,scale).setPosition(...center).toArray()]});
}
// Connected, unbranched open chain. Preserve real vertex connectivity; never
// join unrelated coincident endpoints or guess a route through a junction.
export function collectTubePath(mesh,options={}){
 const eligible=collectTubeEdges(mesh,options),key=p=>p.toArray().join(','),coords=new Map(),adj=new Map();
 // The existing edge filter returns cloned positions. Refuse ambiguous
 // coincident source vertices instead of incorrectly merging them.
 const vertexKeys=new Set();for(const v of mesh.vertices){const k=key(v);if(vertexKeys.has(k))throw Error('Continuous path needs distinct vertices; weld coincident vertices first');vertexKeys.add(k);}
 for(const [a,b] of eligible){const x=key(a),y=key(b);coords.set(x,a);coords.set(y,b);for(const [u,v] of [[x,y],[y,x]]){if(!adj.has(u))adj.set(u,[]);adj.get(u).push(v);}}
 const ends=[...adj].filter(([,n])=>n.length===1).map(([id])=>id).sort();
 if(ends.length!==2||[...adj.values()].some(a=>a.length>2))throw Error('Continuous Tube needs one open, unbranched edge chain');
 const path=[];let current=ends[0],previous=null;
 while(current!=null){path.push(coords.get(current));if(path.length>13)throw Error('Continuous Tube supports up to 13 control points; simplify the edge chain');const next=adj.get(current).find(x=>x!==previous);previous=current;current=next;}
 if(path.length!==coords.size)throw Error('Continuous Tube needs one connected path');
 return path;
}
export function continuousTubeRecipe(points,{preset='tube-6x12',diameter=.08,capStart=true,capEnd=true}={}){
 if(!Array.isArray(points)||points.length<2)throw Error('Select one open edge chain');
 const origin=points[0].clone();
 return validateNativeNomadRecipe({version:2,preset,matrices:[new THREE.Matrix4().makeTranslation(...origin.toArray()).toArray()],path:points.map(p=>p.clone().sub(origin).toArray()),diameter,capStart,capEnd});
}
function sameJSON(a,b){
 if(a===b)return true;
 if(a==null||b==null||typeof a!=='object'||typeof b!=='object'||Array.isArray(a)!==Array.isArray(b))return false;
 const ka=Object.keys(a).sort(),kb=Object.keys(b).sort();
 return ka.length===kb.length&&ka.every((k,i)=>k===kb[i]&&sameJSON(a[k],b[k]));
}
function canonicalArray(field,bin,components,stride,get){
 const view=new DataView(bin.buffer,bin.byteOffset+field.offset,field.length);return Array.from({length:field.count},(_,i)=>Array.from({length:components},(_,j)=>view[get]((i*components+j)*stride,true)));
}
// Build a saved procedural cache by transporting the verified donor sections
// along an open Catmull–Rom curve. Keep the original face/UV/cap topology
// exactly, except explicitly removed caps. Nomad's editable curve fields
// are the real donor schema; cache is authored, not an opaque fake primitive.
export function nativeRecipeDonor(recipe,donor){
 const r=validateNativeNomadRecipe(recipe);if(donor?.preset!==r.preset)throw Error('Native donor mismatch');
 if(r.version===1)return donor;
 const config=donor.mesh.config_tube,sections=config.subdiv_y;
 if(r.path.length>sections+1)throw Error('Choose a preset with more axial sections for this control-point count');
 const points=r.path.map(p=>new THREE.Vector3(...p)),radius=r.diameter/2;
 for(let i=1;i<points.length;i++)if(points[i].distanceTo(points[i-1])<Math.max(1e-5,radius*1.5))throw Error('Tube radius is too large for the shortest path segment');
 for(let i=1;i<points.length-1;i++){const a=points[i].clone().sub(points[i-1]).normalize(),b=points[i+1].clone().sub(points[i]).normalize();if(a.dot(b)<-.55)throw Error('Continuous Tube refuses a tight reversal; soften the path');}
 const curve=new THREE.CatmullRomCurve3(points,false,'centripetal');curve.arcLengthDivisions=Math.max(200,sections*24);
 const tangents=Array.from({length:sections+1},(_,i)=>curve.getTangentAt(i/sections).normalize()),centres=Array.from({length:sections+1},(_,i)=>curve.getPointAt(i/sections));
 let axis=new THREE.Vector3(1,0,0);if(Math.abs(axis.dot(tangents[0]))>.9)axis.set(0,0,1);
 axis.addScaledVector(tangents[0],-axis.dot(tangents[0])).normalize();
 const normal0=axis.toArray(),frames=[];
 for(let i=0;i<=sections;i++){
  if(i){const dot=tangents[i-1].dot(tangents[i]);if(dot<-.55)throw Error('Continuous Tube has a tight sampled bend');const chord=centres[i].distanceTo(centres[i-1]),turn=Math.acos(Math.max(-1,Math.min(1,dot)));if(turn>1e-5&&chord/(2*Math.sin(turn/2))<radius*1.1)throw Error('Tube diameter exceeds sampled bend radius');
   axis.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(tangents[i-1],tangents[i]));axis.addScaledVector(tangents[i],-axis.dot(tangents[i])).normalize();
  }
  frames.push({x:axis.clone(),z:axis.clone().cross(tangents[i]).normalize(),p:centres[i]});
 }
 const base=donor.geometry,m=structuredClone(donor.mesh);
 const usedV=new Map(),usedUV=new Map(),vertices=[],faces=[],groups=[],uvs=[],uvFaces=[],faceGroups=[];
 const oldUV=canonicalArray(m.uvs,donor.bin,2,4,'getFloat32'),oldUVFaces=canonicalArray(m.faces_uv,donor.bin,4,4,'getInt32'),oldGroup=canonicalArray(m.faces_group,donor.bin,1,2,'getUint16');
 function vertex(id){if(!usedV.has(id)){const v=base.vertices[id],section=Math.max(0,Math.min(sections,Math.round((v.y+.5)*sections))),f=frames[section];const p=f.p.clone().addScaledVector(f.x,v.x*r.diameter).addScaledVector(f.z,v.z*r.diameter);p.set(Math.fround(p.x),Math.fround(p.y),Math.fround(p.z));usedV.set(id,vertices.length);vertices.push(p);}return usedV.get(id);}
 // Retain original ordering, also of unremoved vertices/UVs, to keep cache
 // comparison deterministic and support exact round-trip recognition.
 const kept=base.faces.map((_,i)=>i).filter(i=>(r.capStart||base.faceGroups[i]!=='Bottom')&&(r.capEnd||base.faceGroups[i]!=='Top'));
 const verticesUsed=new Set(kept.flatMap(i=>base.faces[i])),uvUsed=new Set(kept.flatMap(i=>oldUVFaces[i].slice(0,base.faces[i].length)));
 for(let i=0;i<base.vertices.length;i++)if(verticesUsed.has(i))vertex(i);
 for(let i=0;i<oldUV.length;i++)if(uvUsed.has(i)){usedUV.set(i,uvs.length);uvs.push(oldUV[i]);}
 for(const i of kept){const face=base.faces[i].map(vertex),uv=oldUVFaces[i].slice(0,face.length).map(id=>usedUV.get(id));faces.push(face);uvFaces.push(uv);groups.push(base.faceGroups[i]);faceGroups.push(oldGroup[i]);}
 const geom=new EditableMesh(vertices,faces,null,groups);
 if(geom.faces.some(f=>new Set(f).size!==f.length||f.some((id,i)=>vertices[id].distanceToSquared(vertices[f[(i+1)%f.length]])<1e-14)))throw Error('Continuous Tube cache collapses at this size');
 const arrays={vertices:vertices.map(v=>v.toArray()),uvs,faces:faces.map(f=>f.length===3?[...f,-1]:f),faces_uv:uvFaces.map(f=>f.length===3?[...f,-1]:f),faces_group:faceGroups};
 const parts=[];let offset=0;for(const [key,[type,components,stride,set]] of Object.entries(fields)){const a=arrays[key],data=new Uint8Array(a.length*components*stride),view=new DataView(data.buffer);a.forEach((row,i)=>row.forEach((v,j)=>view[set]((i*components+j)*stride,v,true)));m[key]={type,count:a.length,offset,length:data.length,lz4:false,only_zeros:false};parts.push(data);offset+=data.length;}
 const bin=new Uint8Array(offset);let at=0;for(const p of parts){bin.set(p,at);at+=p.length;}
 Object.assign(m,{count_vertex:vertices.length,count_face:faces.length,count_uv:uvs.length,symmetry_x:false});
 Object.assign(m.config_tube,{cap_start:r.capStart,cap_end:r.capEnd,radiuses:r.path.map(()=>radius),rotates:r.path.map(()=>0),spirals:r.path.map(()=>0)});
 Object.assign(m.config_tube.curve,{points:r.path.map(p=>p.slice()),sharps:r.path.map(()=>0),normal0,closed:false});
 return {...donor,mesh:m,bin,geometry:geom,cornerUVs:uvFaces.map(f=>f.map(id=>uvs[id])),derived:true};
}
export function recipeMesh(recipe,donor){
 const r=validateNativeNomadRecipe(recipe);if(donor?.preset!==r.preset)throw Error('Native donor mismatch');
 const base=nativeRecipeDonor(r,donor).geometry,vertices=[],faces=[],groups=[];
 for(let i=0;i<r.matrices.length;i++){
  const m=new THREE.Matrix4().fromArray(r.matrices[i]),start=vertices.length;
  vertices.push(...base.vertices.map(v=>v.clone().applyMatrix4(m)));
  for(let j=0;j<base.faces.length;j++){faces.push(base.faces[j].map(k=>k+start));groups.push(base.faceGroups[j]);}
 }
 return new EditableMesh(vertices,faces,null,groups);
}
// Geometry can be moved/rotated/scaled as one object, while topology edits,
// custom UV/paint, modifiers and non-orthogonal local placements must fall
// back to polygon export. Prove the affine correspondence over EVERY vertex.
export function nativePlacement(object,donor,{subd=false}={}){
 const r=object.nativeNomadRecipe;if(!r)return null;
 if(subd||object.settings?.subd||object.settings?.meshRelax||object.settings?.meshSmooth||Object.values(object.settings?.mirror||{}).some(Boolean)||object.vertexPaint||object.colourPaint||object.roughnessPaint||object.metalnessPaint||object.opacityPaint||object.sourceId||object.arrayRecipe||object.booleanRecipe)return null;
 const cached=nativeRecipeDonor(r,donor);
 if(object.glbPassthrough){const p=object.glbPassthrough;if(p.source!=='nomad'||p.images?.length||!sameJSON(p.nomadMaterial,cached.material)||!sameJSON(p.uvCorners,Array.from({length:r.matrices.length},()=>cached.cornerUVs).flat()))return null;}
 const expected=recipeMesh(r,donor),actual=object.mesh;
 if(expected.vertices.length!==actual.vertices.length||expected.faces.length!==actual.faces.length||actual.creases?.size||actual.looseEdges?.size||actual.looseVertices?.size||expected.faces.some((f,i)=>f.length!==actual.faces[i].length||f.some((k,j)=>k!==actual.faces[i][j])||expected.faceGroups[i]!==actual.faceGroups[i]))return null;
 const v=expected.vertices,w=actual.vertices,origin=v[0],o=w[0],n=cached.geometry.vertices.length;
 let p=0,q=0,t=0,max=0;for(let i=1;i<n;i++){const d=v[i].distanceToSquared(origin);if(d>max){max=d;p=i;}}
 if(max<1e-14)return null;
 const a=v[p].clone().sub(origin);max=0;for(let i=1;i<n;i++){const d=a.clone().cross(v[i].clone().sub(origin)).lengthSq();if(d>max){max=d;q=i;}}
 if(max<1e-24)return null;
 const b=v[q].clone().sub(origin),cross=a.clone().cross(b);max=0;for(let i=1;i<n;i++){const d=Math.abs(cross.dot(v[i].clone().sub(origin)));if(d>max){max=d;t=i;}}
 if(max<1e-18)return null;
 const frame=(x,i,j,k)=>new THREE.Matrix4().makeBasis(x[i].clone().sub(x[0]),x[j].clone().sub(x[0]),x[k].clone().sub(x[0])).setPosition(x[0]);
 const transform=frame(w,p,q,t).multiply(frame(v,p,q,t).invert());
 if(v.some((p,i)=>p.clone().applyMatrix4(transform).distanceTo(w[i])>1e-6*Math.max(1,w[i].length())))return null;
 const matrices=r.matrices.map(a=>transform.clone().multiply(new THREE.Matrix4().fromArray(a)));
 return matrices.every(validMatrix)?matrices:null;
}

// Only reconstitute genuinely verified known native caches, never infer a
// procedural shape from bounding box or vertex counts. Any edited Nomad
// primitive stays ordinary imported polygon geometry with its original UVs.
export async function recogniseNativeImport(entry,load=loadNativePreset){
 const c=entry.nativeCandidate;if(!c||!entry.glbPassthrough||entry.glbPassthrough.source!=='nomad'||entry.glbPassthrough.images?.length)return null;
 const candidates=c.type==='tube'?TUBE_PRESETS.filter(p=>{const [x,y]=(p==='tube'?'6x6':p.slice(5)).split('x').map(Number);return x===c.config?.subdiv_x&&y===c.config?.subdiv_y;}):PRIMITIVE_PRESETS.filter(p=>p===c.type);
 for(const p of candidates){
  try{
   const donor=await load(p),m=donor.mesh,config=m['config_'+c.type];
   if(!sameJSON(m.config_primitive_post,c.post)||!sameJSON(donor.material,entry.glbPassthrough.nomadMaterial))continue;
   if(c.type==='tube'&&(config.subdiv_x!==c.config.subdiv_x||config.subdiv_y!==c.config.subdiv_y))continue;
   let recipe;
   if(sameJSON(config,c.config))recipe=validateNativeNomadRecipe({version:1,preset:p,matrices:[c.matrix]});
   else if(c.type==='tube'&&Array.isArray(c.config.radiuses)&&c.config.radiuses.length>=2&&c.config.radiuses.every(r=>r===c.config.radiuses[0])){
    recipe=validateNativeNomadRecipe({version:2,preset:p,matrices:[c.matrix],path:c.config.curve?.points,diameter:c.config.radiuses[0]*2,capStart:c.config.cap_start,capEnd:c.config.cap_end});
   }else continue;
   const cached=nativeRecipeDonor(recipe,donor),metadata=Object.fromEntries(Object.entries(cached.mesh).filter(([k])=>!['vertices','faces','uvs','faces_uv','faces_group','count_vertex','count_face','count_uv','material','name'].includes(k)));if(!sameJSON(metadata,c.metadata)||!sameJSON(cached.mesh['config_'+c.type],c.config)||!sameJSON(cached.cornerUVs,entry.cornerUVs))continue;
   const expected=recipeMesh(recipe,donor),actual=entry.mesh;
   if(expected.vertices.length!==actual.vertices.length||!sameJSON(expected.faces,actual.faces)||!sameJSON(expected.faceGroups,actual.faceGroups)||!expected.vertices.every((v,i)=>v.distanceTo(actual.vertices[i])<1e-7*Math.max(1,v.length())))continue;
   return recipe;
  }catch{/* unknown or edited primitive: preserve normal polygon import */}
 }
 return null;
}
