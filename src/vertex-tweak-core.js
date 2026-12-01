export function tweakWeights(vertices,centre,radius){
 if(!(radius>0)||!Number.isFinite(radius))return [];
 return vertices.map(p=>{
  const d=Math.hypot(p.x-centre.x,p.y-centre.y,p.z-centre.z),t=Math.max(0,1-d/radius);
  return t*t*(3-2*t);
 });
}
export function applyTweak(vertices,before,weights,delta){
 for(let i=0;i<vertices.length;i++)if(weights[i]>0){
  vertices[i].x=before[i].x+delta.x*weights[i];
  vertices[i].y=before[i].y+delta.y*weights[i];
  vertices[i].z=before[i].z+delta.z*weights[i];
 }
}
