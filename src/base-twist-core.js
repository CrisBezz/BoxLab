export const TWIST_LIMIT=90;
export const TWIST_FACE_LIMIT=30;
const AXES=['x','y','z'];

// Rotate existing cross sections about their shared bounds centre. Do not
// generate cuts: refuse coarse spans rather than silently bending their quads
// through a large angle. Even approved strips can have mildly nonplanar quads.
export function twistBase(mesh,axis,degrees,fixHigh=false){
 const drive=AXES.indexOf(axis);
 if(drive<0||!Number.isFinite(degrees)||Math.abs(degrees)>TWIST_LIMIT)
  throw Error('Choose an axis and an angle from −90° to +90°.');
 if(!mesh?.vertices?.length||!mesh.faces?.length)throw Error('Select a mesh with faces.');
 const lo=[Infinity,Infinity,Infinity],hi=[-Infinity,-Infinity,-Infinity];
 for(const v of mesh.vertices)for(let i=0;i<3;i++){
  const n=v[AXES[i]];
  if(!Number.isFinite(n))throw Error('The mesh has invalid coordinates.');
  lo[i]=Math.min(lo[i],n);hi[i]=Math.max(hi[i],n);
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
  if(high-low<EPS)continue;
  if(face.length>4||face.some(i=>fractions[i]-low>EPS&&high-fractions[i]>EPS))
   throw Error('Twist needs level rows of triangles or quads. Try another axis or a straight-sided mesh.');
  if((high-low)*Math.abs(degrees)>TWIST_FACE_LIMIT+EPS)
   throw Error('Too much twist between rows. Use a smaller angle or add evenly spaced loop cuts.');
 }
 const a=(drive+1)%3,b=(drive+2)%3,keyA=AXES[a],keyB=AXES[b];
 const midA=lo[a]/2+hi[a]/2,midB=lo[b]/2+hi[b]/2;
 const next=mesh.clone();
 for(const [i,v] of next.vertices.entries()){
  const t=fixHigh?1-fractions[i]:fractions[i],r=t*degrees*Math.PI/180;
  if(r!==0){
   const x=v[keyA]-midA,y=v[keyB]-midB,c=Math.cos(r),s=Math.sin(r);
   v[keyA]=midA+x*c-y*s;v[keyB]=midB+x*s+y*c;
  }
  if(AXES.some(k=>!Number.isFinite(Math.fround(v[k]))))throw Error('The twisted mesh exceeds the viewport range.');
 }
 return {mesh:next};
}
