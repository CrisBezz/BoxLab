import * as THREE from 'three';
import {EditableMesh} from '../../src/mesh.js';
export const rect={left:0,top:0,width:800,height:800};
export function camera(ortho=false){
 const c=ortho?new THREE.OrthographicCamera(-2,2,2,-2,.01,20):new THREE.PerspectiveCamera(45,1,.01,20);
 c.position.set(.15,.3,5);c.lookAt(0,0,0);c.updateMatrixWorld(true);return c;
}
export function denseReference(n,{layers=3}={}){
 const v=[],f=[],side=n+1;
 for(let layer=0;layer<layers;layer++){
  const base=v.length;
  for(let y=0;y<=n;y++)for(let x=0;x<=n;x++){
   const u=x/n*2-1,w=y/n*2-1;
   v.push([u,w,.12*Math.sin(u*7)*Math.cos(w*5)-(layer===1?.6:0)]);
  }
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){const i=base+y*side+x;f.push([i,i+1,i+side+1,i+side]);}
 }
 return new EditableMesh(v,f);
}
export function referencePicker(mesh){
 const geometry=mesh.triangulatedGeometry(),material=new THREE.MeshBasicMaterial({side:THREE.DoubleSide}),body=new THREE.Mesh(geometry,material),raycaster=new THREE.Raycaster();body.updateMatrixWorld(true);
 return {hit(c,r,x,y){raycaster.setFromCamera(new THREE.Vector2((x-r.left)/r.width*2-1,-((y-r.top)/r.height*2-1)),c);const hit=raycaster.intersectObject(body,false)[0];if(!hit)return null;const normal=hit.face.normal.clone();if(normal.dot(raycaster.ray.direction)>0)normal.negate();return {point:hit.point,normal,distance:hit.distance,faceIndex:hit.faceIndex};},dispose(){geometry.dispose();material.dispose();}};
}
