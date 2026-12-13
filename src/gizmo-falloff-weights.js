// Connected soft selection for the existing Total Gizmo. Distances follow
// actual mesh edges, not viewport proximity (no bleed onto a nearby shell).
export function gizmoFalloffWeights(mesh,indices,radius){
 const vertices=mesh.vertices;
 if(!(Number.isFinite(radius)&&radius>0)||vertices.length>20000||mesh.faces.length>20000)return null;
 const seeds=[...new Set(indices)];
 if(!seeds.length||seeds.some(i=>!Number.isInteger(i)||!vertices[i]))return null;
 const neighbors=new Map(),edges=mesh.edges();
 if(edges.length>60000)return null;
 for(const {a,b,faces} of edges){
  if(a===b||!vertices[a]||!vertices[b]||faces.length>2)continue;
  const length=vertices[a].distanceTo(vertices[b]);
  if(!Number.isFinite(length))continue;
  if(!neighbors.has(a))neighbors.set(a,[]);
  if(!neighbors.has(b))neighbors.set(b,[]);
  neighbors.get(a).push([b,length]);neighbors.get(b).push([a,length]);
 }
 const distance=new Float64Array(vertices.length).fill(Infinity),queue=[],weights=new Map();
 const push=(id,d)=>{let i=queue.length;queue.push([id,d]);while(i){const p=(i-1)>>1;if(queue[p][1]<=d)break;queue[i]=queue[p];i=p;}queue[i]=[id,d];};
 const pop=()=>{const first=queue[0],last=queue.pop();if(queue.length){let i=0;while(2*i+1<queue.length){let j=2*i+1;if(j+1<queue.length&&queue[j+1][1]<queue[j][1])j++;if(queue[j][1]>=last[1])break;queue[i]=queue[j];i=j;}queue[i]=last;}return first;};
 for(const i of seeds){distance[i]=0;push(i,0);}
 while(queue.length){
  const [i,d]=pop();
  if(d!==distance[i])continue;
  const t=1-d/radius;
  weights.set(i,t*t*(3-2*t));
  for(const [j,length] of neighbors.get(i)||[]){
   const next=d+length;
   if(next<radius&&next<distance[j]){distance[j]=next;push(j,next);}
  }
 }
 return weights;
}
