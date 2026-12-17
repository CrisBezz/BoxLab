import fs from 'node:fs';
export function fixture(){return JSON.parse(fs.readFileSync(new URL('../fixtures/nomad-solid-parts-1394.gltf',import.meta.url),'utf8'));}
export function container(json){
 const data=JSON.parse(JSON.stringify(json)),bin=Buffer.from(data.buffers[0].uri.split(',')[1],'base64');
 delete data.buffers[0].uri;
 const raw=JSON.stringify(data),padded=Buffer.from(raw+' '.repeat((4-raw.length%4)%4));
 const h=Buffer.alloc(20),b=Buffer.alloc(8);
 [0x46546c67,2,28+padded.length+bin.length,padded.length,0x4e4f534a].forEach((n,i)=>h.writeUInt32LE(n,4*i));
 b.writeUInt32LE(bin.length);b.writeUInt32LE(0x004e4942,4);
 const file=Buffer.concat([h,padded,b,bin]);return file.buffer.slice(file.byteOffset,file.byteOffset+file.byteLength);
}
