import fs from 'node:fs/promises';
import {EditableMesh} from '../src/mesh.js';
import {meshTopologySignature} from '../src/mesh-topology-signature.js';
import {encodeNomadColourPNG,encodeNomadScalarPNG,encodeNomadDataPNG} from '../src/nomad-scalar-png.js';
import {buildNomadProject} from '../src/nomad-export-core.js';

const positions=[[-2.1,-.75,0],[-.1,-.75,0],[-.1,.75,0],[-2.1,.75,0],[.1,-.75,0],[2.1,-.75,0],[2.1,.75,0],[.1,.75,0]];
const faces=[[0,1,2,3],[4,5,6,7]];
const tile=[[-.75,-.2],[1.75,-.2],[1.75,1.3],[-.75,1.3]];
const uvCorners=[tile,tile.map(v=>v.slice())];
const uri=(bytes,mime)=>'data:'+mime+';base64,'+Buffer.from(bytes).toString('base64');
export async function makeUVTilePractice(scale=1){
 if(!Number.isInteger(scale)||scale<1||scale>5)throw Error("Unsupported practice scale");
 const w=192*scale,h=96*scale,sw=96*scale,sh=48*scale,colourPixels=new Uint8Array(w*h*4),scalars=new Uint8Array(sw*sh*4);
 // Deliberately asymmetric red brick courses and a turquoise corner brick.
 // Horizontal mortar, staggered joints and three distinct row palettes make
 // accidental V inversion or missing repetition immediately visible.
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
  const px=Math.floor(x/scale),py=Math.floor(y/scale),row=Math.floor(py/24),shift=row%2?48:0,col=Math.floor((px+shift)/96);
  const mortar=py%24<3||((px+shift)%96)<3;
  let rgb=mortar?[188,174,151]:row===0&&col===0?[22,150,157]:[[166,62,35],[208,106,55],[139,49,29],[225,151,80]][row];
  if(!mortar&&(px+shift)%96>85)rgb=rgb.map(v=>Math.max(0,v-20));
  colourPixels.set([...rgb,255],4*(y*w+x));
 }
 for(let y=0;y<sh;y++)for(let x=0;x<sw;x++)scalars.set([255,(x<32*scale?45:x<64*scale?180:235),255,255],4*(y*sw+x));
 const colour=await encodeNomadColourPNG(colourPixels,w,h);
 const rough=await encodeNomadScalarPNG(scalars,sw,sh,1),packed=await encodeNomadDataPNG(scalars,sw,sh);
 const mesh=new EditableMesh(positions,faces);
 const object={id:1,name:'Repeat brick panels',mesh,settings:{},glbPassthrough:{source:'nomad',version:1,uvTopologySignature:meshTopologySignature(mesh),uvCorners,images:[{definition:{type:'image/png'},data:colour},{definition:{type:'image/png'},data:rough}],nomadMaterial:{color:[1,1,1],roughness:.9,metalness:0,opacity:1,material_type:'opaque',factorColor:[1,1,1],factorRoughness:.85,two_sided:1,textures:{color:{index:0,projection:'uv',wrapS:'repeat',wrapT:'repeat',name:'Asymmetric masonry'},roughness:{index:1,projection:'uv',wrapS:'repeat',wrapT:'repeat',name:'Tile finish'}}}}};
 const nom=buildNomadProject([object],await fs.readFile(new URL('../src/templates/nomad-tube.nom',import.meta.url)),{topologySignature:meshTopologySignature,name:'BoxLab tiled UV workshop'}).bytes;
 const pl=new Float32Array(positions.flat()),ul=new Float32Array(uvCorners.flat(2)),normals=new Float32Array(positions.flatMap(()=>[0,0,1])),indices=new Uint16Array([0,1,2,0,2,3,4,5,6,4,6,7]);
 const parts=[pl,ul,normals,indices].map(a=>Buffer.from(a.buffer)),buf=Buffer.concat(parts);let offset=0;
 const bufferViews=parts.map((b,i)=>{const v={buffer:0,byteOffset:offset,byteLength:b.length,target:i===3?34963:34962};offset+=b.length;return v;});
 const gltf={asset:{version:'2.0',generator:'BoxLab UV workshop'},scene:0,scenes:[{nodes:[0]}],nodes:[{name:'Mirror and clamp brick panels',mesh:0}],meshes:[{name:'Mirror and clamp brick panels',primitives:[{attributes:{POSITION:0,TEXCOORD_0:1,NORMAL:2},indices:3,material:0}]}],buffers:[{uri:uri(buf,'application/octet-stream'),byteLength:buf.length}],bufferViews,accessors:[{bufferView:0,componentType:5126,count:8,type:'VEC3',min:[-2.1,-.75,0],max:[2.1,.75,0]},{bufferView:1,componentType:5126,count:8,type:'VEC2'},{bufferView:2,componentType:5126,count:8,type:'VEC3'},{bufferView:3,componentType:5123,count:12,type:'SCALAR'}],
  images:[{uri:uri(colour,'image/png'),name:'Masonry colour'},{uri:uri(packed,'image/png'),name:'Tile finish'}],
  samplers:[{wrapS:33648,wrapT:33071,minFilter:9987,magFilter:9729},{wrapS:10497,wrapT:33071,minFilter:9987,magFilter:9729}],textures:[{source:0,sampler:0},{source:1,sampler:1}],
  materials:[{name:'Tiled brick',doubleSided:true,pbrMetallicRoughness:{baseColorTexture:{index:0},metallicRoughnessTexture:{index:1},roughnessFactor:.85,metallicFactor:0}}]};
 return {nom:Buffer.from(nom),gltf:Buffer.from(JSON.stringify(gltf)+'\n')};
}
