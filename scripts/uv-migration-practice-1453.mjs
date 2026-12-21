import fs from 'node:fs/promises';
import {EditableMesh} from '../src/mesh.js';
import {meshTopologySignature} from '../src/mesh-topology-signature.js';
import {encodeNomadScalarPNG} from '../src/nomad-scalar-png.js';
import {buildNomadProject} from '../src/nomad-export-core.js';
export async function makeUVMigrationPractice(){
 const source=JSON.parse(await fs.readFile(new URL('../tests/fixtures/studio-jpeg-finish-panels-1426.gltf',import.meta.url)));
 const jpeg=new Uint8Array(Buffer.from(source.images[2].uri.split(',')[1],'base64'));
 const mesh=new EditableMesh([[-1,-.75,0],[1,-.75,0],[1,.75,0],[-1,.75,0]],[[0,1,2,3]]);
 const pixels=new Uint8Array(48*48*4);for(let y=0;y<48;y++)for(let x=0;x<48;x++)pixels.set([0,x<24?35:220,0,255],4*(y*48+x));
 const rough=await encodeNomadScalarPNG(pixels,48,48,1);
 const object={id:1,name:'Glow tile - JPEG and roughness',mesh,settings:{},glbPassthrough:{source:'nomad',version:1,uvTopologySignature:meshTopologySignature(mesh),uvCorners:[[[.12,.12],[.88,.12],[.88,.88],[.12,.88]]],images:[{definition:{type:'image/jpeg'},data:jpeg},{definition:{type:'image/png'},data:rough}],nomadMaterial:{color:[1,1,1],roughness:.95,metalness:0,opacity:1,material_type:'opaque',two_sided:1,factorColor:[1,1,1],factorRoughness:.8,textures:{color:{index:0,projection:'uv',name:'Glow tile JPEG'},roughness:{index:1,projection:'uv',name:'Matte and glossy'}}}}};
 return buildNomadProject([object],await fs.readFile(new URL('../src/templates/nomad-tube.nom',import.meta.url)),{topologySignature:meshTopologySignature,name:'BoxLab UV migration practice'}).bytes;
}
