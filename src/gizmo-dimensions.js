// Measurements describe the editable mesh in BoxLab model coordinates. They
// neither evaluate modifiers nor author size, scene state or Undo history.
export function measureBaseSelection(vertices,indices,withLength=false){
  const min=[Infinity,Infinity,Infinity],max=[-Infinity,-Infinity,-Infinity],axes=['x','y','z'];
  let first=null,last=null,count=0;
  for(const i of indices||[]){
    const point=vertices?.[i];
    if(!point||!axes.every(axis=>Number.isFinite(point[axis])))return null;
    first??=point;last=point;count++;
    axes.forEach((axis,k)=>{min[k]=Math.min(min[k],point[axis]);max[k]=Math.max(max[k],point[axis]);});
  }
  if(!count)return null;
  const spans=max.map((hi,k)=>hi-min[k]);
  const length=withLength&&count===2?Math.hypot(last.x-first.x,last.y-first.y,last.z-first.z):null;
  if(spans.some(v=>!Number.isFinite(v))||(length!==null&&!Number.isFinite(length)))return null;
  return {spans,length};
}

export function factorForAxisSize(measurement,axis,target){
  const i=['x','y','z'].indexOf(axis),span=measurement?.spans?.[i];
  if(i<0||!Number.isFinite(span)||span<=1e-9||!Number.isFinite(target)||target<=0)return null;
  const factor=target/span;
  return factor>=1e-6&&factor<=1e6?factor:null;
}
