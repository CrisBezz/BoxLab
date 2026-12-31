import * as THREE from 'three';
import {vertexPaintFan,vertexMaterialFan,vertexPaintHasScalars,vertexPaintDefaults} from './vertex-paint-core.js?v=0.36.18.1501';
// Same physically based Studio material as RGB painting. The scalar channels
// are linear, interpolated over the actual rendered triangles, and consumed by
// the existing Three standard lighting BRDF, not a false-colour heatmap.
const colourMaterial=new THREE.MeshStandardMaterial({color:0xffffff,roughness:.65,metalness:0,vertexColors:true,side:THREE.FrontSide});
const nomadColourMaterial=new THREE.MeshStandardMaterial({color:0xffffff,roughness:.25,metalness:0,vertexColors:true,side:THREE.FrontSide});
const scalarMaterial=new THREE.MeshStandardMaterial({color:0xffffff,roughness:1,metalness:1,vertexColors:true,side:THREE.FrontSide});
scalarMaterial.onBeforeCompile=shader=>{
 shader.vertexShader=shader.vertexShader.replace('#include <common>','#include <common>\nattribute float boxlabVertexRoughness;\nattribute float boxlabVertexMetalness;\nvarying float vBoxlabRoughness;\nvarying float vBoxlabMetalness;').replace('#include <begin_vertex>','#include <begin_vertex>\nvBoxlabRoughness = boxlabVertexRoughness;\nvBoxlabMetalness = boxlabVertexMetalness;');
 shader.fragmentShader=shader.fragmentShader.replace('#include <common>','#include <common>\nvarying float vBoxlabRoughness;\nvarying float vBoxlabMetalness;').replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nroughnessFactor = clamp(vBoxlabRoughness, 0.0, 1.0);').replace('#include <metalnessmap_fragment>','#include <metalnessmap_fragment>\nmetalnessFactor = clamp(vBoxlabMetalness, 0.0, 1.0);');
};
scalarMaterial.customProgramCacheKey=()=> 'boxlab-native-vertex-material-v1';
function assign(geometry,name,values,stride){
 const a=geometry.getAttribute(name);
 if(a?.array.length===values.length&&a.itemSize===stride){a.array.set(values);a.needsUpdate=true;}
 else geometry.setAttribute(name,new THREE.BufferAttribute(values,stride));
}
export function applyVertexPaintMaterial(body,mesh,paint,object=null){
 const g=body.geometry,colors=vertexPaintFan(mesh,paint.rgb,g);if(!colors)return false;
 if(vertexPaintHasScalars(paint)){
  const scalar=vertexMaterialFan(mesh,paint,g);if(!scalar)return false;
  assign(g,'boxlabVertexRoughness',scalar.roughness,1);assign(g,'boxlabVertexMetalness',scalar.metalness,1);body.material=scalarMaterial;
 }else{body.material=vertexPaintDefaults(object).roughness===64?nomadColourMaterial:colourMaterial;g.deleteAttribute('boxlabVertexRoughness');g.deleteAttribute('boxlabVertexMetalness');}
 assign(g,'color',colors,3);return true;
}
