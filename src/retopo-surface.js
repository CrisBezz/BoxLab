import * as THREE from 'three';

// Reference picker is independent of the editable mesh and owns its resources.
// Reuse EditableMesh's existing render triangulation; never edit the source.
export function createRetopoSurface(mesh,{trackShells=false}={}){
  const triangles=(mesh?.faces||[]).reduce((n,f)=>n+Math.max(0,f.length-2),0);
  if(!triangles||triangles>250000)throw Error('Choose a reference with 1–250,000 triangles');
  if(!mesh.vertices.every(v=>[v.x,v.y,v.z].every(Number.isFinite)))throw Error('Reference contains invalid coordinates');
  const geometry=mesh.triangulatedGeometry(),material=new THREE.MeshBasicMaterial({side:THREE.DoubleSide});
  const body=new THREE.Mesh(geometry,material),raycaster=new THREE.Raycaster();
  body.updateMatrixWorld(true);
  let disposed=false,shells=null;
  function indexShells(){
    // Only true manifold polygon edges join reference shells. The picker uses
    // EditableMesh's existing fan order, including its render-only diagonals.
    const parent=Int32Array.from(mesh.faces,(_,i)=>i);
    const root=i=>{while(parent[i]!==i){parent[i]=parent[parent[i]];i=parent[i];}return i;};
    // Raw face edges avoid installing loose-edge caches on a read-only reference.
    const edges=new Map();
    mesh.faces.forEach((face,i)=>face.forEach((a,j)=>{
      const b=face[(j+1)%face.length],key=a<b?`${a}:${b}`:`${b}:${a}`;
      const owners=edges.get(key);
      if(!owners)edges.set(key,[i]);
      else if(owners.length<3&&!owners.includes(i))owners.push(i);
    }));
    for(const owners of edges.values())if(owners.length===2)parent[root(owners[0])]=root(owners[1]);
    shells=new Int32Array(triangles);
    let first=0;
    mesh.faces.forEach((face,i)=>{const end=first+Math.max(0,face.length-2);shells.fill(root(i),first,end);first=end;});
  }
  return {
    triangleCount:triangles,
    hit(camera,rect,x,y,withShell=trackShells===true){
      if(disposed||!rect.width||!rect.height||!Number.isFinite(x)||!Number.isFinite(y))return null;
      raycaster.setFromCamera(new THREE.Vector2((x-rect.left)/rect.width*2-1,-((y-rect.top)/rect.height*2-1)),camera);
      const hit=raycaster.intersectObject(body,false)[0];
      if(!hit)return null;
      if(withShell&&!shells)indexShells();
      const normal=hit.face.normal.clone();
      if(normal.dot(raycaster.ray.direction)>0)normal.negate();
      return {point:hit.point.clone(),normal,distance:hit.distance,...(withShell?{shell:shells[hit.faceIndex]}:{})};
    },
    dispose(){if(disposed)return;disposed=true;geometry.dispose();material.dispose();}
  };
}

export function nearestRetopoVertex(mesh,camera,rect,x,y,hit,radius=16,surface=null){
  if(!hit)return null;
  let best=null;
  for(let i=0;i<mesh.vertices.length;i++){
    const v=mesh.vertices[i],p=v.clone().project(camera);
    if(p.z< -1||p.z>1)continue;
    const pixels=Math.hypot(rect.left+(p.x*.5+.5)*rect.width-x,rect.top+(-p.y*.5+.5)*rect.height-y);
    if(pixels>radius||(best&&pixels>=best.pixels))continue;
    // Screen proximity alone must not select a vertex behind the reference.
    const visible=surface?surface.hit(camera,rect,rect.left+(p.x*.5+.5)*rect.width,rect.top+(-p.y*.5+.5)*rect.height):hit;
    if(!visible)continue;
    const depth=camera.position.distanceTo(v),tolerance=Math.max(.000001,visible.distance*.000001);
    if(depth>visible.distance+tolerance)continue;
    best={index:i,pixels};
  }
  return best?.index??null;
}

// A private candidate per pointer update. The caller owns geometry and Undo.
// Keep rays bounded on iPad and validate only the touched face neighbourhood.
export function beginRetopoSurfaceSlide(mesh,source,indices,camera,rect){
  const ids=[...new Set(indices)];
  if(!rect.width||!rect.height||!ids.length||ids.length>24||mesh.faces.length>20000||mesh.vertices.length>24000)
    return {reason:'Choose a smaller patch'};
  const triangles=source.faces.reduce((n,f)=>n+Math.max(0,f.length-2),0);
  if(!triangles||ids.length*triangles>240000)return {reason:'Reference or selection is too large for live surface Move'};
  const selected=new Set(ids),radius=new Map(ids.map(i=>[i,Infinity])),faces=[];
  function turns(face,point){
    return face.map((i,j)=>{
      const a=point(i),b=point(face[(j+1)%face.length]),c=point(face[(j+face.length-1)%face.length]);
      return b.clone().sub(a).cross(c.clone().sub(a));
    });
  }
  const point=i=>mesh.vertices[i];
  for(const f of mesh.faces){
    if(!f.some(i=>selected.has(i)))continue;
    if(f.length<3||f.length>4)return {reason:'Use a triangle or quad patch'};
    const before=turns(f,point),normal=before[0].clone().normalize();
    if(before.some(v=>!(v.dot(normal)>0)||!Number.isFinite(v.lengthSq())))return {reason:'Choose a patch without folded faces'};
    faces.push({f,before});
    for(let j=0;j<f.length;j++){
      const i=f[j],b=f[(j+1)%f.length],length=point(i).distanceTo(point(b));
      if(selected.has(i))radius.set(i,Math.min(radius.get(i),length*.8));
      if(selected.has(b))radius.set(b,Math.min(radius.get(b),length*.8));
    }
  }
  if(ids.some(i=>!point(i)||!Number.isFinite(radius.get(i))||!(radius.get(i)>0)))return {reason:'Select vertices on a triangle or quad'};
  let surface;
  try{surface=createRetopoSurface(source,{trackShells:true});}catch(error){return {reason:error.message};}
  const initial=[],view=camera.clone(),area={left:rect.left,top:rect.top,width:rect.width,height:rect.height};
  for(const i of ids){
    const original=point(i).clone(),p=original.clone().project(view);
    const x=rect.left+(p.x*.5+.5)*rect.width,y=rect.top+(-p.y*.5+.5)*rect.height;
    const hit=Math.abs(p.z)<=1&&x>=rect.left&&x<=rect.left+rect.width&&y>=rect.top&&y<=rect.top+rect.height?surface.hit(view,area,x,y):null;
    if(!hit||hit.point.distanceTo(original)>Math.max(.00001,hit.distance*.00001)){
      surface.dispose();return {reason:'Start with the selected points on the visible reference'};
    }
    initial.push({i,original,x,y,hit,last:hit,step:radius.get(i)});
  }
  return {
    dispose:()=>surface.dispose(),
    proposal(dx,dy){
      if(!Number.isFinite(dx)||!Number.isFinite(dy))return null;
      if(Math.hypot(dx,dy)<.001){
        for(const v of initial)v.last=v.hit;
        return new Map(initial.map(v=>[v.i,v.original]));
      }
      const next=[],positions=new Map();
      for(const v of initial){
        const x=v.x+dx,y=v.y+dy;
        if(x<area.left||x>area.left+area.width||y<area.top||y>area.top+area.height)return null;
        const h=surface.hit(view,area,x,y);
        if(!h||h.shell!==v.hit.shell||h.normal.dot(v.last.normal)<.5||h.point.distanceTo(v.last.point)>v.step)return null;
        next.push(h);positions.set(v.i,h.point);
      }
      const at=i=>positions.get(i)||point(i);
      for(const {f,before} of faces){
        if(turns(f,at).some((v,i)=>{
          const old=before[i],length=v.length(),previous=old.length();
          return !(length>previous*.05&&v.dot(old)>length*previous*.45);
        }))return null;
      }
      initial.forEach((v,i)=>v.last=next[i]);
      return positions;
    }
  };
}
