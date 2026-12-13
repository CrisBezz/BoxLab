import {applyMirror} from './mirror.js?v=0.12';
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
// Keep the depth-free Retopo pass, but light each native polygon as one face.
const quadMaterial = new THREE.MeshBasicMaterial({color:0xf3b34a,depthTest:false,depthWrite:false,toneMapped:false});
const flatQuadMaterial = quadMaterial.clone();
flatQuadMaterial.color=quadMaterial.color;
quadMaterial.onBeforeCompile=shader=>{
  shader.vertexShader='attribute vec3 retopoPatchNormal;\nvarying vec3 vRetopoPatchNormal;\n'+shader.vertexShader.replace(
    '#include <begin_vertex>','#include <begin_vertex>\nvRetopoPatchNormal = normalMatrix * retopoPatchNormal;');
  shader.fragmentShader='varying vec3 vRetopoPatchNormal;\n'+shader.fragmentShader.replace(
    '#include <opaque_fragment>',`
      float facing = dot(vRetopoPatchNormal, vRetopoPatchNormal) > 0.0001
        ? dot(normalize(vRetopoPatchNormal), normalize(vec3(-0.84, 0.43, 0.38))) : 1.0;
      outgoingLight *= 0.70 + 0.30 * clamp(facing, -0.5, 1.0);
      #include <opaque_fragment>
    `);
};
const sharpEdgeCosine=Math.cos(25*Math.PI/180);
function polygonNormals(mesh){
  const a=new THREE.Vector3(),b=new THREE.Vector3(),cross=new THREE.Vector3();
  return mesh.faces.map(face=>{
    const n=new THREE.Vector3(),origin=mesh.vertices[face[0]];
    for(let i=1;i+1<face.length;i++){
      a.subVectors(mesh.vertices[face[i]],origin);
      b.subVectors(mesh.vertices[face[i+1]],origin);
      n.add(cross.crossVectors(a,b));
    }
    return n.normalize();
  });
}
function setPatchNormals(geometry,faces,normals){
  const position=geometry.getAttribute('position');
  if(!position?.count||geometry.index||position.count!==faces.reduce((n,f)=>n+Math.max(0,f.length-2)*3,0))return false;
  let attr=geometry.getAttribute('retopoPatchNormal');
  if(attr?.count!==position.count){
    attr=new THREE.BufferAttribute(new Float32Array(position.count*3),3);
    geometry.setAttribute('retopoPatchNormal',attr);
  }
  let index=0;
  faces.forEach((face,i)=>{
    const n=normals[i],end=index+Math.max(0,face.length-2)*3;
    while(index<end)attr.setXYZ(index++,n.x,n.y,n.z);
  });
  attr.needsUpdate=true;
  return true;
}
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
    return true;
  }
  if (id !== session.retopoId) return false;
  const originalOrder = body.renderOrder;
  body.renderOrder = 90;
  // The fill is already evaluated by the scene renderer. Reuse that same
  // native Mirror owner for the retopo-specific polygon edge overlay.
  let ghost=null;
  if(session.mirrorFor?.(id)){
    // Loose construction dots have no face in the modifier, so show their
    // reflection as a non-interactive guide only, never a second vertex.
    const points=[];
    for(const index of mesh.looseVertices||[]){
      const v=mesh.vertices[index];
      if(v&&Math.abs(v.x)>1e-7)points.push(-v.x,v.y,v.z);
    }
    if(points.length){
      const geometry=new THREE.BufferGeometry().setAttribute('position',new THREE.Float32BufferAttribute(points,3));
      ghost=new THREE.Points(geometry,mirrorPointMaterial);
      ghost.name='Retopo mirrored loose guides';ghost.renderOrder=92;ghost.raycast=()=>{};
      body.add(ghost);
    }
    mesh=applyMirror(mesh,{x:true});
  }
  function cleanupGhost(){if(ghost){body.remove(ghost);ghost.geometry.dispose();}}
  const normals=polygonNormals(mesh);
  body.material=setPatchNormals(body.geometry,mesh.faces,normals)?quadMaterial:flatQuadMaterial;
  const segments=mesh.edges().map(edge=>{
    const {a,b,faces}=edge;
    const accent=faces.length!==2||(mesh.creases?.get(mesh.edgeKey(a,b))??0)>0||
      normals[faces[0]].dot(normals[faces[1]])<sharpEdgeCosine;
    return {a,b,faces,accent};
  });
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
    for(const {a,b,faces,accent} of segments){
      if(faces.length&&!faces.some(face=>visible[face]))continue;
      // Keep the visible outline, creases and bends, but not coplanar grid lines.
      if(!accent&&faces.every(face=>visible[face]))continue;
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
