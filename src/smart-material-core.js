// MM4: object-local surface masks baked into the existing native PBR atlas.
// Geometry comes only from the original UV preview triangles and polygon
// adjacency. No modification to mesh, UVs, paint, material resources or history.
import * as THREE from 'three';
import {inspectImportedUV} from './imported-uv-inspection.js?v=0.36.18.1502';
import {measureUVOverlap} from './uv-overlap-metric.js?v=0.36.18.1492';
import {createPaintTriangleGraph} from './paint-triangle-graph.js?v=0.36.18.1502';
import {createPaintFilterDomain,padPaintPixels} from './paint-filter-domain.js?v=0.36.18.1516';
import {bakePaintAOAsync,runPaintAOTask} from './paint-ao-bake.js?v=0.36.18.1516';
import {decodeNomadColourPixels,decodeNomadHeightPNG,encodeNomadColourPNG,encodeNomadScalarPNG} from './nomad-scalar-png.js?v=0.36.18.1507';
import {placed} from './material-placement.js?v=0.36.18.1507';

const clamp=n=>Math.max(0,Math.min(1,n));
const smooth=n=>{n=clamp(n);return n*n*(3-2*n);};
const defaults={
 edge:{label:'Edge wear · convex',color:'#a6a19a',strength:.85,reach:.045,roughness:.32,metalness:.75},
 cavity:{label:'Cavity grime · concave',color:'#302824',strength:.8,reach:.06,roughness:.88,metalness:0},
 ao:{label:'Occluded dirt · ray traced',color:'#43372c',strength:.8,reach:.3,roughness:.9,metalness:0},
 dust:{label:'Top dust · local +Y',color:'#b9ab90',strength:.55,reach:.05,roughness:.9,metalness:0}
};
export const SMART_PRESETS=Object.freeze(Object.entries(defaults).map(([id,p])=>Object.freeze({id,label:p.label})));
export function defaultSmartSettings(mode='edge'){const p=defaults[mode];if(!p)throw Error('Unknown smart material mask.');const {label,...settings}=p;return {mode,...settings};}
function checkedSettings(s){
 if(!s||!Object.hasOwn(defaults,s.mode)||!/^#[0-9a-f]{6}$/i.test(s.color)||
 ![s.strength,s.roughness,s.metalness].every(n=>Number.isFinite(n)&&n>=0&&n<=1)||
 !Number.isFinite(s.reach)||s.reach<.002||s.reach>(s.mode==='ao'?.5:.15))throw Error('Invalid smart material settings.');
 return {mode:s.mode,color:s.color,strength:s.strength,reach:s.reach,roughness:s.roughness,metalness:s.metalness};
}
const checkSignal=signal=>{if(signal?.aborted)throw Error('Smart material cancelled.');};

function normalizeTriangles(triangles){
 const bounds=new THREE.Box3();for(const t of triangles)for(const p of t.p){if(![p.x,p.y,p.z].every(Number.isFinite))throw Error('Smart materials need finite mesh positions.');bounds.expandByPoint(p);}
 const diagonal=bounds.getSize(new THREE.Vector3()).length();
 if(!Number.isFinite(diagonal)||diagonal<1e-12)throw Error('Smart materials need finite non-zero object bounds.');
 for(const t of triangles){
  for(const p of t.p)p.sub(bounds.min).divideScalar(diagonal);
  const n=new THREE.Vector3().subVectors(t.p[1],t.p[0]).cross(new THREE.Vector3().subVectors(t.p[2],t.p[0]));
  if(n.lengthSq()<1e-24)throw Error('Smart materials need non-degenerate surface triangles.');
  t.normal=n.normalize();const [a,b,c]=t.uv;
  t.den=(b[1]-c[1])*(a[0]-c[0])+(c[0]-b[0])*(a[1]-c[1]);
  if(!Number.isFinite(t.den)||Math.abs(t.den)<1e-14)throw Error('Smart materials need non-degenerate face UVs.');
 }
}
function foldEdges(triangles,mode){
 const byFace=new Map();
 for(let i=0;i<triangles.length;i++){
  const t=triangles[i];
  for(let j=0;j<3;j++){
   const k=t.next[j],other=triangles[k];
   // Coplanar triangulation diagonals and open/non-manifold borders are not
   // physical folds; only the original shared polygon edge qualifies.
   if(k<0||k<=i||!other||other.face===t.face)continue;
   const aId=t.ids[(j+1)%3],bId=t.ids[(j+2)%3],reverse=other.ids.findIndex((id,n)=>id===bId&&other.ids[(n+1)%3]===aId);
   if(reverse<0)throw Error('Edge/cavity masks require consistently oriented shared faces. Repair flipped normals first.');
   const a=t.p[(j+1)%3],b=t.p[(j+2)%3],d=new THREE.Vector3().subVectors(b,a),len2=d.lengthSq();
   if(len2<1e-24)continue;
   const dot=clamp((t.normal.dot(other.normal)+1)/2)*2-1,angle=Math.acos(dot);
   if(angle<1e-4)continue;
   // Relative to the outward normal, the neighbour's opposite corner lies
   // inside a convex surface and above a concave one. Test both sides.
   const signA=new THREE.Vector3().subVectors(other.p[(reverse+2)%3],a).dot(t.normal),
         signB=new THREE.Vector3().subVectors(t.p[j],a).dot(other.normal);
   const concave=signA>1e-10&&signB>1e-10,convex=signA< -1e-10&&signB< -1e-10;
   if(mode==='edge'?!convex:!concave)continue;
   const edge={a,b,d,len2,weight:Math.min(1,angle/(Math.PI/2))};
   for(const face of [t.face,other.face]){if(!byFace.has(face))byFace.set(face,[]);byFace.get(face).push(edge);}
  }
 }
 return byFace;
}
function sampleAO(ao,face,u,v){
 const last=ao.width-1,x=u*last,y=v*last,bx=Math.floor(x),by=Math.floor(y),tx=x-bx,ty=y-by;
 let sum=0,weight=0;
 for(let j=0;j<2;j++)for(let i=0;i<2;i++){
  const at=Math.min(last,bx+i)+Math.min(last,by+j)*ao.width,w=(i?tx:1-tx)*(j?ty:1-ty);
  if(w&&ao.coverage[at]&&ao.labels[at]===face){sum+=ao.pixels[at]*w;weight+=w;}
 }
 // Never fill a thin unsampled face from a nearby unrelated UV island.
 return weight?1-sum/(255*weight):0;
}
function* maskTask(geometry,triangles,domain,size,s,ao,faceCount){
 const pixels=new Uint8Array(size*size),covered=new Uint8Array(faceCount),folds=s.mode==='edge'||s.mode==='cavity'?foldEdges(triangles,s.mode):null;
 const point=new THREE.Vector3(),diff=new THREE.Vector3();let work=0,hit=0,coverage=0;
 for(let y=0;y<size;y++){
  if(y%8===0)yield {progress:y/size};
  for(let x=0;x<size;x++){
   const at=y*size+x,ti=domain.triangleAt[at];if(ti<0)continue;
   const t=triangles[ti],face=t.face,u=(x+.5)/size,v=(y+.5)/size;covered[face]=1;coverage++;
   let value=0;
   if(s.mode==='ao'){value=sampleAO(ao,face,u,v);}
   else if(s.mode==='dust')value=smooth((t.normal.y-.05)/.95);
   else{
    const edges=folds.get(face);if(!edges?.length)continue;
    work+=edges.length;if(work>64e6)throw Error('Smart edge bake exceeds its bounded raster budget. Use 1K or simplify the mesh.');
    const [a,b,c]=t.uv,w0=((b[1]-c[1])*(u-c[0])+(c[0]-b[0])*(v-c[1]))/t.den,w1=((c[1]-a[1])*(u-c[0])+(a[0]-c[0])*(v-c[1]))/t.den;
    point.copy(t.p[0]).multiplyScalar(w0).addScaledVector(t.p[1],w1).addScaledVector(t.p[2],1-w0-w1);
    for(const e of edges){
     diff.subVectors(point,e.a);const along=clamp(diff.dot(e.d)/e.len2),distance=diff.addScaledVector(e.d,-along).length();
     value=Math.max(value,e.weight*smooth(1-distance/s.reach));
    }
   }
   pixels[at]=Math.round(255*clamp(value));if(pixels[at])hit++;
  }
 }
 if(!coverage)throw Error('Smart materials need covered UV texels.');
 // At 1K/2K every source face must own at least one texel, or the native
 // material treatment would silently miss small charts. Preview may omit them.
 const missing=covered.reduce((n,v)=>n+!v,0);
 if(size>=1024&&missing)throw Error('Some UV faces are smaller than a texel; use 2K or repack UVs.');
 // Use the established atlas padding owner, with exact occupied texels. Work
 // on a temporary RGB copy only, then recover scalar mask. Original map pixels
 // and native UV layout are not touched. Non-island space stays neutral.
 const rgba=new Uint8Array(pixels.length*4);
 for(let i=0;i<pixels.length;i++)rgba[i*4]=pixels[i];
 yield {progress:1};padPaintPixels(rgba,size,geometry,4,rgba,rgba,size===2048);
 for(let i=0;i<pixels.length;i++)pixels[i]=rgba[i*4];
 return {pixels,coverage,hit,missing,size};
}
export async function createSmartMaterialMask({mesh,payload,owner,size=256,settings,signal,progress=()=>{}}){
 const s=checkedSettings(settings);
 if(![256,1024,2048].includes(size)||typeof owner?.buildUVPreviewGeometry!=='function')throw Error('Smart material needs a supported UV atlas.');
 checkSignal(signal);
 const report=inspectImportedUV(mesh,payload,owner.topologySignature),overlap=measureUVOverlap(payload,report,{includeFaceIds:true});
 if(report.state!=='ready'||report.mappedFaces!==report.faces||report.outsideCorners||report.missingFaces)throw Error('Smart materials require complete current UVs inside tile 0–1. Auto Unwrap and Pack first.');
 if(overlap?.state!=='ready'||overlap.faces)throw Error(overlap?.faces?'Overlapping UV islands cannot hold smart materials. Pack separate islands first.':'UV overlap could not be verified within the smart material budget.');
 const geometry=owner.buildUVPreviewGeometry(mesh,payload,{faceIndices:true});
 if(!geometry)throw Error('Original UV triangle ownership unavailable.');
 try{
  const triangles=createPaintTriangleGraph({geometry,mesh,payload,topologySignature:owner.topologySignature});
  normalizeTriangles(triangles);
  // Reuse the actual original-UV async ray tracer at the bounded 64/16
  // setting (higher resolutions available separately in Paint AO).
  const ao=s.mode==='ao'?await bakePaintAOAsync({geometry,mesh,payload,topologySignature:owner.topologySignature,size:64,samples:16,radius:s.reach},{signal,onProgress:p=>progress(p*.65)}):null;
  checkSignal(signal);progress(ao?.65:.05);
  const domain=createPaintFilterDomain(geometry,size,null,{captureTriangles:true,pixelCenters:true});
  return await runPaintAOTask(maskTask(geometry,triangles,domain,size,s,ao,mesh.faces.length),{signal,onProgress:p=>progress((ao?.65:.05)+p*(ao?.35:.95))});
 }finally{geometry.dispose();}
}
const linear=Float64Array.from({length:256},(_,i)=>{const s=i/255;return s<=.04045?s/12.92:((s+.055)/1.055)**2.4;});
const srgb=n=>Math.round(255*(n<=.0031308?n*12.92:1.055*n**(1/2.4)-.055));
const wrap=(n,d)=>(n%d+d)%d;
function readSample(raw,x,y,size,channel,isColor){
 const w=raw.width,h=raw.height,stride=isColor?4:1,pixels=isColor?raw.rgba:raw.samples;
 if(w===size&&h===size){const a=pixels[(y*w+x)*stride+channel];return isColor?linear[a]:a/255;}
 const fx=(x+.5)*w/size-.5,fy=(y+.5)*h/size-.5,bx=Math.floor(fx),by=Math.floor(fy),tx=fx-bx,ty=fy-by,x0=wrap(bx,w),x1=wrap(bx+1,w),y0=wrap(by,h),y1=wrap(by+1,h);
 const a=pixels[(y0*w+x0)*stride+channel],b=pixels[(y0*w+x1)*stride+channel],c=pixels[(y1*w+x0)*stride+channel],d=pixels[(y1*w+x1)*stride+channel];
 return isColor?(linear[a]*(1-tx)+linear[b]*tx)*(1-ty)+(linear[c]*(1-tx)+linear[d]*tx)*ty:((a*(1-tx)+b*tx)*(1-ty)+(c*(1-tx)+d*tx)*ty)/255;
}
function* compositeTask(raw,mask,size,s,slot,factor){
 const color=slot==='color',rgb=[1,3,5].map(i=>linear[parseInt(s.color.slice(i,i+2),16)]),out=new Uint8Array(size*size*4);
 for(let y=0;y<size;y++){
  if(y%8===0)yield {progress:y/size};
  for(let x=0;x<size;x++){
   const at=y*size+x,o=at*4,w=mask[at]/255*s.strength;
   if(color){
    for(let c=0;c<3;c++){const before=raw?readSample(raw,x,y,size,c,true):1;out[o+c]=srgb(clamp(before*(1-w)+rgb[c]*w));}
   }else{
    const before=(raw?readSample(raw,x,y,size,0,false):1)*factor,n=Math.round(255*clamp(before*(1-w)+s[slot]*w));
    out[o]=out[o+1]=out[o+2]=n;
   }
   out[o+3]=255;
  }
 }
 return out;
}
function* resizeOpacity(raw,size){
 const rgba=new Uint8Array(size*size*4);
 for(let y=0;y<size;y++){
  if(y%8===0)yield {progress:y/size};
  for(let x=0;x<size;x++){const at=(y*size+x)*4,n=Math.round(255*clamp(readSample(raw,x,y,size,0,false)));rgba[at]=rgba[at+1]=rgba[at+2]=n;rgba[at+3]=255;}
 }
 return rgba;
}
export function smartMaterialMinimumSize(base){
 return Math.max(...['color','roughness','metalness','opacity'].map(k=>Math.max(base?.maps?.[k]?.width||0,base?.maps?.[k]?.height||0)))>1024?2048:1024;
}
export function smartMaterialReason(base){
 if(!base?.maps?.color)return 'Choose a valid base material first.';
 if(placed(base.placement))return 'Bake material placement before Smart Wear so the mask stays aligned to the surface.';
 return null;
}
export async function bakeSmartMaterial({mesh,payload,owner,base,size,settings,prepare,signal,progress=()=>{}}){
 const s=checkedSettings(settings),reason=smartMaterialReason(base);if(reason)throw Error(reason);
 if(![256,1024,2048].includes(size)||size!==256&&size<smartMaterialMinimumSize(base))throw Error('Choose 2K to retain your existing source resolution.');
 if(typeof prepare!=='function')throw Error('Material map validator unavailable.');
 const mask=await createSmartMaterialMask({mesh,payload,owner,size,settings:s,signal,progress:p=>progress(p*.55)});
 checkSignal(signal);
 const maps={...base.maps},values={...base.values},slots=['color','roughness','metalness'];
 for(let i=0;i<slots.length;i++){
  const slot=slots[i],map=base.maps[slot],color=slot==='color';
  const raw=map?await (color?decodeNomadColourPixels(map.data,true):decodeNomadHeightPNG(map.data,true)):null;
  if(raw&&(raw.width!==map.width||raw.height!==map.height||!color&&raw.bitDepth!==8))throw Error('Smart material source map is invalid.');
  const factor=base.values?.[slot]??(slot==='roughness'?.5:0);
  if(!color&&(!Number.isFinite(factor)||factor<0||factor>1))throw Error('Invalid base material factor.');
  checkSignal(signal);
  const pixels=await runPaintAOTask(compositeTask(raw,mask.pixels,size,s,slot,factor),{signal,onProgress:p=>progress(.55+(i+p)*.13)});
  checkSignal(signal);
  const data=await (color?encodeNomadColourPNG(pixels,size,size,true):encodeNomadScalarPNG(pixels,size,size,1));
  checkSignal(signal);
  maps[slot]=await prepare(slot,data,'Smart '+s.mode+' '+slot+'.png');
  if(!color)values[slot]=1;
 }
 // GLB folds opacity into the base-colour PNG. Match the new bake
 // size for arbitrary source dimensions that the existing GLB packer cannot
 // otherwise merge. Equal-size opacity bytes and its independent factor are
 // retained exactly. Bilinear resize matches the native repeating sampler;
 // the minimum output resolution never drops a high-resolution source.
 const opacity=base.maps.opacity;
 if(size!==256&&opacity&&(opacity.width!==size||opacity.height!==size)){
  checkSignal(signal);const raw=await decodeNomadHeightPNG(opacity.data,true);
  if(raw.bitDepth!==8||raw.width!==opacity.width||raw.height!==opacity.height)throw Error('Invalid opacity source.');
  const rgba=await runPaintAOTask(resizeOpacity(raw,size),{signal,onProgress:p=>progress(.94+.06*p)});
  checkSignal(signal);maps.opacity=await prepare('opacity',await encodeNomadScalarPNG(rgba,size,size,1),'Smart atlas opacity.png');
 }
 checkSignal(signal);progress(1);
 if(Object.values(maps).reduce((n,m)=>n+m.data.byteLength,0)>24*1024*1024)throw Error('Smart material exceeds the 24 MiB material budget. Choose 1K or smaller source maps.');
 return {draft:{maps,values},mask:{hit:mask.hit,coverage:mask.coverage,missing:mask.missing},size};
}
