export const TAPER_MIN=20;
export const TAPER_MAX=200;
const AXES=['x','y','z'];

// Scale the cross sections toward the far end without moving any of the
// drive-axis coordinates. Start with level rows: faces cannot span more than
// two levels, where an existing planar face would otherwise be warped.
export function taperBase(mesh,axis,endSize,fixHigh=false){
 if(!AXES.includes(axis)||!Number.isFinite(endSize)||endSize<TAPER_MIN||endSize>TAPER_MAX)
  throw Error('Choose an axis and a far-end size from 20% to 200%.');
 if(!mesh?.vertices?.length||!mesh.faces?.length)throw Error('Select a mesh with faces.');
 const lo=[Infinity,Infinity,Infinity],hi=[-Infinity,-Infinity,-Infinity],drive=AXES.indexOf(axis);
 for(const v of mesh.vertices)for(let i=0;i<AXES.length;i++){
  const x=v[AXES[i]];
  if(!Number.isFinite(x))throw Error('The mesh has invalid coordinates.');
  lo[i]=Math.min(lo[i],x);hi[i]=Math.max(hi[i],x);
 }
 const extent=hi[drive]-lo[drive];
 if(!Number.isFinite(extent)||extent<1e-8)throw Error('The mesh has no length along that axis.');
 const fractions=mesh.vertices.map(v=>(v[axis]-lo[drive])/extent);
 const EPS=1e-7;
 for(const face of mesh.faces){
  let low=Infinity,high=-Infinity;
  for(const i of face){
   const t=fractions[i];
   if(!Number.isFinite(t))throw Error('The mesh has invalid face indices.');
   low=Math.min(low,t);high=Math.max(high,t);
  }
  if(face.some(i=>fractions[i]-low>EPS&&high-fractions[i]>EPS))
   throw Error('Taper needs level rows along this axis. Try another axis or a straight-sided mesh.');
 }
 const next=mesh.clone(),amount=endSize/100-1;
 const centre=lo.map((n,i)=>n/2+hi[i]/2);
 for(const [i,v] of next.vertices.entries()){
  const t=fixHigh?1-fractions[i]:fractions[i];
  if(t!==0){
   const factor=1+amount*t;
   for(let a=0;a<AXES.length;a++)if(a!==drive){
    const key=AXES[a];
    v[key]=centre[a]+(v[key]-centre[a])*factor;
   }
  }
  if(AXES.some(k=>!Number.isFinite(Math.fround(v[k]))))throw Error('The tapered mesh exceeds the viewport range.');
 }
 return {mesh:next};
}
