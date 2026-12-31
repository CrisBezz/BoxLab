// Explicit, bounded conversion of the authoritative vertex material to native
// texture slots. Never edit/repack a pre-existing UV layout, or silently drop
// its resources. The caller stages privately and records one scene checkpoint.
import {validateVertexPaint,vertexPaintBlock,vertexPaintHasScalars,vertexPaintDefaults} from './vertex-paint-core.js?v=0.36.18.1501';
import {prepareAutoUnwrapMesh,validateAutoUnwrapResult,autoUVFingerprint} from './auto-unwrap-core.js?v=0.36.18.1200';
import {buildMaterialSlotsPayload} from './uv-material-slots.js?v=0.36.18.1506';
import {encodeNomadColourPNG,encodeNomadScalarPNG} from './nomad-scalar-png.js?v=0.36.18.1505';
import {padPaintPixels} from './paint-filter-domain.js?v=0.36.18.1502';

import {isNomadVertexBase} from './nomad-material-resource.js?v=0.36.18.1501';
const NATIVE_KEYS=['version','source','uvTopologySignature','uvCorners'];
const fail=text=>{throw Error(text);};
const triangleKey=ids=>ids.slice().sort((a,b)=>a-b).join(':');
const area=([a,b,c])=>(b[0]-a[0])*(c[1]-a[1])-(c[0]-a[0])*(b[1]-a[1]);
const linearToSRGB=linear=>Math.round(255*(linear<=.0031308?12.92*linear:1.055*Math.pow(linear,1/2.4)-.055));
function barycentric(p,[a,b,c],d=area([a,b,c])){
 const w1=((p[0]-a[0])*(c[1]-a[1])-(p[1]-a[1])*(c[0]-a[0]))/d;
 const w2=((b[0]-a[0])*(p[1]-a[1])-(b[1]-a[1])*(p[0]-a[0]))/d;
 return [1-w1-w2,w1,w2];
}
export function vertexUVBakeError(object,mesh,owner){
 if(!object?.vertexPaint)return 'Paint at least one vertex or Fill a material channel first.';
 const block=vertexPaintBlock(object,mesh);
 if(block)return block;
 try{validateVertexPaint(object,mesh);}catch(e){return e.message;}
 if(!owner?.buildUVPreviewGeometry||!owner?.topologySignature)return 'UV tools are not ready.';
 const uv=object.glbPassthrough;
 if(uv&&!((uv.version===1&&uv.source==='boxlab'&&Object.keys(uv).every(k=>NATIVE_KEYS.includes(k))||isNomadVertexBase(uv))&&uv.uvTopologySignature===owner.topologySignature(mesh)))return 'Existing imported or stale UV/material resources are protected.';
 if(object.settings?.solidify||object.normalPaint||object.paint||object.materials||object.textures)return 'Bake or disable modifiers first; existing resources are protected.';
 return null;
}
export function vertexUVBakeStage(object,mesh,owner,size=512){
 const reason=vertexUVBakeError(object,mesh,owner);if(reason)fail(reason);
 if(![512,1024].includes(size))fail('Choose 512 or 1024 px material size.');
 const input=prepareAutoUnwrapMesh(mesh,owner);
 // Auto unwrap is private: use the existing worker/packing policy, with a
 // 4-pixel gutter at the chosen texture resolution. Do not commit UVs separately.
 input.packing={mapSize:1024,gutter:size===512?8:4,rotate:true};
 const source=object.glbPassthrough??null;
 // BoxLab's native NOM writer supplies all-zero corners when no atlas exists.
 // Treat that exact sentinel (or all-null unUV faces) as absent only for a
 // verified ordinary native material. Partial or nonzero invalid UVs refuse.
 const emptyNomadUV=isNomadVertexBase(source)&&(source.uvCorners.every(f=>f===null)||source.uvCorners.every(f=>Array.isArray(f)&&f.every(p=>p[0]===0&&p[1]===0)));
 const uvCorners=emptyNomadUV?null:source?.uvCorners??null;
 return {object,mesh,owner,input,size,uvCorners,source,sourceJSON:JSON.stringify(object.glbPassthrough??null),paint:object.vertexPaint,paintJSON:JSON.stringify(object.vertexPaint),settings:JSON.stringify(object.settings||{}),key:autoUVFingerprint(mesh)};
}
export function vertexUVBakeCurrent(stage,object=stage.object,mesh=stage.mesh){
 return stage.object===object&&stage.mesh===mesh&&(object.glbPassthrough??null)===stage.source&&JSON.stringify(object.glbPassthrough??null)===stage.sourceJSON&&object.vertexPaint===stage.paint&&JSON.stringify(object.vertexPaint)===stage.paintJSON&&JSON.stringify(object.settings||{})===stage.settings&&autoUVFingerprint(mesh)===stage.key&&!vertexUVBakeError(object,mesh,stage.owner);
}
function fanFor(stage,uvCorners){
 // Vertex Paint uses the native fan of each polygon. UV rendering/export
 // uses the existing authoritative triangulation. If diagonals differ, both
 // representations agree only on planar affine charts. Refuse the rest rather
 // than silently resample a different 3D triangle field.
 const {mesh,input}=stage,exportByFace=mesh.faces.map(()=>new Set()),fans=[];
 for(const t of input.triangles)exportByFace[t.face].add(triangleKey(t.ids));
 for(let fi=0;fi<mesh.faces.length;fi++){
  const face=mesh.faces[fi],uv=uvCorners[fi],fan=[];
  for(let j=1;j+1<face.length;j++)fan.push({face:fi,corners:[0,j,j+1],ids:[face[0],face[j],face[j+1]]});
  if(fan.some(t=>!exportByFace[fi].has(triangleKey(t.ids)))){
   const uvTri=fan[0].corners.map(j=>uv[j]),d=area(uvTri);
   if(Math.abs(d)<1e-14)fail('Vertex bake needs non-degenerate UV triangles.');
   const vertices=face.map(i=>mesh.vertices[i]),s=Math.max(...vertices.map(v=>v.distanceTo(vertices[0])));
   if(!s||vertices.some((v,k)=>{
    const w=barycentric(uv[k],uvTri,d),p=vertices[0].clone().multiplyScalar(w[0]).addScaledVector(vertices[1],w[1]).addScaledVector(vertices[2],w[2]);
    return !Number.isFinite(p.x+p.y+p.z)||p.distanceTo(v)>s*1e-6;
   }))fail('Face '+(fi+1)+' has different non-affine UV/vertex triangulation. Use planar UVs or triangulate before vertex paint; original paint retained.');
  }
  fans.push(...fan);
 }
 validateAutoUnwrapResult({...input,triangles:fans},{uvCorners});
 return fans;
}
export function rasterVertexUV(stage,uvCorners){
 // Both double and actual Float32 sampler coordinates must be safe. The
 // existing atlas validator checks distinct triangles on the same face too.
 validateAutoUnwrapResult(stage.input,{uvCorners});
 const rounded=uvCorners.map(f=>f.map(p=>p.map(Math.fround)));
 validateAutoUnwrapResult(stage.input,{uvCorners:rounded});
 const fans=fanFor(stage,rounded),size=stage.size,total=size*size,p=stage.paint,scalars=vertexPaintHasScalars(p);
 const defaults=vertexPaintDefaults(stage.object),colour=new Uint8Array(total*4).fill(255),roughness=new Uint8Array(total*4).fill(defaults.roughness),metalness=new Uint8Array(total*4).fill(defaults.metalness);
 const touched=new Uint8Array(total);
 for(let i=0;i<total;i++){roughness[i*4+3]=255;metalness[i*4+3]=255;}
 let count=0,work=0;
 for(const t of fans){
  const uv=t.corners.map(k=>rounded[t.face][k]),d=area(uv),u=uv.map(p=>p[0]),v=uv.map(p=>p[1]);
  const x0=Math.max(0,Math.ceil(Math.min(...u)*size-.5)),x1=Math.min(size-1,Math.floor(Math.max(...u)*size-.5)),y0=Math.max(0,Math.ceil(Math.min(...v)*size-.5)),y1=Math.min(size-1,Math.floor(Math.max(...v)*size-.5));
  if(Math.abs(d)<1e-14)fail('Vertex bake needs non-degenerate UV triangles.');
  if(x1<x0||y1<y0)fail('UV chart is smaller than a texel; use 1024 px or a larger UV island.');
  work+=(x1-x0+1)*(y1-y0+1);if(work>2e6)fail('Vertex bake exceeds the bounded UV raster budget.');
  let triangleCount=0;
  for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){
   const w=barycentric([(x+.5)/size,(y+.5)/size],uv,d);
   if(Math.min(...w)<-1e-8)continue;
   triangleCount++;
   const pixel=y*size+x,linear=channel=>t.ids.reduce((s,id,i)=>s+w[i]*p.rgb[id*3+channel],0),scalar=(name,def)=>scalars?t.ids.reduce((s,id,i)=>s+w[i]*p[name][id],0):def;
   const byte=n=>Math.max(0,Math.min(255,Math.round(n)));
   const values=[...Array.from({length:3},(_,c)=>linearToSRGB(Math.max(0,Math.min(1,linear(c)/255)))),byte(scalar('roughness',defaults.roughness)),byte(scalar('metalness',defaults.metalness))];
   if(touched[pixel]){
    // Exact shared-edge vertex values are consistent, but UV-chart contacts
    // between different surfaces can be ambiguous at the texel sample.
    const old=[colour[pixel*4],colour[pixel*4+1],colour[pixel*4+2],roughness[pixel*4],metalness[pixel*4]];
    if(values.some((n,i)=>Math.abs(n-old[i])>1))fail('Ambiguous shared UV texel; separate touching islands before baking.');
    continue;
   }
   touched[pixel]=1;count++;
   colour.set([values[0],values[1],values[2],255],pixel*4);
   roughness.set([values[3],values[3],values[3],255],pixel*4);
   metalness.set([values[4],values[4],values[4],255],pixel*4);
  }
  if(!triangleCount)fail('A UV triangle contains no texel centres; use 1024 px or a larger UV island.');
 }
 if(!count)fail('No vertex material texels covered; original paint retained.');
 const payload={version:1,source:'boxlab',uvTopologySignature:stage.owner.topologySignature(stage.mesh),uvCorners};
 const geometry=stage.owner.buildUVPreviewGeometry(stage.mesh,payload,{faceIndices:true});
 if(!geometry)fail('UV preview geometry could not be prepared.');
 try{
  // Derived gutters use the same existing texture-Paint/export padding owner.
  return {payload,colour:padPaintPixels(colour,size,geometry),roughness:padPaintPixels(roughness,size,geometry),metalness:padPaintPixels(metalness,size,geometry),count};
 }finally{geometry.dispose();}
}
export async function buildVertexUVMaterial(stage,uvCorners){
 const {payload,colour,roughness,metalness,count}=rasterVertexUV(stage,uvCorners);
 const {size}=stage;
 const maps={
  color:{name:'Vertex colour.png',width:size,height:size,data:await encodeNomadColourPNG(colour,size,size)},
  roughness:{name:'Vertex roughness.png',width:size,height:size,data:await encodeNomadScalarPNG(roughness,size,size,1)},
  metalness:{name:'Vertex metalness.png',width:size,height:size,data:await encodeNomadScalarPNG(metalness,size,size,2)}
 };
 const result=buildMaterialSlotsPayload({...payload,...(stage.source?.nomadImportFit?{nomadImportFit:stage.source.nomadImportFit}:{})},{maps,values:{roughness:1,metalness:1,normal:1,emissive:1,opacity:1,displacement:.1,displacementMid:.5}});
 if(!result.payload)fail(result.reason);
 return {stage,payload:result.payload,maps,count,createdUV:!stage.uvCorners};
}
export function commitVertexUVMaterial(stage,candidate,history){
 if(candidate?.stage!==stage||!candidate?.payload||!vertexUVBakeCurrent(stage))return {ok:false,reason:'Object, vertex material or UVs changed. Prepare the bake again.'};
 const {object,mesh}=stage;
 const before=history?.capture?.();
 if(!before||!history?.checkpointSnapshot?.(before,mesh))return {ok:false,reason:'Could not record the vertex material bake.'};
 object.glbPassthrough=candidate.payload;
 delete object.vertexPaint;object.locked=false;
 return {ok:true};
}
