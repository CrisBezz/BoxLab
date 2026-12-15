export const BEND_LIMIT=90;
export const BEND_FACE_LIMIT=30;
const AXES=['x','y','z'];

// Arc-length centreline; cross-sections rotate with it without scaling.
// The third axis and the entire anchor section stay exactly in place.
export function bendBase(mesh,move,drive,degrees,fixHigh=false){
 if(!AXES.includes(move)||!AXES.includes(drive)||move===drive||!Number.isFinite(degrees)||Math.abs(degrees)>BEND_LIMIT)
  throw Error('Choose two distinct axes and an angle from −90° to +90°.');
 if(!mesh?.vertices?.length||!mesh.faces?.length)throw Error('Select a mesh with faces.');
 let lo=Infinity,hi=-Infinity,loSide=Infinity,hiSide=-Infinity;
 for(const v of mesh.vertices){
  if(AXES.some(k=>!Number.isFinite(v[k])))throw Error('The mesh has invalid coordinates.');
  lo=Math.min(lo,v[drive]);hi=Math.max(hi,v[drive]);
  loSide=Math.min(loSide,v[move]);hiSide=Math.max(hiSide,v[move]);
 }
 const span=hi-lo,mid=loSide/2+hiSide/2;
 if(!Number.isFinite(span)||span<1e-8)throw Error('The mesh has no length along that axis.');
 if(degrees===0)return {mesh:mesh.clone()};
 const curvature=degrees*Math.PI/180/span;
 if(1-Math.max(curvature*(hiSide-mid),curvature*(loSide-mid))<.2)
  throw Error('The inside of the bend is too tight. Reduce the angle or use a longer mesh.');
 const t=mesh.vertices.map(v=>(v[drive]-lo)/span),EPS=1e-7;
 for(const face of mesh.faces){
  let low=Infinity,high=-Infinity;
  for(const i of face){
   if(!Number.isFinite(t[i]))throw Error('The mesh has invalid face indices.');
   low=Math.min(low,t[i]);high=Math.max(high,t[i]);
  }
  if(high-low<EPS)continue;
  if(face.length>4||face.some(i=>t[i]-low>EPS&&high-t[i]>EPS))
   throw Error('Bend needs level rows of triangles or quads. Try another direction or a straight-sided mesh.');
  if((high-low)*Math.abs(degrees)>BEND_FACE_LIMIT+EPS)
   throw Error('Too much bend between rows. Use a smaller angle or add evenly spaced loop cuts.');
 }
 const result=mesh.clone(),anchor=fixHigh?hi:lo,sign=fixHigh?-1:1;
 for(const v of result.vertices){
  const s=sign*(v[drive]-anchor);
  if(s===0)continue;
  const theta=curvature*s,u=v[move]-mid;
  const sinc=theta===0?1:Math.sin(theta)/theta;
  const half=Math.sin(theta/2);
  v[move]=mid+u*Math.cos(theta)+s*half*(theta===0?0:2*half/theta);
  v[drive]=anchor+sign*(s*sinc-u*Math.sin(theta));
  if(AXES.some(k=>!Number.isFinite(Math.fround(v[k]))))throw Error('The bent mesh exceeds the viewport range.');
 }
 return {mesh:result};
}
