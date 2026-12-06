// Read-only shortest route along existing mesh edges. No topology or history changes.
export function shortestVertexPath(mesh,start,end){
 const count=mesh?.vertices?.length||0;
 if(!Number.isInteger(start)||!Number.isInteger(end)||start<0||end<0||start>=count||end>=count||start===end)return null;
 const links=Array.from({length:count},()=>[]);
 for(const edge of mesh.edges()){
  const {a,b}=edge;
  if(!Number.isInteger(a)||!Number.isInteger(b)||a<0||b<0||a>=count||b>=count||a===b)continue;
  const p=mesh.vertices[a],q=mesh.vertices[b];
  const length=p?.distanceTo?.(q);
  if(!Number.isFinite(length)||length<=0)continue;
  links[a].push([b,length]);links[b].push([a,length]);
 }
 const distances=Array(count).fill(Infinity),previous=Array(count).fill(-1),visited=new Set(),heap=[];
 function push(node,distance){let i=heap.length;heap.push([node,distance]);while(i){const parent=(i-1)>>1;if(heap[parent][1]<=distance)break;heap[i]=heap[parent];i=parent;}heap[i]=[node,distance];}
 function pop(){const first=heap[0],last=heap.pop();if(heap.length){let i=0;while(i*2+1<heap.length){let child=i*2+1;if(child+1<heap.length&&heap[child+1][1]<heap[child][1])child++;if(heap[child][1]>=last[1])break;heap[i]=heap[child];i=child;}heap[i]=last;}return first;}
 distances[start]=0;push(start,0);
 while(heap.length){
  const [current,best]=pop();
  if(visited.has(current))continue;
  if(current===end){const path=[];for(let i=end;i!==-1;i=previous[i])path.push(i);return path.reverse();}
  visited.add(current);
  for(const [next,length] of links[current]){
   const candidate=best+length;
   if(candidate<distances[next]){distances[next]=candidate;previous[next]=current;push(next,candidate);}
  }
 }
 return null;
}
