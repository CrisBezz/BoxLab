// A shared material-space transform never edits mesh or face-corner UVs.
// Native NOM UV convention: clockwise rotation after scaling, about UV zero.
import {decodeNomadColourPixels,decodeNomadHeightPNG,encodeNomadColourPNG,encodeNomadDataPNG,encodeNomadScalarPNG,encodeNomadHeight16PNG} from './nomad-scalar-png.js?v=0.36.18.1507';
export const DEFAULT_MATERIAL_PLACEMENT=Object.freeze({repeat:1,rotation:0,u:0,v:0});
export function materialPlacement(value=DEFAULT_MATERIAL_PLACEMENT){
 if(!value||Object.keys(value).length!==4||!['repeat','rotation','u','v'].every(k=>Number.isFinite(value[k]))||value.repeat<.25||value.repeat>16||Math.abs(value.rotation)>Math.PI||Math.abs(value.u)>1||Math.abs(value.v)>1)throw Error('Material placement is outside the supported range.');
 return {repeat:value.repeat,rotation:value.rotation,u:value.u,v:value.v};
}
export function placed(value){const p=materialPlacement(value);return p.repeat!==1||p.rotation!==0||p.u!==0||p.v!==0;}
export function mapPlacement(value){
 const p=materialPlacement(value);return {scale:[p.repeat,p.repeat],offset:[p.u,p.v],rotation:p.rotation};
}
export function placementFromTexture(t){
 if(!t||!Array.isArray(t.scale)||t.scale.length!==2||t.scale[0]!==t.scale[1]||!Array.isArray(t.offset)||t.offset.length!==2)return null;
 try{return materialPlacement({repeat:t.scale[0],rotation:t.rotation,u:t.offset[0],v:t.offset[1]});}catch{return null;}
}
export function placementUV(u,v,p){
 const c=Math.cos(p.rotation)*p.repeat,s=Math.sin(p.rotation)*p.repeat;
 return [c*u+s*v+p.u,-s*u+c*v+p.v];
}
export function updatePlacementTexture(texture,value){
 if(!texture)return;
 const p=materialPlacement(value),c=Math.cos(p.rotation)*p.repeat,s=Math.sin(p.rotation)*p.repeat;
 texture.repeat.set(p.repeat,p.repeat);texture.offset.set(p.u,p.v);texture.rotation=p.rotation;
 texture.matrixAutoUpdate=false;texture.matrix.set(c,s,p.u,-s,c,p.v,0,0,1);
}
// Bake stable data at original per-map pixel resolution. Repeat wraps both
// axes; bilinear filtering at pixel centres. Colour uses linear-light sampling,
// scalar data and normal map components use raw linear values. Preserve 16-bit
// grayscale height precision. No change to UV corners or other objects.
const linear=Float64Array.from({length:256},(_,i)=>{const s=i/255;return s<=.04045?s/12.92:((s+.055)/1.055)**2.4;});
const srgb=x=>255*(x<=.0031308?12.92*x:1.055*x**(1/2.4)-.055);
export function bakePlacementPixels(pixels,w,h,channels,value,{colour=false}={}){
 const p=materialPlacement(value);if(!placed(p))return pixels.slice();
 if(!Number.isInteger(w)||!Number.isInteger(h)||w<16||h<16||w>2048||h>2048||![1,4].includes(channels)||!(pixels instanceof Uint8Array||pixels instanceof Uint16Array)||pixels.length!==w*h*channels)throw Error('Invalid material placement pixels.');
 const out=new pixels.constructor(pixels.length),wrap=(n,d)=>(n%d+d)%d,c=Math.cos(p.rotation)*p.repeat,s=Math.sin(p.rotation)*p.repeat;
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
  const u=(x+.5)/w,v=(y+.5)/h,fx=(c*u+s*v+p.u)*w-.5,fy=(-s*u+c*v+p.v)*h-.5;
  const bx=Math.floor(fx),by=Math.floor(fy),dx=fx-bx,dy=fy-by,x0=wrap(bx,w),x1=wrap(bx+1,w),y0=wrap(by,h),y1=wrap(by+1,h),at=(y*w+x)*channels;
  for(let k=0;k<channels;k++){
   let a=pixels[(y0*w+x0)*channels+k],b=pixels[(y0*w+x1)*channels+k],d=pixels[(y1*w+x0)*channels+k],e=pixels[(y1*w+x1)*channels+k];
   const rgb=colour&&channels===4&&k<3;if(rgb){a=linear[a];b=linear[b];d=linear[d];e=linear[e];}
   const n=(a*(1-dx)+b*dx)*(1-dy)+(d*(1-dx)+e*dx)*dy;out[at+k]=Math.round(rgb?srgb(n):n);
  }
 }
 return out;
}
export async function bakeMaterialPlacement(draft,prepare,{progress=()=>{},current=()=>true,uvCorners=null}={}){
 const p=materialPlacement(draft.placement);if(!placed(p))return draft;
 if(uvCorners&&uvCorners.some(face=>!Array.isArray(face)||face.some(uv=>!Array.isArray(uv)||uv.some(n=>!Number.isFinite(n)||n< -1e-7||n>1+1e-7))))throw Error('Bake placement requires UVs within the 0–1 tile. Keep live placement for NOM or repack UVs first.');
 const maps={};let total=0;for(const [slot,map] of Object.entries(draft.maps)){
  if(!current())throw Error('Material placement cancelled.');progress(slot);
  const rgb=['color','normal','emissive'].includes(slot),colour=slot!=='normal'&&rgb;
  const raw=rgb?await decodeNomadColourPixels(map.data,true):await decodeNomadHeightPNG(map.data,true),{width:w,height:h}=raw;
  const pixels=bakePlacementPixels(rgb?raw.rgba:raw.samples,w,h,rgb?4:1,p,{colour});let data;
  if(rgb)data=await (colour?encodeNomadColourPNG:encodeNomadDataPNG)(pixels,w,h,true);
  else if(raw.bitDepth===16){if(slot!=='displacement')throw Error('Unsupported scalar precision.');data=await encodeNomadHeight16PNG(pixels,w,h);}
  else{const rgba=new Uint8Array(w*h*4);for(let i=0;i<pixels.length;i++){rgba[4*i+1]=pixels[i];rgba[4*i+3]=255;}data=await encodeNomadScalarPNG(rgba,w,h,1);}
  maps[slot]=await prepare(slot,data,'Placed '+map.name);total+=maps[slot].data.length;if(total>24*1024*1024)throw Error('Placed maps exceed the 24 MiB material budget.');
 }
 if(!current())throw Error('Material placement cancelled.');
 return {maps,values:{...draft.values}};
}
