import * as THREE from 'three';

// Dense immutable reference: index the exact Float32 render triangles, not
// polygon approximations. Leaves retain original faceIndex and delegate to
// Three's existing double-sided Ray.intersectTriangle / Triangle.getNormal.
// No global raycast patch, unrelated editable picking or source mutation.
const DENSE_REF_TRIANGLES=4096,LEAF_TRIANGLES=16;
function createDenseTriangleIndex(position){
  const n=position.count/3;
  const order=Uint32Array.from({length:n},(_,i)=>i);
  const centers=new Float64Array(n*3),data=position.array;
  for(let i=0;i<n;i++)for(let k=0;k<3;k++)centers[i*3+k]=(data[i*9+k]+data[i*9+3+k]+data[i*9+6+k])/3;
  const build=(start,end)=>{
    let minX=Infinity,minY=Infinity,minZ=Infinity,maxX=-Infinity,maxY=-Infinity,maxZ=-Infinity;
    for(let j=start;j<end;j++){
      const offset=order[j]*9;
      for(let k=0;k<9;k+=3){
        const x=data[offset+k],y=data[offset+k+1],z=data[offset+k+2];
        minX=Math.min(minX,x);minY=Math.min(minY,y);minZ=Math.min(minZ,z);
        maxX=Math.max(maxX,x);maxY=Math.max(maxY,y);maxZ=Math.max(maxZ,z);
      }
    }
    // Conservative tolerance at coplanar/shared-edge and thin boxes;
    // the leaf intersection remains exact and rejects false positives.
    const eps=Math.max(1,Math.abs(minX),Math.abs(minY),Math.abs(minZ),Math.abs(maxX),Math.abs(maxY),Math.abs(maxZ))*1e-12;
    const box=new THREE.Box3(new THREE.Vector3(minX-eps,minY-eps,minZ-eps),new THREE.Vector3(maxX+eps,maxY+eps,maxZ+eps));
    if(end-start<=LEAF_TRIANGLES)return {box,start,end};
    const dx=maxX-minX,dy=maxY-minY,dz=maxZ-minZ;
    const axis=dx>=dy&&dx>=dz?0:dy>=dz?1:2;
    order.subarray(start,end).sort((a,b)=>centers[a*3+axis]-centers[b*3+axis]||a-b);
    const middle=(start+end)>>>1;
    return {box,left:build(start,middle),right:build(middle,end)};
  };
  const root=build(0,n),a=new THREE.Vector3(),b=new THREE.Vector3(),c=new THREE.Vector3(),p=new THREE.Vector3(),boxHit=new THREE.Vector3(),localRay=new THREE.Ray(),identity=new THREE.Matrix4();
  function raycast(raycaster,acceptTriangle=()=>true){
    // Mesh.raycast applies inverse matrixWorld even for an identity mesh.
    // Preserve its direction normalization and world-distance arithmetic.
    const ray=localRay.copy(raycaster.ray).applyMatrix4(identity);
    let nearest=null,best=Infinity,bestIndex=Infinity;
    const visit=node=>{
      if(!ray.intersectBox(node.box,boxHit))return;
      if(node.left){visit(node.left);visit(node.right);return;}
      for(let j=node.start;j<node.end;j++){
        const index=order[j],i=index*3;
        if(!acceptTriangle(index))continue;
        a.fromBufferAttribute(position,i);b.fromBufferAttribute(position,i+1);c.fromBufferAttribute(position,i+2);
        if(!ray.intersectTriangle(a,b,c,false,p))continue;
        p.applyMatrix4(identity);
        const distance=raycaster.ray.origin.distanceTo(p);
        // Three sorts by distance, retaining original triangle order on ties.
        if(distance<raycaster.near||distance>raycaster.far||distance>best||distance===best&&index>=bestIndex)continue;
        best=distance;bestIndex=index;
        nearest={distance,point:p.clone(),faceIndex:index,face:{normal:THREE.Triangle.getNormal(a,b,c,new THREE.Vector3())}};
      }
    };
    visit(root);return nearest;
  }
  return {raycast};
}

// Reference picker is independent of the editable mesh and owns its resources.
// Reuse EditableMesh's existing render triangulation; never edit the source.
export function createRetopoSurface(mesh,{trackShells=false,hiddenFaces=null}={}){
  const triangles=(mesh?.faces||[]).reduce((n,f)=>n+Math.max(0,f.length-2),0);
  if(!triangles||triangles>250000)throw Error('Choose a reference with 1–250,000 triangles');
  if(!mesh.vertices.every(v=>[v.x,v.y,v.z].every(Number.isFinite)))throw Error('Reference contains invalid coordinates');
  const geometry=mesh.triangulatedGeometry(),material=new THREE.MeshBasicMaterial({side:THREE.DoubleSide});
  const body=new THREE.Mesh(geometry,material),raycaster=new THREE.Raycaster();
  body.updateMatrixWorld(true);
  let disposed=false,shells=null,dense=null;
  if(triangles>=DENSE_REF_TRIANGLES){
    const p=geometry.getAttribute("position");
    if(!geometry.index&&p?.itemSize===3&&p.count===triangles*3&&p.array.every(Number.isFinite))dense=createDenseTriangleIndex(p);
  }
  const pointer=new THREE.Vector2();
  const faceIds=hiddenFaces?new Uint32Array(triangles):null;
  if(faceIds){let offset=0;mesh.faces.forEach((face,id)=>{const end=offset+Math.max(0,face.length-2);faceIds.fill(id,offset,end);offset=end;});}
  const acceptTriangle=i=>!hiddenFaces?.has(faceIds?.[i]);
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
      raycaster.setFromCamera(pointer.set((x-rect.left)/rect.width*2-1,-((y-rect.top)/rect.height*2-1)),camera);
      const hit=dense?dense.raycast(raycaster,acceptTriangle):raycaster.intersectObject(body,false).find(h=>acceptTriangle(h.faceIndex));
      if(!hit)return null;
      if(withShell&&!shells)indexShells();
      const normal=hit.face.normal.clone();
      if(normal.dot(raycaster.ray.direction)>0)normal.negate();
      return {point:hit.point.clone(),normal,distance:hit.distance,...(faceIds?{faceId:faceIds[hit.faceIndex]}:{}),...(withShell?{shell:shells[hit.faceIndex]}:{})};
    },
    dispose(){if(disposed)return;disposed=true;dense=null;shells=null;geometry.dispose();material.dispose();}
  };
}

export function nearestRetopoVertex(mesh,camera,rect,x,y,hit,radius=16,surface=null){
  if(!hit)return null;
  let best=null;const p=new THREE.Vector3();
  for(let i=0;i<mesh.vertices.length;i++){
    const v=mesh.vertices[i];p.copy(v).project(camera);
    if(p.z< -1||p.z>1)continue;
    const pixels=Math.hypot(rect.left+(p.x*.5+.5)*rect.width-x,rect.top+(-p.y*.5+.5)*rect.height-y);
    if(pixels>radius||(best&&pixels>=best.pixels))continue;
    // Screen proximity alone must not select a vertex behind the reference.
    const visible=surface?surface.hit(camera,rect,rect.left+(p.x*.5+.5)*rect.width,rect.top+(-p.y*.5+.5)*rect.height):hit;
    if(!visible)continue;
    const depth=camera.position.distanceTo(v),tolerance=Math.max(.000001,visible.distance*.000001);
    // Orthographic rays originate at their own image-plane position, so
    // camera-centre Euclidean distance is not comparable to their hit distance.
    if(surface&&camera.isOrthographicCamera){
      if(visible.point.distanceTo(v)>Math.max(.00001,visible.distance*.00001))continue;
    }else if(depth>visible.distance+tolerance)continue;
    best={index:i,pixels};
  }
  return best?.index??null;
}

// Geodesic distances follow authored polygon edges, never render diagonals
// or the spatially close points of a disconnected patch. Visibility is a
// traversal barrier; pins may anchor a connected region but never move.
export function retopoMoveWeights(mesh,seed,radius,{visible=()=>true,locked=()=>false,max=24}={}){
  if(!mesh.vertices[seed]||!Number.isFinite(radius)||radius<=0||mesh.faces.length>20000||mesh.vertices.length>24000)
    return {reason:'Choose a smaller patch'};
  if(locked(seed)||!visible(seed))return {reason:'Start on an unpinned visible vertex'};
  const adjacency=new Map();
  const add=(a,b)=>{if(!adjacency.has(a))adjacency.set(a,new Set());adjacency.get(a).add(b);};
  for(const f of mesh.faces)for(let j=0;j<f.length;j++){const a=f[j],b=f[(j+1)%f.length];add(a,b);add(b,a);}
  if(!adjacency.has(seed))return {reason:'Start on a triangle or quad patch'};
  const distances=new Map([[seed,0]]),done=new Set(),queue=[[seed,0]],weights=new Map();
  while(queue.length){
    queue.sort((a,b)=>b[1]-a[1]||b[0]-a[0]);const [i,d]=queue.pop();
    if(done.has(i)||d>=radius)continue;
    done.add(i);
    if(done.size>152)return {reason:'Reduce the Move radius'};
    if(!visible(i))continue;
    if(!locked(i)){
      if(weights.size>=max)return {reason:'Reduce the Move radius'};
      const t=d/radius;weights.set(i,1-t*t*(3-2*t));
    }
    for(const j of adjacency.get(i)||[]){
      if(done.has(j))continue;
      const next=d+mesh.vertices[i].distanceTo(mesh.vertices[j]);
      if(next<radius&&next<(distances.get(j)??Infinity)){distances.set(j,next);queue.push([j,next]);}
    }
  }
  return {weights};
}

// A private candidate per pointer update. The caller owns geometry and Undo.
// Keep rays bounded on iPad and validate only the touched face neighbourhood.
export function beginRetopoSurfaceSlide(mesh,source,indices,camera,rect,{weights=null,accept=null,sameShell=false,hiddenFaces=null}={}){
  const ids=[...new Set(indices)];
  if(!rect.width||!rect.height||!ids.length||ids.length>24||mesh.faces.length>20000||mesh.vertices.length>24000)
    return {reason:'Choose a smaller patch'};
  const triangles=source.faces.reduce((n,f)=>n+Math.max(0,f.length-2),0);
  if(!triangles||ids.length*triangles>240000)return {reason:'Reference or selection is too large for live surface Move'};
  if(weights&&ids.some(i=>!Number.isFinite(weights.get(i))||weights.get(i)<=0||weights.get(i)>1))return {reason:'Invalid Move weights'};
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
  try{surface=createRetopoSurface(source,{trackShells:true,hiddenFaces});}catch(error){return {reason:error.message};}
  const initial=[],view=camera.clone(),area={left:rect.left,top:rect.top,width:rect.width,height:rect.height};
  // BoxLab keeps a PerspectiveCamera identity while switching its actual
  // projection to orthographic. Camera.clone() copies matrices, not custom
  // mode flags; the private picker must cast the same type of screen ray.
  if(camera.isOrthographicCamera){view.isOrthographicCamera=true;view.isPerspectiveCamera=false;}
  for(const i of ids){
    const original=point(i).clone(),p=original.clone().project(view);
    const x=rect.left+(p.x*.5+.5)*rect.width,y=rect.top+(-p.y*.5+.5)*rect.height;
    const hit=Math.abs(p.z)<=1&&x>=rect.left&&x<=rect.left+rect.width&&y>=rect.top&&y<=rect.top+rect.height?surface.hit(view,area,x,y):null;
    if(!hit||hit.point.distanceTo(original)>Math.max(.00001,hit.distance*.00001)){
      surface.dispose();return {reason:'Start with the selected points on the visible reference'};
    }
    if(sameShell&&initial.length&&initial[0].hit.shell!==hit.shell){surface.dispose();return {reason:'Choose points on one reference shell'};}
    initial.push({i,original,x,y,hit,last:hit,step:radius.get(i),weight:weights?.get(i)??1});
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
        const x=v.x+dx*v.weight,y=v.y+dy*v.weight;
        if(x<area.left||x>area.left+area.width||y<area.top||y>area.top+area.height)return null;
        const h=surface.hit(view,area,x,y);
        if(!h||h.shell!==v.hit.shell||h.normal.dot(v.last.normal)<.5||h.point.distanceTo(v.last.point)>v.step)return null;
        if(accept&&!accept(v.original,h.point))return null;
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
