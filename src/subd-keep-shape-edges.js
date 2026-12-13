import {LineSegments2} from 'three/addons/lines/LineSegments2.js';
import {LineSegmentsGeometry} from 'three/addons/lines/LineSegmentsGeometry.js';
import {LineMaterial} from 'three/addons/lines/LineMaterial.js';

const material=new LineMaterial({
  color:0x25374c,linewidth:1.65,transparent:true,opacity:.88,
  depthTest:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-2,
  toneMapped:false
});
const positionsByDisplay=new WeakMap();

// This takes the evaluated polygon mesh, not its renderer's triangulation.
// One instance per native edge; source-cage indices and picking stay separate.
const keepShapeKind='boxlab-keep-shape-edges',refinementKind='boxlab-refinement-preview-edges';
export function addKeepShapeEdges(body,display,refinement=false){
  let positions=positionsByDisplay.get(display);
  if(!positions){
    const edges=display.edges().filter(edge=>edge.faces.length);
    positions=new Float32Array(edges.length*6);
    edges.forEach(({a,b},i)=>{
      display.vertices[a].toArray(positions,i*6);
      display.vertices[b].toArray(positions,i*6+3);
    });
    positionsByDisplay.set(display,positions);
  }
  if(!positions.length)return;
  const lines=new LineSegments2(new LineSegmentsGeometry().setPositions(positions),material);
  lines.name=refinement?'Whole Mesh Relax / Smooth edges':'Keep Shape subdivision edges';
  lines.userData.kind=refinement?refinementKind:keepShapeKind;
  lines.renderOrder=2;
  lines.raycast=()=>{};
  body.add(lines);
}

export function removeKeepShapeEdges(body){
  const lines=body.children?.find(child=>child.userData?.kind===keepShapeKind||child.userData?.kind===refinementKind);
  if(!lines)return;
  body.remove(lines);
  lines.geometry.dispose();
}
