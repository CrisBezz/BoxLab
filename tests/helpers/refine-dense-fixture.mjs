import {EditableMesh} from '../../src/mesh.js';
export function fixture(n){
 const verts=[],faces=[],groups=[];
 for(let i=0;i<=n;i++)for(let j=0;j<=n;j++){
  const x=i/n*4-2,y=j/n*4-2;
  verts.push([x+.028*Math.sin(i*2.1+j),y+.025*Math.cos(j*1.8-i),.42*Math.sin(1.2*x)*Math.cos(1.3*y)+.018*Math.sin(i*1.7+j*2.3)]);
 }
 for(let i=0;i<n;i++)for(let j=0;j<n;j++){
  const a=i*(n+1)+j,b=a+n+1;faces.push([a,b,b+1,a+1]);groups.push(i<n/2?'Upper':'Lower');
 }
 return new EditableMesh(verts,faces,new Map(),groups);
}
