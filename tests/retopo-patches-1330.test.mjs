import test from 'node:test';
import assert from 'node:assert/strict';
import {fixture} from './helpers/retopo-runtime.mjs';

function setup(){
 const f=fixture();
 f.state.camera.fov=18;f.state.camera.updateProjectionMatrix();
 f.api.start();
 const stroke=(points,reverse=false)=>{
  const path=reverse?[...points].reverse():points;
  f.pointer('pointerdown',...path[0]);
  for(let i=1;i<path.length;i++){
   const a=path[i-1],b=path[i],n=Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])/6);
   for(let j=1;j<=n;j++)if(i<path.length-1||j<n)f.pointer('pointermove',a[0]+(b[0]-a[0])*j/n,a[1]+(b[1]-a[1])*j/n);
  }
  f.pointer('pointerup',...path.at(-1));
 };
 const cell=(x,y,s)=>{for(const p of [[x,y],[x+s,y],[x+s,y+s],[x,y+s]])stroke([p,p]);};
 return {f,stroke,cell};
}

for(const outline of ['L','U'])for(let w=1;w<=6;w++)for(let h=1;h<=6;h++){
 test(`Retopo Pencil ${outline} fills ${w}×${h} welded quads in one edit`,()=>{
  const {f,stroke,cell}=setup(),x=306,y=310,s=27;
  if(outline==='L'){
   for(let j=0;j<h;j++)cell(x-s,y+j*s,s);
   for(let i=0;i<w;i++)cell(x+i*s,y+h*s,s);
  }else for(let i=0;i<w;i++)cell(x+i*s,y+h*s,s);
  const old=f.state.mesh.faces.length,verts=f.state.mesh.vertices.length,steps=f.h.undoStack.length;
  const source=JSON.stringify(f.objects[0].mesh),before=JSON.stringify(f.state.mesh);
  const a=[x,y+h*s],b=[x+w*s,y+h*s],c=[x,y],d=[x+w*s,y];
  stroke(outline==='L'?[c,d,b]:[a,c,d,b],(w+h)%2===1);
  assert.equal(f.state.mesh.faces.length-old,w*h,f.field('#selectionStatus').textContent);
  assert.equal(f.state.mesh.vertices.length-verts,outline==='L'?w*h:(w+1)*h);
  assert(f.state.mesh.faces.every(face=>face.length===4));
  assert(f.state.mesh.edges().every(e=>e.faces.length<=2));
  assert.equal(f.h.undoStack.length,steps+1);assert.equal(JSON.stringify(f.objects[0].mesh),source);
  f.history('undo');assert.equal(JSON.stringify(f.state.mesh),before);
  f.history('redo');assert.equal(f.state.mesh.faces.length-old,w*h);
 });
}
