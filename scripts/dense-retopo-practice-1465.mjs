// Shallow ribbed reference panel, 28,800 triangles, with actual curved relief.
export function denseRetopoOBJ(n=120){
 const lines=['o Curved_reference_panel'];
 for(let y=0;y<=n;y++)for(let x=0;x<=n;x++){
  const u=x/n*2-1,v=y/n*2-1,z=.12*Math.sin(u*7)*Math.cos(v*5)+.13*(1-u*u);
  lines.push(`v ${u.toFixed(8)} ${v.toFixed(8)} ${z.toFixed(8)}`);
 }
 const side=n+1;
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){
  const i=1+y*side+x;
  // Keep two explicit triangles for a dense imported reference.
  lines.push(`f ${i} ${i+1} ${i+side+1}`,`f ${i} ${i+side+1} ${i+side}`);
 }
 return lines.join('\n')+'\n';
}
