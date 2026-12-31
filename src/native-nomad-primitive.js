// Native procedural cache and placement adapter. Donors are CrisBezz/tube-maker
// 64bc7a07 MeshUtilz RC2.4; their original configurations and cached polygons
// are retained, with thumbnail/settings removed. No speculative config fields.
import * as THREE from 'three';
import {EditableMesh} from './mesh.js';
import {readNomadImport,parseNomadMeshes} from './nomad-import-core.js?v=0.36.18.1497';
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
 return {preset,mesh,bin,geometry:parsed.meshes[0].mesh};
}
export async function loadNativePreset(preset){
 if(!PRESETS.has(preset))throw Error('Unknown preset');
 if(!cache.has(preset))cache.set(preset,fetch(new URL('./templates/live-nomad/'+preset+'.nom',import.meta.url)).then(r=>{if(!r.ok)throw Error('Native Nomad preset unavailable');return r.arrayBuffer();}).then(b=>parseNativePreset(b,preset)).catch(e=>{cache.delete(preset);throw e;}));
 return cache.get(preset);
}
export function validateNativeNomadRecipe(r){
 if(!r||r.version!==1||!PRESETS.has(r.preset)||!Array.isArray(r.matrices)||!r.matrices.length||r.matrices.length>MAX||PRIMITIVE_PRESETS.includes(r.preset)&&r.matrices.length!==1)throw Error('Invalid native Nomad recipe');
 for(const a of r.matrices){if(!Array.isArray(a)||a.length!==16||a.some(v=>!Number.isFinite(v)||Math.abs(v)>1e6)||a[3]!==0||a[7]!==0||a[11]!==0||a[15]!==1||!validMatrix(new THREE.Matrix4().fromArray(a)))throw Error('Invalid native Nomad placement');}
 return {version:1,preset:r.preset,matrices:r.matrices.map(a=>a.map(v=>v===0?0:v))};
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
export function recipeMesh(recipe,donor){
 const r=validateNativeNomadRecipe(recipe);if(donor?.preset!==r.preset)throw Error('Native donor mismatch');
 const base=donor.geometry,vertices=[],faces=[],groups=[];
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
 if(subd||object.settings?.subd||object.settings?.meshRelax||object.settings?.meshSmooth||Object.values(object.settings?.mirror||{}).some(Boolean)||object.glbPassthrough||object.vertexPaint||object.colourPaint||object.roughnessPaint||object.metalnessPaint||object.opacityPaint||object.sourceId||object.arrayRecipe||object.booleanRecipe)return null;
 const expected=recipeMesh(r,donor),actual=object.mesh;
 if(expected.vertices.length!==actual.vertices.length||expected.faces.length!==actual.faces.length||actual.creases?.size||actual.looseEdges?.size||actual.looseVertices?.size||expected.faces.some((f,i)=>f.length!==actual.faces[i].length||f.some((k,j)=>k!==actual.faces[i][j])||expected.faceGroups[i]!==actual.faceGroups[i]))return null;
 const v=expected.vertices,w=actual.vertices,origin=v[0],o=w[0],n=donor.geometry.vertices.length;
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
