import {applyMirror} from './mirror.js?v=0.36.18.1486';
import * as THREE from 'three';
import {LineSegments2} from 'three/addons/lines/LineSegments2.js';
import {LineSegmentsGeometry} from 'three/addons/lines/LineSegmentsGeometry.js';
import {LineMaterial} from 'three/addons/lines/LineMaterial.js';

// Shade the opaque reference with a soft, camera-relative key and fill.
const referenceColor = new THREE.Color(0xd8d5d0);
const referenceMaterial = new THREE.ShaderMaterial({
  side:THREE.DoubleSide,
  toneMapped:false,
  uniforms:{referenceColor:{value:referenceColor}},
  vertexShader:`
    attribute vec3 retopoNormal;
    varying vec3 vReferenceNormal;
    varying vec3 vReferencePosition;
    void main() {
      vec4 viewPosition = modelViewMatrix * vec4(position, 1.0);
      vReferencePosition = viewPosition.xyz;
      vReferenceNormal = normalMatrix * retopoNormal;
      gl_Position = projectionMatrix * viewPosition;
    }
  `,
  fragmentShader:`
    uniform vec3 referenceColor;
    varying vec3 vReferenceNormal;
    varying vec3 vReferencePosition;
    void main() {
      vec3 faceNormal = normalize(cross(dFdx(vReferencePosition), dFdy(vReferencePosition)));
      vec3 surfaceNormal = faceNormal;
      if (dot(vReferenceNormal, vReferenceNormal) > 0.0001) {
        vec3 smoothNormal = normalize(vReferenceNormal) * (gl_FrontFacing ? 1.0 : -1.0);
        if (dot(smoothNormal, faceNormal) > 0.0) surfaceNormal = smoothNormal;
      }
      float key = max(dot(surfaceNormal, vec3(-0.42, 0.66, 0.62)), 0.0);
      float fill = max(dot(surfaceNormal, vec3(0.82, -0.25, 0.51)), 0.0);
      gl_FragColor = vec4(referenceColor * (0.22 + 0.82 * key + 0.26 * fill), 1.0);
      #include <colorspace_fragment>
    }
  `
});
// Render the Retopo pass after opaque scene geometry. A single unlit fill
// keeps both GPU triangles of a nonplanar quad the same colour.
const quadMaterial = new THREE.MeshBasicMaterial({color:0xf3b34a,depthTest:false,depthWrite:false});
const quadColorKey = 'boxlab.retopo.quadColor';

export function getRetopoQuadColor() {
  return '#' + quadMaterial.color.getHexString();
}

export function setRetopoQuadColor(color) {
  if (!/^#[0-9a-f]{6}$/i.test(color)) return;
  quadMaterial.color.set(color);
  try { globalThis.localStorage?.setItem(quadColorKey,color); } catch {}
}

try {
  const savedColor = globalThis.localStorage?.getItem(quadColorKey);
  if (/^#[0-9a-f]{6}$/i.test(savedColor)) quadMaterial.color.set(savedColor);
} catch {}

const mirrorPointMaterial=new THREE.PointsMaterial({color:0x68edcc,size:7,sizeAttenuation:false,depthTest:true,depthWrite:false});
const edgeMaterial = new LineMaterial({color:0x252236,linewidth:2.7,depthTest:false,depthWrite:false});

// Feature lines belong to the read-only reference, drawn before the amber patch.
const referenceEdgeMaterial = new LineMaterial({
  color:0x59616b,linewidth:1.8,depthTest:true,depthWrite:false,
  polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-2,toneMapped:false
});
const referenceEdgeCache=new WeakMap();
const sharpCosine=Math.cos(25*Math.PI/180);
function referenceEdgePositions(mesh,geometry,hidden=null){
  if(!hidden&&referenceEdgeCache.has(geometry))return referenceEdgeCache.get(geometry);
  const count=mesh.faces.reduce((n,f)=>n+Math.max(0,f.length-2)*3,0);
  let positions;
  if(geometry.index||geometry.getAttribute('position')?.count!==count){
    // If the scene renderer supplied evaluated geometry, trace its own edges.
    const evaluated=new THREE.EdgesGeometry(geometry,25);
    positions=evaluated.getAttribute('position').array;
    evaluated.dispose();
  }else{
    // Compare native polygons, not GPU fan triangles. Coincident imported UV
    // or normal splits share an edge here without welding the source mesh.
    const ids=new Map(),points=[];
    const lookup=mesh.vertices.map(v=>{
      const key=`${v.x},${v.y},${v.z}`;
      if(!ids.has(key)){ids.set(key,points.length);points.push(v);}
      return ids.get(key);
    });
    const edges=new Map(),a=new THREE.Vector3(),b=new THREE.Vector3(),cross=new THREE.Vector3();
    for(const [faceIndex,face] of mesh.faces.entries()){
      if(hidden?.has(faceIndex))continue;
      const origin=mesh.vertices[face[0]],normal=new THREE.Vector3();
      for(let i=1;i+1<face.length;i++){
        a.subVectors(mesh.vertices[face[i]],origin);
        b.subVectors(mesh.vertices[face[i+1]],origin);
        normal.add(cross.crossVectors(a,b));
      }
      if(!normal.lengthSq())continue;
      normal.normalize();
      for(let i=0;i<face.length;i++){
        const from=lookup[face[i]],to=lookup[face[(i+1)%face.length]];
        if(from===to)continue;
        const lo=Math.min(from,to),hi=Math.max(from,to),key=lo*points.length+hi;
        const old=edges.get(key);
        if(!old){edges.set(key,{lo,hi,from,normal,count:1,hard:false});continue;}
        if(old.count===1)old.hard=old.normal.dot(normal)*(old.from===from?-1:1)<sharpCosine;
        old.count++;
      }
    }
    const out=[];
    for(const {lo,hi,count,hard} of edges.values()){
      if(count!==1&&(count!==2||!hard))continue;
      out.push(...points[lo].toArray(),...points[hi].toArray());
    }
    positions=new Float32Array(out);
  }
  if(!hidden)referenceEdgeCache.set(geometry,positions);
  return positions;
}
function addReferenceEdges(body,mesh,hidden){
  const positions=referenceEdgePositions(mesh,body.geometry,hidden);
  if(!positions.length)return;
  const geometry=new LineSegmentsGeometry().setPositions(positions);
  const lines=new LineSegments2(geometry,referenceEdgeMaterial);
  lines.name='Retopo reference feature edges';
  lines.renderOrder=body.renderOrder+1;
  lines.raycast=()=>{};
  body.add(lines);
  body.userData.boxlabRetopoCleanup=()=>{body.remove(lines);geometry.dispose();};
}

function smoothReference(geometry) {
  if (geometry.hasAttribute('retopoNormal')) return;
  const position = geometry.getAttribute('position');
  const original = geometry.getAttribute('normal');
  const totals = new Map(), normals = [];
  for (let i = 0; i < position.count; i++) {
    const key = [position.getX(i),position.getY(i),position.getZ(i)].join(',');
    if (!totals.has(key)) totals.set(key,new THREE.Vector3());
    const normal = totals.get(key);
    normals.push(normal);
    normal.x += original.getX(i); normal.y += original.getY(i); normal.z += original.getZ(i);
  }
  for (const normal of totals.values()) normal.normalize();
  const values = new Float32Array(position.count * 3);
  normals.forEach((normal,i)=>normal.toArray(values,i*3));
  geometry.setAttribute('retopoNormal',new THREE.BufferAttribute(values,3));
}

export function applyRetopoDisplay(body, id, mesh, session) {
  if (!session?.active || id == null || !mesh) return false;
  if (id === session.referenceId) {
    smoothReference(body.geometry);
    body.material = referenceMaterial;
    body.userData.boxlabRetopoCleanup?.();
    const hidden=session.hiddenReferenceFaces?.(id);
    // Restrict masking to the native, non-indexed render triangulation. Use
    // its original vertex buffer and a temporary visible-triangle index.
    if(hidden?.size&&!body.geometry.index){
      const geometry=body.geometry,count=mesh.faces.reduce((n,f)=>n+Math.max(0,f.length-2)*3,0);
      if(geometry.getAttribute('position')?.count===count){
        addReferenceEdges(body,mesh,hidden);
        const index=[];
        let offset=0;
        mesh.faces.forEach((face,id)=>{
          const end=offset+Math.max(0,face.length-2)*3;
          if(!hidden.has(id))for(let i=offset;i<end;i++)index.push(i);
          offset=end;
        });
        const masked=geometry.clone();masked.setIndex(index);body.geometry=masked;
        const clearEdges=body.userData.boxlabRetopoCleanup;
        body.userData.boxlabRetopoCleanup=()=>{clearEdges?.();if(body.geometry===masked)body.geometry=geometry;masked.dispose();};
        return true;
      }
    }
    addReferenceEdges(body,mesh);
    return true;
  }
  if (id !== session.retopoId) return false;
  body.material = quadMaterial;
  const originalOrder = body.renderOrder;
  body.renderOrder = 90;
  // The fill is already evaluated by the scene renderer. Reuse that same
  // native Mirror owner for the retopo-specific polygon edge overlay.
  let ghost=null;
  if(session.mirrorFor?.(id)){
    const axis=session.mirrorAxisFor?.(id)||'x',offset=session.mirrorPositionFor?.(id)||0;
    // Loose construction dots have no face in the modifier, so show their
    // reflection as a non-interactive guide only, never a second vertex.
    const points=[];
    for(const index of mesh.looseVertices||[]){
      const v=mesh.vertices[index];
      if(v&&Math.abs(v[axis]-offset)>1e-7){const reflected=v.clone();reflected[axis]=2*offset-reflected[axis];points.push(...reflected.toArray());}
    }
    if(points.length){
      const geometry=new THREE.BufferGeometry().setAttribute('position',new THREE.Float32BufferAttribute(points,3));
      ghost=new THREE.Points(geometry,mirrorPointMaterial);
      ghost.name='Retopo mirrored loose guides';ghost.renderOrder=92;ghost.raycast=()=>{};
      body.add(ghost);
    }
    mesh=applyMirror(mesh,{[axis]:offset||true});
  }
  function cleanupGhost(){if(ghost){body.remove(ghost);ghost.geometry.dispose();}}
  const segments = mesh.edges();
  if (!segments.length) {
    body.userData.boxlabRetopoCleanup = ()=>{body.renderOrder = originalOrder;cleanupGhost();};
    return true;
  }
  const positions = [];
  for (const {a,b} of segments) positions.push(...mesh.vertices[a].toArray(),...mesh.vertices[b].toArray());
  const geometry = new LineSegmentsGeometry().setPositions(positions);
  const edges = new LineSegments2(geometry,edgeMaterial);
  edges.renderOrder = 91;
  edges.frustumCulled = false;
  edges.raycast = ()=>{};
  const normals = mesh.faces.map(face=>{
    const normal = new THREE.Vector3();
    for(let i=0;i<face.length;i++){
      normal.add(new THREE.Vector3().crossVectors(mesh.vertices[face[i]],mesh.vertices[face[(i+1)%face.length]]));
    }
    return normal;
  });
  const eye = new THREE.Vector3(), direction = new THREE.Vector3();
  const visible = [];
  edges.onBeforeRender = (renderer,scene,camera)=>{
    if(camera.isOrthographicCamera)camera.getWorldDirection(eye).negate();
    else camera.getWorldPosition(eye);
    for(let i=0;i<normals.length;i++){
      const towardViewer=camera.isOrthographicCamera?eye:direction.subVectors(eye,mesh.vertices[mesh.faces[i][0]]);
      visible[i]=normals[i].dot(towardViewer)>0;
    }
    const starts=geometry.getAttribute('instanceStart'),ends=geometry.getAttribute('instanceEnd');
    let index=0;
    for(const {a,b,faces} of segments){
      if(faces.length&&!faces.some(face=>visible[face]))continue;
      const start=mesh.vertices[a],end=mesh.vertices[b];
      starts.setXYZ(index,start.x,start.y,start.z);
      ends.setXYZ(index,end.x,end.y,end.z);
      index++;
    }
    starts.data.needsUpdate=true;
    geometry.instanceCount=index;
    LineSegments2.prototype.onBeforeRender.call(edges,renderer);
  };
  body.add(edges);
  body.userData.boxlabRetopoCleanup = ()=>{body.renderOrder=originalOrder;body.remove(edges);geometry.dispose();cleanupGhost();};
  return true;
}
