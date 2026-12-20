import fs from 'node:fs/promises';
import {EditableMesh} from '../src/mesh.js';
import {meshTopologySignature} from '../src/mesh-topology-signature.js';
import {encodeNomadScalarPNG} from '../src/nomad-scalar-png.js';
import {buildNomadProject} from '../src/nomad-export-core.js';

export async function makeNomadReturnPanels(){
 const source=JSON.parse(await fs.readFile(new URL('../tests/fixtures/studio-jpeg-finish-panels-1426.gltf',import.meta.url)));
 const jpg=i=>new Uint8Array(Buffer.from(source.images[i].uri.split(',')[1],'base64'));
 const width=32,height=32,rgba=new Uint8Array(width*height*4);
 for(let y=0;y<height;y++)for(let x=0;x<width;x++){
  const i=4*(y*width+x);rgba.set([255, x<16?40:235,y<16?230:30,255],i);
 }
 const rough=await encodeNomadScalarPNG(rgba,width,height,1),metal=await encodeNomadScalarPNG(rgba,width,height,2);
 const objects=[];
 function panel(name,center,material,bindings){
  const mesh=EditableMesh.cube(1);for(const v of mesh.vertices){v.x=v.x*1.2+center;v.y*=1.4;v.z*=.12;}
  const images=[],textures={};for(const [slot,data,mime] of bindings){textures[slot]={index:images.length,projection:'uv',name:slot+(mime==='image/jpeg'?'.jpg':'.png')};images.push({definition:{type:mime},data});}
  const glbPassthrough={source:'nomad',version:1,uvTopologySignature:meshTopologySignature(mesh),uvCorners:mesh.faces.map(f=>f.map((_,i)=>[[0,0],[1,0],[1,1],[0,1]][i])),
   nomadMaterial:{color:[.58,.58,.58],roughness:.57,metalness:0,opacity:1,material_type:'opaque',factorOpacity:1,use_color_opacity:0,two_sided:1,...material,textures},images};
  objects.push({id:objects.length+1,name,mesh,settings:{},glbPassthrough});
 }
 panel('01 JPEG colour',-3.0,{color:[1,1,1],factorColor:[.9,.94,1]},[['color',jpg(2),'image/jpeg']]);
 panel('02 ribbed normal',-1.5,{factorNormal:.85,normal_neg_y:false},[['normal',jpg(0),'image/jpeg']]);
 panel('03 rough metal quarters',0,{roughness:.95,metalness:.95,factorRoughness:.95,factorMetalness:.95},[['roughness',rough,'image/png'],['metalness',metal,'image/png']]);
 panel('04 JPEG emission',1.5,{color:[.15,.15,.15],factorEmissive:[1,.58,.22],factorEmissiveStrength:1},[['emissive',jpg(2),'image/jpeg']]);
 panel('05 Aqua glass',3,{color:[.08,.65,.88],opacity:.42,material_type:'blending',roughness:.22},[]);
 const template=await fs.readFile(new URL('../src/templates/nomad-tube.nom',import.meta.url));
 return buildNomadProject(objects,template,{topologySignature:meshTopologySignature,name:'BoxLab NOM return panels'}).bytes;
}
