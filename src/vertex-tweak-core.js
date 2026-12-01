export function tweakWeights(vertices,centre,radius){
 if(!(radius>0)||!Number.isFinite(radius))return [];
 return vertices.map(p=>{
  const d=Math.hypot(p.x-centre.x,p.y-centre.y,p.z-centre.z),t=Math.max(0,1-d/radius);
  return t*t*(3-2*t);
 });
}
// Walk connected surface edges from the triangle under the brush. This keeps
// nearby but disconnected or opposite-side vertices out of a small stroke.
export function surfaceTweakWeights(mesh,vertices,centre,radius,triangleIndex,falloff=50){
 if(!(radius>0)||!Number.isInteger(triangleIndex)||triangleIndex<0||vertices?.length!==mesh?.vertices?.length)return [];
 let offset=0,seed=null;
 for(const face of mesh.faces||[]){const count=Math.max(0,face.length-2);if(triangleIndex<offset+count){seed=[...face];break;}offset+=count;}
 if(!seed)return [];
 const neighbours=Array.from({length:vertices.length},()=>new Set());
 const edge=(a,b)=>{if(Number.isInteger(a)&&Number.isInteger(b)&&vertices[a]&&vertices[b]&&a!==b){neighbours[a].add(b);neighbours[b].add(a);}};
 for(const face of mesh.faces||[]){for(let i=0;i<face.length;i++)edge(face[i],face[(i+1)%face.length]);for(let i=2;i<face.length-1;i++)edge(face[0],face[i]);}
 for(const key of mesh.looseEdges||[]){const [a,b]=String(key).split(':').map(Number);edge(a,b);}
 const distance=Array(vertices.length).fill(Infinity),queue=[];
 const push=(id,d)=>{let i=queue.length;queue.push({id,d});while(i){const p=(i-1)>>1;if(queue[p].d<=d)break;queue[i]=queue[p];i=p;}queue[i]={id,d};};
 const pop=()=>{const result=queue[0],last=queue.pop();if(queue.length){let i=0;while(2*i+1<queue.length){let child=2*i+1;if(child+1<queue.length&&queue[child+1].d<queue[child].d)child++;if(queue[child].d>=last.d)break;queue[i]=queue[child];i=child;}queue[i]=last;}return result;};
 for(const id of seed){const p=vertices[id],d=Math.hypot(p.x-centre.x,p.y-centre.y,p.z-centre.z);if(d<distance[id]){distance[id]=d;push(id,d);}}
 while(queue.length){const {id,d}=pop();if(d!==distance[id]||d>=radius)continue;for(const next of neighbours[id]){const a=vertices[id],b=vertices[next],nd=d+Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z);if(nd<radius&&nd<distance[next]){distance[next]=nd;push(next,nd);}}}
 return distance.map(d=>{const t=Math.max(0,1-d/radius),smooth=t*t*(3-2*t);return smooth>0?Math.pow(smooth,Math.pow(2,(50-falloff)/25)):0;});
}
export function activeTweakIndices(weights){
 const indices=[];for(let i=0;i<weights.length;i++)if(weights[i]>0)indices.push(i);
 return indices;
}
export function applyTweak(vertices,before,weights,delta,indices=null){
 for(const i of indices??vertices.keys())if(weights[i]>0){
  vertices[i].x=before[i].x+delta.x*weights[i];
  vertices[i].y=before[i].y+delta.y*weights[i];
  vertices[i].z=before[i].z+delta.z*weights[i];
 }
}

// Fraction of the brush radius where the selected falloff reaches half influence.
export function tweakHalfInfluenceRadius(falloff=50){
 const exponent=Math.pow(2,(50-Math.max(0,Math.min(100,Number(falloff)||0)))/25);
 let low=0,high=1;
 for(let i=0;i<24;i++){const mid=(low+high)/2,t=1-mid,weight=Math.pow(t*t*(3-2*t),exponent);if(weight>0.5)low=mid;else high=mid;}
 return (low+high)/2;
}
