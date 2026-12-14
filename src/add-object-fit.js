// Only freshly built Add+ candidates: uniform fit preserves topology/proportions.
export function fitAddObjectToUnitCube(mesh){
  const min=[Infinity,Infinity,Infinity],max=[-Infinity,-Infinity,-Infinity],keys=['x','y','z'];
  for(const v of mesh.vertices)for(let i=0;i<3;i++){
    const n=v[keys[i]];if(!Number.isFinite(n))throw new Error('Invalid object dimensions');
    min[i]=Math.min(min[i],n);max[i]=Math.max(max[i],n);
  }
  const extent=Math.max(...max.map((n,i)=>n-min[i]));
  if(!Number.isFinite(extent)||extent<=0)throw new Error('Invalid object dimensions');
  const centre=min.map((n,i)=>(n+max[i])/2);
  for(const v of mesh.vertices)for(let i=0;i<3;i++)v[keys[i]]=(v[keys[i]]-centre[i])/extent;
  return mesh;
}

// Fresh candidates only. Values are ratios to the standard unit-fit shape.
export function scaleAddObject(mesh,factors){
 const axes=['x','y','z'];
 if(!Array.isArray(factors)||factors.length!==3||factors.some(f=>!Number.isFinite(f)||f<.25||f>3))throw new Error('Proportions must be between 25% and 300%.');
 if(mesh.vertices.some(v=>axes.some((k,i)=>!Number.isFinite(v[k]*factors[i]))))throw new Error('Invalid object dimensions');
 if(factors.every(v=>v===1))return mesh;
 for(const v of mesh.vertices)axes.forEach((k,i)=>v[k]*=factors[i]);
 return mesh;
}
