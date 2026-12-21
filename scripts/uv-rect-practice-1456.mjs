import fs from 'node:fs/promises';
import {EditableMesh} from '../src/mesh.js';
import {meshTopologySignature} from '../src/mesh-topology-signature.js';
import {encodeImportedRGBAPNG,encodeNomadScalarPNG} from '../src/nomad-scalar-png.js';
import {buildNomadProject} from '../src/nomad-export-core.js';
export async function makeUVRectPractice(){
 const w=96,h=48,a=new Uint8Array(w*h*4);
 // Blue/yellow stained glass with clear diamonds and a translucent red stripe.
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
  const hole=Math.abs(x%24-12)+Math.abs(y%24-12)<7;
  const colour=x<32?[38,156,240]:x<64?[238,64,42]:[233,191,45];
  a.set([...colour,hole?0:x<32?255:x<64?112:220],(y*w+x)*4);
 }
 const colour=await encodeImportedRGBAPNG(a,w,h,true);
 const r=new Uint8Array(48*24*4);for(let y=0;y<24;y++)for(let x=0;x<48;x++)r.set([0,y<12?24:225,0,255],4*(y*48+x));
 const rough=await encodeNomadScalarPNG(r,48,24,1);
 const jpeg=new Uint8Array(Buffer.from((await fs.readFile(new URL('./uv-rect-jpeg-1456.b64',import.meta.url),'utf8')).trim(),'base64'));
 const mesh=new EditableMesh([[-1.5,-.75,0],[1.5,-.75,0],[1.5,.75,0],[-1.5,.75,0]],[[0,1,2,3]]);
 const object={id:1,name:'Stained glass - rectangular textures',mesh,settings:{},glbPassthrough:{source:'nomad',version:1,uvTopologySignature:meshTopologySignature(mesh),uvCorners:[[[.08,.08],[.92,.08],[.92,.92],[.08,.92]]],images:[{definition:{type:'image/png'},data:colour},{definition:{type:'image/png'},data:rough},{definition:{type:'image/jpeg'},data:jpeg}],nomadMaterial:{color:[1,1,1],roughness:.95,metalness:0,opacity:1,material_type:'blending',use_color_opacity:1,two_sided:1,factorColor:[1,1,1],factorRoughness:.8,factorEmissive:[.5,.3,.12],factorEmissiveStrength:1,textures:{color:{index:0,projection:'uv',name:'Stained glass'},roughness:{index:1,projection:'uv',name:'Matte and glossy'},emissive:{index:2,projection:'uv',name:'Glowing trim'}}}}};
 return buildNomadProject([object],await fs.readFile(new URL('../src/templates/nomad-tube.nom',import.meta.url)),{topologySignature:meshTopologySignature,name:'BoxLab rectangular UV migration practice'}).bytes;
}
