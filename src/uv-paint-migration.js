import {paintTargetKey,paintTargetDigest} from './paint-target.js?v=0.36.18.1340';
import {captureColourResource} from './paint-resource.js?v=898';
import {captureLayeredColourResource,capturePaintResource} from './paint-layer-resource.js?v=0.36.18.1033';
import {captureRoughnessResource} from './roughness-resource.js?v=0.36.18.1075';
import {captureMetalnessResource} from './metalness-resource.js?v=0.36.18.1075';
import {captureOpacityResource} from './opacity-resource.js?v=0.36.18.1075';
import {validateAutoUnwrapResult} from './auto-unwrap-core.js?v=0.36.18.1200';

const channels=[['colourPaint',4,captureColourResource,255],['roughnessPaint',1,captureRoughnessResource,255],['metalnessPaint',1,captureMetalnessResource,0],['opacityPaint',1,captureOpacityResource,255]];
export function paintMigrationError(object,mesh,signature){
 const p=object?.glbPassthrough;
 if(!p||p.source!=='boxlab'||p.version!==1||p.uvTopologySignature!==signature?.(mesh)||!Array.isArray(p.uvCorners)||p.uvCorners.length!==mesh?.faces?.length)return 'Paint migration needs complete native Base UVs';
 if(object.locked||object.sourceId||object.kind==='reference'||object.booleanRecipe||object.arrayRecipe||object.curveProfile||object.materials||object.textures||mesh.uvs||mesh.faceUVs||mesh.uvLayers||(object.settings?.meshRelax>0||object.settings?.meshSmooth>0)||object.settings?.subd||Object.values(object.settings?.mirror||{}).some(Boolean))return 'Paint migration needs an independent unevaluated Base mesh';
 if(!channels.some(([field])=>object[field]))return 'There is no stored paint to migrate';
 if(object.colourPaint&&!([1,2,3].includes(object.colourPaint.version)))return 'Unsupported colour paint needs a separate migration';
 if(!mesh.faces.length||mesh.faces.reduce((n,f)=>n+f.length,0)>20000)return 'Paint migration supports at most 20,000 corners';
 return null;
}
const cross=(a,b,p)=>(b[0]-a[0])*(p[1]-a[1])-(b[1]-a[1])*(p[0]-a[0]);
// Both source and destination use the UV-v0-first byte order. Triangles come
// from the export preview owner, so concave polygons retain its triangulation.
// Explicit source-only wrap is for imported texture baking, not authored
// BoxLab paint. Source samples use texel centres and ordinary sampler wrapping.
const SOURCE_WRAPS=[10497,33071,33648];
function sourceTexel(value,size,wrap){
 const n=Math.floor(value*size);
 if(wrap===10497)return ((n%size)+size)%size;
 if(wrap===33648){const period=size*2,pos=((n%period)+period)%period;return pos<size?pos:period-1-pos;}
 return Math.min(size-1,Math.max(0,n));
}
export function migratePaintPixels(source,oldUV,newUV,triangles,channelsCount,empty=255,{padding=0,sourceWrap=null}={}){
 const {width,height,pixels}=source;
 if(sourceWrap!==null&&(!Array.isArray(sourceWrap)||sourceWrap.length!==2||sourceWrap.some(n=>!SOURCE_WRAPS.includes(n))))throw Error('Unsupported imported UV sampler');
 const sourceMin=sourceWrap?-4:0,sourceMax=sourceWrap?4:1;
 if(!(pixels instanceof Uint8Array)||pixels.length!==width*height*channelsCount||width>1024||height>1024)throw Error('Invalid paint map');
 const output=new Uint8Array(pixels.length).fill(empty),occupied=new Uint8Array(width*height);
 const wrapU=sourceWrap?.[0],wrapV=sourceWrap?.[1];
 for(const t of triangles){
  const a=t.corners.map(j=>newUV[t.face]?.[j]),b=t.corners.map(j=>oldUV[t.face]?.[j]);
  if(a.some(p=>!p||p.length!==2||p.some(v=>!Number.isFinite(v)||v<0||v>1))||b.some(p=>!p||p.length!==2||p.some(v=>!Number.isFinite(v)||v<sourceMin||v>sourceMax)))throw Error(sourceWrap?'Imported texture bake requires complete bounded source and 0–1 destination UVs':'Paint migration needs complete 0–1 UVs');
  const area=cross(a[0],a[1],a[2]);if(Math.abs(area)<1e-12)throw Error('Paint migration encountered a collapsed triangle');
  const minX=Math.max(0,Math.floor(Math.min(...a.map(p=>p[0]))*width)),maxX=Math.min(width-1,Math.ceil(Math.max(...a.map(p=>p[0]))*width));
  const minY=Math.max(0,Math.floor(Math.min(...a.map(p=>p[1]))*height)),maxY=Math.min(height-1,Math.ceil(Math.max(...a.map(p=>p[1]))*height));
  // Keep the exact old cross-product arithmetic/order, but do not allocate a
  // point for every texel or resample a previously covered shared edge.
  const ax=a[0][0],ay=a[0][1],bx=a[1][0]-ax,by=a[1][1]-ay,cx=a[2][0]-ax,cy=a[2][1]-ay;
  for(let y=minY;y<=maxY;y++){
   const py=(y+.5)/height-ay,row=y*width;
   for(let x=minX;x<=maxX;x++){
    const at=row+x;if(occupied[at])continue;
    const px=(x+.5)/width-ax,w1=(px*cy-py*cx)/area,w2=(bx*py-by*px)/area,w0=1-w1-w2;
    if(Math.min(w0,w1,w2)<-1e-9)continue;
    const u=w0*b[0][0]+w1*b[1][0]+w2*b[2][0],v=w0*b[0][1]+w1*b[1][1]+w2*b[2][1];
    const src=(sourceTexel(v,height,wrapV)*width+sourceTexel(u,width,wrapU))*channelsCount,dst=at*channelsCount;
    occupied[at]=1;
    for(let k=0;k<channelsCount;k++)output[dst+k]=pixels[src+k];
   }
  }
 }
 // Extend edge texels into the island gutter for linear/mipmap filtering.
 // Take each ring from the preceding one so no authored interior is replaced.
 if(padding){
  if(!Number.isInteger(padding)||padding<0||padding>4)throw Error('Invalid UV image padding');
  // Stamp newly filled texels with their generation. A ring can only read
  // earlier stamps: this exactly retains left/right/up/down priority and
  // the prior simultaneous-ring semantics with no per-texel arrays.
  for(let stamp=2;stamp<=padding+1;stamp++){
   let added=false;
   for(let y=0;y<height;y++){
    const row=y*width;
    for(let x=0;x<width;x++){
     const at=row+x;if(occupied[at])continue;
     let from=-1;
     if(x>0&&occupied[at-1]&&occupied[at-1]<stamp)from=at-1;
     else if(x+1<width&&occupied[at+1]&&occupied[at+1]<stamp)from=at+1;
     else if(y>0&&occupied[at-width]&&occupied[at-width]<stamp)from=at-width;
     else if(y+1<height&&occupied[at+width]&&occupied[at+width]<stamp)from=at+width;
     if(from<0)continue;
     const src=from*channelsCount,dst=at*channelsCount;
     for(let k=0;k<channelsCount;k++)output[dst+k]=output[src+k];
     occupied[at]=stamp;added=true;
    }
   }
   if(!added)break;
  }
 }
 return output;
}
function migrateColour(resource,oldUV,newUV,triangles,binding){
 if(resource.version===1)return captureColourResource({width:resource.width,height:resource.height,binding,pixels:migratePaintPixels(resource,oldUV,newUV,triangles,4,255)});
 const stack=capturePaintResource(resource).layers;
 const base=captureColourResource({...stack.base,binding,pixels:migratePaintPixels(stack.base,oldUV,newUV,triangles,4,255)});
 const layers=stack.layers.map(layer=>({...layer,
  pixels:migratePaintPixels({width:base.width,height:base.height,pixels:layer.pixels},oldUV,newUV,triangles,4,0),
  mask:layer.mask?{...layer.mask,pixels:migratePaintPixels({width:base.width,height:base.height,pixels:layer.mask.pixels},oldUV,newUV,triangles,1,0)}:null
 }));
 // Image placement is defined in object/world space. The original encoded
 // source remains editable; only its retained UV raster preview is migrated.
 return captureLayeredColourResource({version:stack.version,base,layers});
}
export async function commitPaintedAutoUV(object,mesh,owner,history,candidate,input,isCurrent=()=>true){
 const error=paintMigrationError(object,mesh,owner?.topologySignature);if(error)return {ok:false,reason:error};
 if(!history?.capture||!history?.checkpointSnapshot)return {ok:false,reason:'Scene history is not ready'};
 const previous=object.glbPassthrough,resources=channels.map(([field])=>object[field]);
 try{
  validateAutoUnwrapResult(input,candidate);
  validateAutoUnwrapResult(input,{uvCorners:previous.uvCorners});
  const oldBinding=await paintTargetDigest(paintTargetKey(object,mesh,owner));
  const nextPayload={...previous,uvCorners:candidate.uvCorners};
  const newBinding=await paintTargetDigest(paintTargetKey({...object,glbPassthrough:nextPayload},mesh,owner));
  const replacements=channels.map(([field,count,capture,empty],i)=>{
   const resource=resources[i];if(!resource)return null;
   if(resource.binding!==oldBinding)throw Error('Stored paint binding does not match current UVs');
   if(field==='colourPaint')return migrateColour(resource,previous.uvCorners,candidate.uvCorners,input.triangles,newBinding);
   const pixels=migratePaintPixels(resource,previous.uvCorners,candidate.uvCorners,input.triangles,count,empty);
   return capture({width:resource.width,height:resource.height,binding:newBinding,pixels});
  });
  if(!isCurrent()||object.glbPassthrough!==previous||channels.some(([field],i)=>object[field]!==resources[i]))throw Error('Paint changed or preview cancelled during migration');
  const before=history.capture();if(!before||!history.checkpointSnapshot(before,mesh))throw Error('Could not record paint migration');
  object.glbPassthrough=nextPayload;channels.forEach(([field],i)=>{if(replacements[i])object[field]=replacements[i];});
  return {ok:true,changed:true,painted:true};
 }catch(e){return {ok:false,reason:e.message};}
}
