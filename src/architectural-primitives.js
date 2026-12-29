import {EditableMesh} from './mesh.js';

const dim=(id,label,value,min=.4,max=8,step=.05)=>({id,label:label+' (units)',value,min,max,step,length:true});
const count=(id,label,value,min,max,step=1)=>({id,label,value,min,max,step});
export const architectureControls=Object.freeze({
 wedge:[dim('width','Width',1.2),dim('run','Run',2.4),dim('rise','Rise',1),count('landing','Upper landing (%)',20,0,60,5)],
 stairs:[dim('width','Width',1.2),dim('run','Total run',2.4),dim('rise','Total rise',1.5),count('steps','Steps',6,2,16)],
 arch:[dim('span','Clear span',1.6),dim('legs','Leg height',1,0,5),dim('thickness','Band thickness',.2,.05,.8),dim('depth','Depth',.25,.05,2),count('segments','Arc segments',10,4,24,2)],
 frame:[dim('width','Width',1.2),dim('height','Height',2.1),dim('depth','Depth',.2,.05,2),dim('thickness','Frame thickness',.15,.05,.8)]
});
export function archFrameThicknessLimit(width,height){
 return Math.min(.8,Math.floor(Math.min(width,height)*4500+1e-8)/10000);
}
function values(type,options){
 return Object.fromEntries(architectureControls[type].map(({id,value,min,max,step})=>{
  const raw=options[id]==null||options[id]===''?value:Number(options[id]);
  const safe=Number.isFinite(raw)?Math.max(min,Math.min(max,raw)):value;
  return [id,id==='steps'||id==='segments'?min+Math.round((safe-min)/step)*step:safe];
 }));
}
const next=(i,n)=>(i+1)%n;
function planarArea(points,face){
 return face.reduce((sum,id,i)=>{const a=points[id],b=points[face[next(i,face.length)]];return sum+a[0]*b[1]-a[1]*b[0];},0);
}
// Extrusion of a conforming planar face grid: walls only on its exterior edges.
function extrudeCells(points,cells,depth,transform){
 const n=points.length,vertices=[...points.map(p=>transform(p,depth/2)),...points.map(p=>transform(p,-depth/2))],faces=[],boundary=new Map();
 for(let face of cells){
  if(planarArea(points,face)<0)face=[...face].reverse();
  faces.push(face,[...face].reverse().map(id=>id+n));
  face.forEach((a,i)=>{const b=face[next(i,face.length)],key=a<b?a+':'+b:b+':'+a;
   if(boundary.has(key))boundary.delete(key);else boundary.set(key,[a,b]);
  });
 }
 for(const [a,b] of boundary.values())faces.push([b,a,a+n,b+n]);
 return new EditableMesh(vertices,faces);
}
const sideProfile=([run,rise],side)=>[side,rise,-run];
const frontProfile=([x,y],z)=>[x,y,z];
function wedge({width,run,rise,landing}){
 const points=[[-run/2,-rise/2],[run/2,-rise/2],[run/2,rise/2]];
 if(landing>0)points.push([run*(.5-landing/100),rise/2]);
 return extrudeCells(points,[points.map((_,i)=>i)],width,sideProfile);
}
function stairs({width,run,rise,steps}){
 const points=[],cells=[],grid=new Map();
 const at=(i,j)=>{const key=i+':'+j;if(!grid.has(key)){grid.set(key,points.length);points.push([run*(i/steps-.5),rise*(j/steps-.5)]);}return grid.get(key);};
 for(let i=0;i<steps;i++)for(let j=0;j<=i;j++)cells.push([at(i,j),at(i+1,j),at(i+1,j+1),at(i,j+1)]);
 return extrudeCells(points,cells,width,sideProfile);
}
function arch({span,legs,thickness,depth,segments}){
 const r=span/2,R=r+thickness,base=(legs+R)/2,inner=[],outer=[];
 if(legs>0){inner.push([-r,-base]);outer.push([-R,-base]);}
 for(let i=0;i<=segments;i++){
  const t=Math.PI*(1-i/segments),c=Math.cos(t),s=Math.sin(t);
  inner.push([r*c,legs-base+r*s]);outer.push([R*c,legs-base+R*s]);
 }
 if(legs>0){inner.push([r,-base]);outer.push([R,-base]);}
 const n=inner.length,cells=Array.from({length:n-1},(_,i)=>[i,i+1,i+1+n,i+n]);
 return extrudeCells([...inner,...outer],cells,depth,frontProfile);
}
function frame({width,height,depth,thickness},infill){
 thickness=Math.min(thickness,archFrameThicknessLimit(width,height));
 const rect=(w,h)=>[[-w/2,-h/2],[w/2,-h/2],[w/2,h/2],[-w/2,h/2]];
 const outer=rect(width,height),inner=rect(width-2*thickness,height-2*thickness);
 const vertices=[],faces=[],groups=[];
 const loop=(points,z)=>points.map(([x,y])=>vertices.push([x,y,z])-1);
 const add=(face,group)=>{faces.push(face);groups.push(group??null);};
 const ring=(a,b,back=false)=>a.forEach((v,i)=>{const n=next(i,4),q=[v,a[n],b[n],b[i]];add(back?q.reverse():q);});
 const wall=(a,b)=>a.forEach((v,i)=>{const n=next(i,4);add([a[n],v,b[i],b[n]]);});
 const of=loop(outer,depth/2),ob=loop(outer,-depth/2),iF=loop(inner,depth/2),iB=loop(inner,-depth/2);
 ring(of,iF);ring(ob,iB,true);wall(of,ob);
 if(infill){
  // Recessed solid panel shares its boundary with the frame reveal; no hidden overlapping shells.
  const front=loop(inner,depth*.1),back=loop(inner,-depth*.1);
  wall(front,iF);wall(iB,back);
  add(front,'Infill');add([...back].reverse(),'Infill');
 }else wall(iB,iF);
 return new EditableMesh(vertices,faces,null,groups);
}

export function makeArchitecturalPrimitive(type,options){
 const opts=values(type,options);
 return {wedge,stairs,arch,frame}[type](opts,options.infill===true);
}
