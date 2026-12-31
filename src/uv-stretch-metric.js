import {ShapeUtils,Vector2} from 'three';

// Ratio of the UV mapping's largest and smallest local scales. A uniform
// rotation or resize is 1; shear and unequal U/V scale are greater than 1.
export function measureUVStretch(mesh,payload,report,{island=null,includeFaces=false}={}){
 if(report?.state!=='ready'||report.mappedFaces!==report.faces||mesh?.faces?.length!==report.faces||payload?.uvCorners?.length!==report.faces||report.faceIslands?.length!==report.faces)return null;
 if(island!==null&&(!Number.isInteger(island)||island<0||island>=report.islandCount||!report.faceIslands.includes(island)))return null;
 const byIsland=Array(report.islandCount).fill(1);const byFace=includeFaces?Array(report.faces).fill(1):null;let worst=1,faceIndex=null,triangles=0;
 for(let fi=0;fi<report.faces;fi++){
  const faceIsland=report.faceIslands[fi];
  if(island!==null&&faceIsland!==island)continue;
  const face=mesh.faces[fi],uv=payload.uvCorners[fi];
  if(!Array.isArray(face)||face.length<3||uv?.length!==face.length)return null;
  const points=face.map(id=>mesh.vertices?.[id]);
  if(points.some(p=>!p||!['x','y','z'].every(k=>Number.isFinite(p[k])))||uv.some(p=>!Array.isArray(p)||p.length!==2||!p.every(Number.isFinite)))return null;
  const origin=points[0],normal=points[1].clone().sub(origin).cross(points[2].clone().sub(origin));
  if(!(normal.length()>1e-12))return null;
  normal.normalize();
  const x=points[1].clone().sub(origin).normalize(),y=normal.clone().cross(x);
  const planar=points.map(p=>new Vector2(p.clone().sub(origin).dot(x),p.clone().sub(origin).dot(y)));
  const tris=ShapeUtils.triangulateShape(planar,[]);
  if(tris.length!==face.length-2)return null;
  for(const [i,j,k] of tris){
   if(++triangles>20000)return {state:'limit'};
   const e1=points[j].clone().sub(points[i]),e2=points[k].clone().sub(points[i]),length=e1.length();
   if(!(length>1e-12))return null;
   const along=e1.dot(e2)/length,height=Math.sqrt(Math.max(0,e2.lengthSq()-along*along));
   if(!(height>1e-12))return null;
   const a=(uv[j][0]-uv[i][0])/length,c=(uv[j][1]-uv[i][1])/length;
   const b=(uv[k][0]-uv[i][0]-along*a)/height,d=(uv[k][1]-uv[i][1]-along*c)/height;
   const trace=a*a+b*b+c*c+d*d,det=Math.abs(a*d-b*c);
   if(!(trace>0)||!Number.isFinite(trace)||!Number.isFinite(det)||det<=1e-14*trace)return {state:'collapsed',face:fi};
   const largest=(trace+Math.sqrt(Math.max(0,trace*trace-4*det*det)))/2;
   const ratio=largest/det;
   if(!Number.isFinite(ratio))return {state:'collapsed',face:fi};
   if(ratio>worst){worst=ratio;faceIndex=fi;}
   if(!Number.isInteger(faceIsland)||faceIsland<0||faceIsland>=byIsland.length)return null;
   byIsland[faceIsland]=Math.max(byIsland[faceIsland],ratio);if(byFace)byFace[fi]=Math.max(byFace[fi],ratio);
  }
 }
 return {state:'ready',ratio:worst,face:faceIndex,byIsland,...(byFace?{byFace}:{})};
}

// Format the same shape measure for both the stored and displayed candidates.
export function describeUVRelaxStretch(before,preview){
 const value=sample=>sample?.state==='ready'&&Number.isFinite(sample.ratio)?sample.ratio.toFixed(2):null;
 const a=value(before),b=value(preview);
 if(!a)return 'Island shape stretch unavailable';
 if(!b)return `Island shape stretch: ${a}× original · preview unavailable`;
 const trend=Number(b)<Number(a)?'less stretch':Number(b)>Number(a)?'more stretch':'no visible change';
 return `Island shape stretch: ${a}× → ${b}× · ${trend}`;
}
