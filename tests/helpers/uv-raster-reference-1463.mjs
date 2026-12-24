// Frozen .1463 raster and deferred gutter fill for byte/timing parity; test-only.
const cross=(a,b,p)=>(b[0]-a[0])*(p[1]-a[1])-(b[1]-a[1])*(p[0]-a[0]);
// Both source and destination use the UV-v0-first byte order. Triangles come
// from the export preview owner, so concave polygons retain its triangulation.
// Explicit source-only wrap is for imported texture baking, not authored
// BoxLab paint. Source samples use texel centres and ordinary sampler wrapping.
const SOURCE_WRAPS=[10497,33071,33648];
function sourceTexel(value,size,wrap){
 const n=Math.floor(value*size);
 if(wrap===10497)return ((n%size)+size)%size;
 if(wrap===33648){const period=size*2,pos=((n%period)+period)%period;return pos<size?pos:period-1-pos;}
 return Math.min(size-1,Math.max(0,n));
}
export function referenceMigratePaintPixels(source,oldUV,newUV,triangles,channelsCount,empty=255,{padding=0,sourceWrap=null}={}){
 const {width,height,pixels}=source;
 if(sourceWrap!==null&&(!Array.isArray(sourceWrap)||sourceWrap.length!==2||sourceWrap.some(n=>!SOURCE_WRAPS.includes(n))))throw Error('Unsupported imported UV sampler');
 const sourceMin=sourceWrap?-4:0,sourceMax=sourceWrap?4:1;
 if(!(pixels instanceof Uint8Array)||pixels.length!==width*height*channelsCount||width>1024||height>1024)throw Error('Invalid paint map');
 const output=new Uint8Array(pixels.length).fill(empty),occupied=new Uint8Array(width*height);
 for(const t of triangles){
  const a=t.corners.map(j=>newUV[t.face]?.[j]),b=t.corners.map(j=>oldUV[t.face]?.[j]);
  if(a.some(p=>!p||p.length!==2||p.some(v=>!Number.isFinite(v)||v<0||v>1))||b.some(p=>!p||p.length!==2||p.some(v=>!Number.isFinite(v)||v<sourceMin||v>sourceMax)))throw Error(sourceWrap?'Imported texture bake requires complete bounded source and 0–1 destination UVs':'Paint migration needs complete 0–1 UVs');
  const area=cross(a[0],a[1],a[2]);if(Math.abs(area)<1e-12)throw Error('Paint migration encountered a collapsed triangle');
  const minX=Math.max(0,Math.floor(Math.min(...a.map(p=>p[0]))*width)),maxX=Math.min(width-1,Math.ceil(Math.max(...a.map(p=>p[0]))*width));
  const minY=Math.max(0,Math.floor(Math.min(...a.map(p=>p[1]))*height)),maxY=Math.min(height-1,Math.ceil(Math.max(...a.map(p=>p[1]))*height));
  for(let y=minY;y<=maxY;y++)for(let x=minX;x<=maxX;x++){
   const p=[(x+.5)/width,(y+.5)/height],w1=cross(a[0],p,a[2])/area,w2=cross(a[0],a[1],p)/area,w0=1-w1-w2;
   if(Math.min(w0,w1,w2)<-1e-9)continue;
   const u=w0*b[0][0]+w1*b[1][0]+w2*b[2][0],v=w0*b[0][1]+w1*b[1][1]+w2*b[2][1];
   const src=(sourceTexel(v,height,sourceWrap?.[1])*width+sourceTexel(u,width,sourceWrap?.[0]))*channelsCount,dst=(y*width+x)*channelsCount;
   if(occupied[y*width+x])continue;occupied[y*width+x]=1;
   for(let k=0;k<channelsCount;k++)output[dst+k]=pixels[src+k];
  }
 }
 // Extend edge texels into the island gutter for linear/mipmap filtering.
 // Take each ring from the preceding one so no authored interior is replaced.
 if(padding){
  if(!Number.isInteger(padding)||padding<0||padding>4)throw Error('Invalid UV image padding');
  for(let ring=0;ring<padding;ring++){
   const additions=[];
   for(let y=0;y<height;y++)for(let x=0;x<width;x++){
    const at=y*width+x;if(occupied[at])continue;
    let from=-1;
    for(const [dx,dy] of [[-1,0],[1,0],[0,-1],[0,1]]){
     const nx=x+dx,ny=y+dy;if(nx>=0&&nx<width&&ny>=0&&ny<height&&occupied[ny*width+nx]){from=ny*width+nx;break;}
    }
    if(from>=0)additions.push([at,from]);
   }
   if(!additions.length)break;
   for(const [at,from] of additions){output.set(output.subarray(from*channelsCount,(from+1)*channelsCount),at*channelsCount);occupied[at]=1;}
  }
 }
 return output;
}
