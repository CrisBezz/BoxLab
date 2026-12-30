// A clone source is an explicitly picked, edge-connected, isolated quad patch.
// No crossing a nonmanifold edge or vertex-only attachment.
export function retopoCloneRegion(mesh,start,limit=64){
 if(!Number.isInteger(start)||!mesh.faces[start]||mesh.faces.length>1024)return null;
 const neighbors=Array.from({length:mesh.faces.length},()=>[]);
 for(const {faces} of mesh.edges())for(const i of faces)for(const j of faces)if(i!==j)neighbors[i].push(j);
 const found=new Set([start]),queue=[start];
 while(queue.length){const i=queue.pop();if(mesh.faces[i].length!==4||new Set(mesh.faces[i]).size!==4)return null;
  for(const j of neighbors[i])if(!found.has(j)){found.add(j);queue.push(j);if(found.size>limit)return null;}
 }
 const faces=[...found].sort((a,b)=>a-b),vertices=[...new Set(faces.flatMap(i=>mesh.faces[i]))].sort((a,b)=>a-b);
 if(vertices.length>96||mesh.edges().some(e=>e.faces.some(i=>found.has(i))&&e.faces.length>2))return null;
 const ids=new Set(vertices);if(mesh.faces.some((face,i)=>!found.has(i)&&face.some(v=>ids.has(v))))return null;
 return {faces,vertices};
}
