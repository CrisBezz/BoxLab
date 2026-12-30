import {nomadPBRFixture} from './nomad-pbr-fixture.mjs';
import {encodeNomadColourPNG} from '../../src/nomad-scalar-png.js';
export async function nomadMappedBakeFixture(){
 const {objects,template}=await nomadPBRFixture(),o=objects[1],p=o.glbPassthrough;
 p.nomadMaterial.textures.normal.scale=[1,1];
 const pixels=new Uint8Array(128*128*4);
 for(let i=0;i<pixels.length;i+=4)pixels.set([i%252,64,96,255],i);
 p.images.push({definition:{type:'image/png'},data:await encodeNomadColourPNG(pixels,128,128)});
 p.nomadMaterial.textures.emissive={...p.nomadMaterial.textures.color,index:4,name:'Emit.png'};
 p.nomadMaterial.factorEmissive=[.2,.4,.6];
 return {object:o,template};
}
