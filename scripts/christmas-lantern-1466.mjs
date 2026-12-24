// Original BoxLab test model composed of the existing self-contained Shade Bay
// base geometry and finish resources. The screen intentionally uses cutout,
// so NOM preflight must name the restriction while GLB keeps it.
import fs from 'node:fs/promises';
export async function makeChristmasLantern(){
 const j=JSON.parse(await fs.readFile(new URL('../tests/fixtures/shade-bay-handoff-1427.gltf',import.meta.url),'utf8'));
 j.asset.generator='BoxLab Christmas Lantern 1466';
 j.materials[0].name='Deep evergreen enamel';j.materials[0].pbrMetallicRoughness.baseColorFactor=[.045,.24,.13,1];
 j.materials[1].name='Brushed warm gold';j.materials[1].pbrMetallicRoughness={baseColorFactor:[.69,.40,.09,1],roughnessFactor:.40,metallicFactor:.65};
 j.materials[2].name='Amber glass';j.materials[2].pbrMetallicRoughness.baseColorFactor=[1,.43,.12,.42];
 j.materials[3].name='Festive perforated screen';j.materials[3].pbrMetallicRoughness.baseColorFactor=[.64,.20,.09,1];
 j.materials[4].name='Glowing core';j.materials[4].emissiveFactor=[1,.55,.14];
 j.nodes=[];const add=(name,mesh,translation,scale,rot=0)=>j.nodes.push({name,mesh,translation,scale,...(rot?{rotation:[0,Math.sin(rot/2),0,Math.cos(rot/2)]}:{})});
 add('Gold plinth',0,[0,.08,0],[1.55,.16,1.55]);add('Green base',1,[0,.23,0],[1.35,.14,1.35]);
 for(const [x,z,label] of [[-.65,-.65,'rear left'],[.65,-.65,'rear right'],[-.65,.65,'front left'],[.65,.65,'front right']])add('Post '+label,1,[x,1.02,z],[.13,1.58,.13]);
 add('Gold rim',0,[0,1.83,0],[1.55,.15,1.55]);
 add('Green roof step',1,[0,1.98,0],[1.24,.18,1.24]);add('Gold roof cap',0,[0,2.13,0],[.88,.12,.88]);
 add('Handle left',1,[-.27,2.35,0],[.09,.36,.12]);add('Handle right',1,[.27,2.35,0],[.09,.36,.12]);add('Handle top',1,[0,2.55,0],[.63,.10,.12]);
 add('Front amber glass',4,[0,1.02,.63],[.72,1.23,1]);add('Rear amber glass',4,[0,1.02,-.63],[.72,1.23,1],Math.PI);
 add('Left amber glass',4,[-.63,1.02,0],[.72,1.23,1],Math.PI/2);add('Right amber glass',4,[.63,1.02,0],[.72,1.23,1],-Math.PI/2);
 add('Perforated festive screen',5,[0,1.02,.655],[.72,1.23,1]);
 add('Glowing core',6,[0,1.02,-.29],[.48,1.04,1]);add('Core backing',7,[0,1.02,-.35],[.52,1.09,1]);
 j.scenes=[{nodes:j.nodes.map((_,i)=>i)}];return Buffer.from(JSON.stringify(j));
}
if(process.argv[1]&&new URL('file://'+process.argv[1]).href===import.meta.url&&process.argv[2])await fs.writeFile(process.argv[2],await makeChristmasLantern());
