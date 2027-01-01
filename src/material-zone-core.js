// Bake one complete material onto complete, non-overlapping UV islands. This
// produces the existing single native PBR atlas, not a new interchange format
// or an independent live multi-material recipe. The caller owns private preview
// and the one existing material-history transaction.
import {inspectImportedUV} from './imported-uv-inspection.js?v=0.36.18.1502';
import {measureUVOverlap} from './uv-overlap-metric.js?v=0.36.18.1492';
import {materialPlacement} from './material-placement.js?v=0.36.18.1507';
import {decodeNomadColourPixels,decodeNomadHeightPNG,encodeNomadColourPNG,encodeNomadDataPNG,encodeNomadScalarPNG,encodeNomadHeight16PNG} from './nomad-scalar-png.js?v=0.36.18.1507';

const SLOTS=['color','normal','roughness','metalness','emissive','opacity','displacement'];
const RGB=new Set(['color','normal','emissive']);
const SRGB=new Set(['color','emissive']);
const CAP=24*1024*1024;
const fail=message=>{throw Error(message);};
const clamp=x=>Math.max(0,Math.min(1,x));
const linear=Float64Array.from({length:256},(_,i)=>{const s=i/255;return s<=.04045?s/12.92:((s+.055)/1.055)**2.4;});
const srgb=x=>Math.round(255*(x<=.0031308?12.92*x:1.055*x**(1/2.4)-.055));
const wrap=(n,d)=>(n%d+d)%d;
const defaultValues={roughness:.5,metalness:0,normal:1,emissive:1,opacity:1,displacement:.1,displacementMid:.5};

export function materialZoneTargets(mesh,payload,signature,{selectedFaces=[]}={}){
 const report=inspectImportedUV(mesh,payload,signature);
 if(report.state!=='ready'||report.mappedFaces!==report.faces||report.previewFaces.length!==report.faces||report.outsideCorners||report.islandCount<2)return {reason:'Material zones need two or more complete UV islands in tile 0–1. Auto Unwrap with Facegroups, or draw seams and Pack first.',targets:[]};
 const targets=Array.from({length:report.islandCount},(_,id)=>({kind:'island',id,label:'Island '+(id+1),faces:[]}));
 const groups=new Map();
 for(let f=0;f<report.faces;f++){
  targets[report.faceIslands[f]].faces.push(f);
  const name=mesh.faceGroups?.[f];if(typeof name==='string'&&name.trim()){if(!groups.has(name))groups.set(name,[]);groups.get(name).push(f);}
 }
 function wholeCharts(faces){
  if(!faces.length||faces.length>=report.faces||faces.some(f=>!Number.isInteger(f)||!mesh.faces[f]))return false;
  const ids=new Set(faces),islands=new Set(faces.map(f=>report.faceIslands[f]));
  // Shared UV borders across material zones produce filtering bleed. Require
  // complete charts, not arbitrary polygons inside a connected island.
  return ![...islands].some(i=>targets[i].faces.some(f=>!ids.has(f)));
 }
 const chosen=[...new Set(selectedFaces)];const selected=wholeCharts(chosen)?[{kind:'selection',id:'selected',label:'Selected faces',faces:chosen}]:[];
 const groupTarget=([name,faces])=>wholeCharts(faces)?{kind:'facegroup',id:name,label:'Facegroup · '+name,faces}:null;
 const grouped=[...groups].sort(([a],[b])=>a.localeCompare(b)).map(groupTarget).filter(Boolean);
 // Keep the iPad chooser bounded. Dense atlases can still use an exact
 // selected complete-chart set or named Facegroup without thousands of rows.
 return {report,targets:[...selected,...grouped.slice(0,256-selected.length),...targets.slice(0,Math.max(0,256-selected.length-Math.min(grouped.length,256)))],...(grouped.length+targets.length+selected.length>256?{limited:true}:{})};
}

function assertTarget(mesh,payload,owner,target){
 const {report,targets,reason}=materialZoneTargets(mesh,payload,owner.topologySignature,{selectedFaces:target?.kind==='selection'?target.faces:[]});
 if(reason)fail(reason);
 const found=targets.find(t=>t.kind===target?.kind&&t.id===target?.id);
 if(!found||!found.faces.length||found.faces.length===mesh.faces.length)fail('Choose a complete UV island or a Facegroup separated by UV seams.');
 const overlap=measureUVOverlap(payload,report,{includeFaceIds:true});
 if(overlap?.state!=='ready'||overlap.faces)fail(overlap?.faces?'Overlapping UV islands cannot hold different materials. Pack separate islands first.':'UV overlap could not be verified within the zone budget.');
 return found;
}
function sizeFor(base,over){return Math.max(...[base,over].flatMap(d=>Object.values(d.maps).map(m=>Math.max(m.width,m.height))))>1024?2048:1024;}

// Reuse the exact export preview triangles and source-face ownership, never
// triangulate a face independently. Half-texel centres match native PNG rows.
export function createMaterialZoneMask(mesh,payload,owner,target,size){
 if(![1024,2048].includes(size)||typeof owner?.buildUVPreviewGeometry!=='function')fail('Material zone atlas unavailable.');
 const found=assertTarget(mesh,payload,owner,target),selected=new Set(found.faces);
 const geometry=owner.buildUVPreviewGeometry(mesh,payload,{faceIndices:true});
 if(!geometry)fail('Original UV face ownership unavailable.');
 try{
  const uv=geometry.attributes?.uv,index=geometry.index,faces=geometry.userData?.boxlabTriangleFaces,count=index?.count??uv?.count;
  if(!uv||!Number.isInteger(count)||count%3||count>60000||!Array.isArray(faces)||faces.length!==count/3)fail('Original UV face ownership unavailable.');
  const labels=new Uint8Array(size*size),seen=new Uint8Array(mesh.faces.length);let work=0;
  for(let i=0;i<count;i+=3){
   const face=faces[i/3],label=selected.has(face)?2:1;
   if(!Number.isInteger(face)||!mesh.faces[face])fail('Invalid original UV face ownership.');
   const ids=[0,1,2].map(k=>index?index.getX(i+k):i+k),u=ids.map(k=>uv.getX(k)),v=ids.map(k=>uv.getY(k));
   if([...u,...v].some(n=>!Number.isFinite(n)||n< -1e-7||n>1+1e-7))fail('Material zones need UVs inside tile 0–1.');
   const d=(v[1]-v[2])*(u[0]-u[2])+(u[2]-u[1])*(v[0]-v[2]);if(Math.abs(d)<1e-14)fail('Collapsed UV triangles cannot hold a material zone.');
   const x0=Math.max(0,Math.ceil(Math.min(...u)*size-.5)),x1=Math.min(size-1,Math.floor(Math.max(...u)*size-.5));
   const y0=Math.max(0,Math.ceil(Math.min(...v)*size-.5)),y1=Math.min(size-1,Math.floor(Math.max(...v)*size-.5));
   if(x1<x0||y1<y0)continue;
   work+=(x1-x0+1)*(y1-y0+1);if(work>(size===2048?8e6:2e6))fail('Material zone exceeds its bounded UV raster budget.');
   for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){
    const a=(x+.5)/size,b=(y+.5)/size,w0=((v[1]-v[2])*(a-u[2])+(u[2]-u[1])*(b-v[2]))/d,w1=((v[2]-v[0])*(a-u[2])+(u[0]-u[2])*(b-v[2]))/d;
    if(Math.min(w0,w1,1-w0-w1)< -1e-8)continue;
    const at=y*size+x;if(labels[at]&&labels[at]!==label)fail('Material zone borders share texels. Separate and Pack islands first.');
    labels[at]=label;seen[face]=1;
   }
  }
  if(seen.some(n=>!n))fail('One or more UV faces are smaller than a texel. Repack or use a larger material atlas.');
  // Both zones get 4 texels of continuation in unused atlas space. Verify
  // even diagonal/wrapped neighbours so repeating texture edges are safe;
  // fail rather than allowing ambiguous cross-zone padding.
  const stride=size,dist=new Uint8Array(labels.length),queue=new Uint32Array(labels.length);
  let tail=0;for(let at=0;at<labels.length;at++)if(labels[at]){dist[at]=1;queue[tail++]=at;}
  for(let head=0;head<tail;head++){
   const at=queue[head],step=dist[at],y=(at/stride)|0,x=at-y*stride,ownerLabel=labels[at];
   if(step>4)continue;
   const x0=x?x-1:stride-1,x1=x+1<stride?x+1:0,y0=(y?y-1:stride-1)*stride,y1=(y+1<stride?y+1:0)*stride,row=y*stride;
   for(const to of [y0+x0,y0+x,y0+x1,row+x0,row+x1,y1+x0,y1+x,y1+x1]){
    const other=labels[to];if(other&&other!==ownerLabel)fail('Pack UV islands with at least 8 texels of separation before baking different materials.');
    if(!other){labels[to]=ownerLabel;dist[to]=step+1;queue[tail++]=to;}
   }
  }
  return {labels,target:found,size};
 }finally{geometry.dispose();}
}

function zoneCompatibility(base,over){
 for(const d of [base,over]){
  if(!d?.maps?.color||!Object.keys(d.maps).every(s=>SLOTS.includes(s)))fail('Choose a complete supported PBR material.');
  materialPlacement(d.placement);
  for(const [slot,m] of Object.entries(d.maps)){
   if(!m||!(m.data instanceof Uint8Array)||![m.width,m.height].every(n=>Number.isInteger(n)&&n>=16&&n<=2048))fail('Invalid zone material map.');
  }
  for(const [k,fallback] of Object.entries(defaultValues)){const n=d.values?.[k]??fallback;if(!Number.isFinite(n)||n<0||n>(k==='normal'?2:1))fail('Invalid zone material factor.');}
 }
 if(base.maps.displacement&&over.maps.displacement&&(base.values.displacementMid??.5)!==(over.values.displacementMid??.5))fail('Match both displacement midpoints before baking a material zone.');
}
function heightSettings(base,over){
 const has=[base,over].filter(d=>d.maps.displacement);
 return {mid:has[0]?.values.displacementMid??.5,factor:Math.max(0,...has.map(d=>d.values.displacement??.1))};
}
function factor(d,s){return d.values?.[s]??defaultValues[s];}
async function source(d,slot){
 const map=d.maps[slot],p=materialPlacement(d.placement);
 if(!map)return {p,has:false,d};
 const raw=RGB.has(slot)?await decodeNomadColourPixels(map.data,true):await decodeNomadHeightPNG(map.data,true);
 if(raw.width!==map.width||raw.height!==map.height||(!RGB.has(slot)&&raw.bitDepth!==8&&!(slot==='displacement'&&raw.bitDepth===16)))fail('Zone material bytes do not match their validated map dimensions or precision.');
 if(raw.rgba?.some((n,i)=>i%4===3&&n!==255))fail('Zone material requires opaque RGB maps and separate opacity.');
 // Precompute affine terms and channel data here; each destination pixel only
 // samples the active owner's wrapped source. No full per-map resampled copy.
 const cos=Math.cos(p.rotation),sin=Math.sin(p.rotation);
 return {p,cos,sin,c:cos*p.repeat,s:sin*p.repeat,has:true,d,w:raw.width,h:raw.height,pixels:raw.rgba??raw.samples,depth:raw.bitDepth??8};
}
function sampleAt(s,u,v,channels,linearColour,out){
 const su=s.c*u+s.s*v+s.p.u,sv=-s.s*u+s.c*v+s.p.v,fx=su*s.w-.5,fy=sv*s.h-.5,bx=Math.floor(fx),by=Math.floor(fy),tx=fx-bx,ty=fy-by;
 const x0=wrap(bx,s.w),x1=wrap(bx+1,s.w),y0=wrap(by,s.h),y1=wrap(by+1,s.h);
 for(let k=0;k<channels;k++){
  const a=s.pixels[(y0*s.w+x0)*channels+k],b=s.pixels[(y0*s.w+x1)*channels+k],c=s.pixels[(y1*s.w+x0)*channels+k],e=s.pixels[(y1*s.w+x1)*channels+k];
  out[k]=linearColour&&k<3?(linear[a]*(1-tx)+linear[b]*tx)*(1-ty)+(linear[c]*(1-tx)+linear[e]*tx)*ty:(a*(1-tx)+b*tx)*(1-ty)+(c*(1-tx)+e*tx)*ty;
 }
}
function effectivePixels(slot,sources,labels,size,hs){
 const rgb=RGB.has(slot),isColour=SRGB.has(slot),isHeight=slot==='displacement';
 // Height always gets 16-bit output, retaining precision and avoiding another
 // 8-bit quantisation when effective strengths are normalized.
 const out=isHeight?new Uint16Array(labels.length):new Uint8Array(labels.length*4),tmp=new Float64Array(4);
 for(let at=0;at<labels.length;at++){
  const s=sources[labels[at]===2?1:0],f=factor(s.d,slot);
  if(s.has)sampleAt(s,((at%size)+.5)/size,(((at/size)|0)+.5)/size,rgb?4:1,isColour,tmp);
  if(isHeight){const raw=s.has?tmp[0]/(s.depth===16?65535:255):hs.mid,value=s.has&&hs.factor>0?hs.mid+(raw-hs.mid)*f/hs.factor:hs.mid;out[at]=Math.round(65535*clamp(value));continue;}
  const o=at*4;out[o+3]=255;
  if(slot==='normal'){
   if(!s.has){out[o]=128;out[o+1]=128;out[o+2]=255;continue;}
   // Unrotated strength-one samples stay byte-identical, including previous
   // baked zones. Live placement uses source UV = R(-angle) * atlas UV;
   // tangent components must return to the atlas basis via R(+angle).
   // Repeat changes sampling frequency, not normal strength.
   if(f===1&&s.p.rotation===0){out[o]=Math.round(tmp[0]);out[o+1]=Math.round(tmp[1]);out[o+2]=Math.round(tmp[2]);continue;}
   const sx=(tmp[0]/127.5-1)*f,sy=(tmp[1]/127.5-1)*f;
   const x=s.cos*sx-s.sin*sy,y=s.sin*sx+s.cos*sy,z=tmp[2]/127.5-1,n=Math.hypot(x,y,z);
   if(n<1e-12)fail('Invalid zero-length normal vector in zone material.');
   out[o]=Math.round(127.5*(1+x/n));out[o+1]=Math.round(127.5*(1+y/n));out[o+2]=Math.round(127.5*(1+z/n));
  }else if(isColour){
   for(let k=0;k<3;k++){const raw=s.has?tmp[k]:slot==='color'?1:0;out[o+k]=srgb(clamp(slot==='emissive'?raw*f:raw));}
  }else{const val=Math.round(255*clamp((s.has?tmp[0]/255:1)*f));out[o]=out[o+1]=out[o+2]=val;}
 }
 return out;
}
export async function bakeMaterialZone({mesh,payload,owner,target,base,replacement,prepare,progress=()=>{},current=()=>true}){
 zoneCompatibility(base,replacement);
 if(typeof prepare!=='function')fail('Material slot validator unavailable.');
 if(!current())fail('Material zone cancelled.');
 const size=sizeFor(base,replacement),{labels,target:resolved}=createMaterialZoneMask(mesh,payload,owner,target,size),hs=heightSettings(base,replacement);
 const values={...defaultValues,roughness:1,metalness:1,normal:1,emissive:1,opacity:1,displacement:hs.factor,displacementMid:hs.mid},maps={};let bytes=0;
 const mustMap=slot=>slot==='color'||(slot==='roughness'||slot==='metalness'||slot==='opacity')&&(base.maps[slot]||replacement.maps[slot]||factor(base,slot)!==factor(replacement,slot))||!!(base.maps[slot]||replacement.maps[slot]);
 for(const slot of SLOTS){
  if(!current())fail('Material zone cancelled.');
  if(!mustMap(slot)){if(['roughness','metalness','opacity'].includes(slot))values[slot]=factor(base,slot);continue;}
  progress(slot,size);const sources=await Promise.all([source(base,slot),source(replacement,slot)]),pixels=effectivePixels(slot,sources,labels,size,hs);
  let data;if(slot==='displacement')data=await encodeNomadHeight16PNG(pixels,size,size);
  else if(RGB.has(slot))data=await (SRGB.has(slot)?encodeNomadColourPNG:encodeNomadDataPNG)(pixels,size,size,true);
  else data=await encodeNomadScalarPNG(pixels,size,size,1);
  maps[slot]=await prepare(slot,data,'Zone atlas '+slot+'.png');
  bytes+=maps[slot].data.length;if(bytes>CAP)fail('Zone atlas exceeds the 24 MiB material budget. Choose smaller maps.');
 }
 if(!current())fail('Material zone cancelled.');
 return {draft:{maps,values},target:resolved,size};
}
