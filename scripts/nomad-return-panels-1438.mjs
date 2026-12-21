import fs from 'node:fs/promises';
import {EditableMesh} from '../src/mesh.js';
import {meshTopologySignature} from '../src/mesh-topology-signature.js';
import {encodeNomadScalarPNG,encodeImportedRGBAPNG,encodeNomadColourPNG} from '../src/nomad-scalar-png.js';
import {buildNomadProject} from '../src/nomad-export-core.js';

export async function makeNomadReturnPanels({opacity=false,closed=false}={}){
 const source=JSON.parse(await fs.readFile(new URL('../tests/fixtures/studio-jpeg-finish-panels-1426.gltf',import.meta.url)));
 const jpg=i=>new Uint8Array(Buffer.from(source.images[i].uri.split(',')[1],'base64'));
 const width=32,height=32,rgba=new Uint8Array(width*height*4);
 for(let y=0;y<height;y++)for(let x=0;x<width;x++){
  const i=4*(y*width+x);rgba.set([255, x<16?40:235,y<16?230:30,255],i);
 }
 const rough=await encodeNomadScalarPNG(rgba,width,height,1),metal=await encodeNomadScalarPNG(rgba,width,height,2);
 const objects=[];
 function panel(name,center,material,bindings,back=false){
  const mesh=EditableMesh.cube(1);for(const v of mesh.vertices){v.x=v.x*1.2+center;v.y*=1.4;v.z=v.z*.12+(back?-.23:0);if(back)v.x=(v.x-center)*6+center;}
  const images=[],textures={};for(const [slot,data,mime] of bindings){textures[slot]={index:images.length,projection:'uv',name:slot+(mime==='image/jpeg'?'.jpg':'.png')};images.push({definition:{type:mime},data});}
  const glbPassthrough={source:'nomad',version:1,uvTopologySignature:meshTopologySignature(mesh),uvCorners:mesh.faces.map(f=>f.map((_,i)=>[[0,0],[1,0],[1,1],[0,1]][i])),
   nomadMaterial:{color:[.58,.58,.58],roughness:.57,metalness:0,opacity:1,material_type:'opaque',factorOpacity:1,use_color_opacity:0,two_sided:1,...material,textures},images};
  objects.push({id:objects.length+1,name,mesh,settings:{},glbPassthrough});
 }
 if(opacity){
  const alpha=await encodeNomadScalarPNG(rgba,width,height,1);
  const rgb=new Uint8Array(width*height*4);
  for(let y=0;y<height;y++)for(let x=0;x<width;x++)rgb.set(y<16?[220,44,80,0]:[80,130,240,255],4*(y*width+x));
  const colour=await encodeImportedRGBAPNG(rgb,width,height,true);
  const blend={material_type:'blending',opacity:.7};
  panel('01 JPEG uniform glass',-3,{...blend,color:[1,1,1],factorColor:[.9,.94,1]},[['color',jpg(2),'image/jpeg']]);
  panel('02 PNG uniform glass',-1.5,{...blend,color:[1,1,1]},[['color',closed?await encodeNomadColourPNG(Uint8Array.from(rgb,(v,i)=>i%4===3?255:v),width,height):colour,'image/png']]);
  panel('03 Aqua striped glass',0,{...blend,color:[.08,.65,.88],factorOpacity:.8},[['opacity',alpha,'image/png']]);
  panel('04 Coloured striped glass',1.5,{...blend,color:[1,1,1],factorOpacity:.9,...(closed?{factorNormal:.6,factorEmissive:[.1,.2,.3],factorRoughness:.65,factorMetalness:.35}: {})},[['color',colour,'image/png'],['opacity',alpha,'image/png'],...(closed?[['normal',jpg(0),'image/jpeg'],['emissive',jpg(2),'image/jpeg'],['roughness',rough,'image/png'],['metalness',metal,'image/png']]:[])]);
  panel('05 Amber backing',-0.75,{color:[.9,.5,.04],roughness:.8},[],true);
 }else{
 panel('01 JPEG colour',-3.0,{color:[1,1,1],factorColor:[.9,.94,1]},[['color',jpg(2),'image/jpeg']]);
 panel('02 ribbed normal',-1.5,{factorNormal:.85,normal_neg_y:false},[['normal',jpg(0),'image/jpeg']]);
 panel('03 rough metal quarters',0,{roughness:.95,metalness:.95,factorRoughness:.95,factorMetalness:.95},[['roughness',rough,'image/png'],['metalness',metal,'image/png']]);
 panel('04 JPEG emission',1.5,{color:[.15,.15,.15],factorEmissive:[1,.58,.22],factorEmissiveStrength:1},[['emissive',jpg(2),'image/jpeg']]);
 panel('05 Aqua glass',3,{color:[.08,.65,.88],opacity:.42,material_type:'blending',roughness:.22},[]);
 }
 const template=await fs.readFile(new URL('../src/templates/nomad-tube.nom',import.meta.url));
 return buildNomadProject(objects,template,{topologySignature:meshTopologySignature,name:opacity?'BoxLab glass return panels':'BoxLab NOM return panels'}).bytes;
}
