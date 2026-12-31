import test from 'node:test';
import assert from 'node:assert/strict';
import {polyHavenCatalog,polyHavenPlan,polyHavenThumb,polyHavenRecipeIsOpaque} from '../src/polyhaven-material-library.js';
const png=(name,size=123)=>({url:'https://dl.polyhaven.org/file/'+name+'.png',size});
const file=(name)=>({'1k':{png:png(name)},'2k':{png:png(name+'2k')}});
test('Poly Haven catalog limits to valid public texture thumbnails and ranks by downloads',()=>{
 const thumb='https://cdn.polyhaven.com/asset_img/thumbs/brick.png?width=256&height=256&format=webp&v=abc';
 const data={brick:{name:'Brick',type:1,thumbnail_url:thumb,category:'Brick/Old',tags:['red'],download_count:10},wood:{name:'Wood',type:1,thumbnail_url:thumb,category:'Wood/Planks',download_count:20},model:{name:'Model',type:2,thumbnail_url:thumb},bad:{name:'Bad',type:1,thumbnail_url:'https://evil.example/a.png'}};
 assert.deepEqual(polyHavenCatalog(data).map(x=>x.id),['wood','brick']);
 assert.equal(polyHavenCatalog(data)[1].category,'Brick');assert.match(polyHavenThumb(thumb,512),/width=512&height=512&format=webp&v=abc/);
 assert.equal(polyHavenThumb('https://cdn.polyhaven.com.evil/a'), '');
});
test('one complete material plan maps individual files and packed ARM channels without DX normal or AO conflation',()=>{
 const raw={Diffuse:file('diff'),nor_gl:file('gl'),nor_dx:file('dx'),Rough:file('rough'),Displacement:file('height'),Opacity:file('opacity'),Emission:file('emit'),arm:file('arm'),AO:file('ao')};
 const p=polyHavenPlan(raw,'1k');assert.deepEqual(p.maps.map(x=>x.slot),['color','normal','roughness','emissive','opacity','displacement','metalness']);
 assert.equal(p.maps.find(x=>x.slot==='metalness').channel,2);assert.equal(p.maps.find(x=>x.slot==='normal').key,'nor_gl');assert(p.hasAO);
 assert.equal(p.bytes,7*123);assert(!polyHavenPlan(raw,'1k',{includeHeight:false}).maps.some(m=>m.slot==='displacement'));assert(polyHavenPlan(raw,'2k').maps[0].url.endsWith('diff2k.png'));
 const a=polyHavenPlan({Diffuse:file('diff'),arm:file('arm')},'1k');assert.deepEqual(a.maps.slice(1).map(m=>m.channel),[1,2]);assert.equal(a.bytes,246);
});
test('unsafe URL, missing colour or oversized available map refuses entire set',()=>{
 assert.throws(()=>polyHavenPlan({nor_gl:file('gl')},'1k'),/colour/);
 assert.throws(()=>polyHavenPlan({Diffuse:file('col'),Rough:{'1k':{png:png('rough',20*1024*1024)}}},'1k'),/Roughness/);
 assert.throws(()=>polyHavenPlan({Diffuse:{'1k':{png:{url:'https://dl.polyhaven.org.evil/a.png',size:123}}}},'1k'));
});

test('incidental alpha requires an exact, bounded supplier opaque glTF recipe',()=>{
 const diffuse={...file('diff'),'1k':{png:png('diff'),jpg:{url:'https://dl.polyhaven.org/file/diff.jpg',size:12}}};
 const uri='textures/diff.jpg';
 const recipe={url:'https://dl.polyhaven.org/file/material.gltf',size:123,include:{[uri]:diffuse['1k'].jpg}};
 const raw={Diffuse:diffuse,gltf:{'1k':{gltf:recipe}}};
 assert.deepEqual(polyHavenPlan(raw,'1k').opaqueRecipe,{url:recipe.url,size:123,uri});
 assert.equal(polyHavenPlan({...raw,Opacity:file('alpha')},'1k').opaqueRecipe,null);
 assert.equal(polyHavenPlan({...raw,gltf:{'1k':{gltf:{...recipe,size:129*1024}}}},'1k').opaqueRecipe,null);
 const mat={pbrMetallicRoughness:{baseColorTexture:{index:0}}};
 const gltf={asset:{version:'2.0'},materials:[mat],textures:[{source:0}],images:[{uri}]};
 assert(polyHavenRecipeIsOpaque(gltf,uri));
 assert(!polyHavenRecipeIsOpaque(gltf,'textures/other.jpg'));
 assert(!polyHavenRecipeIsOpaque({...gltf,materials:[{...mat,alphaMode:'BLEND'}]},uri));
 assert(!polyHavenRecipeIsOpaque({...gltf,materials:[{...mat,alphaMode:'MASK'}]},uri));
 assert(!polyHavenRecipeIsOpaque({...gltf,materials:[{...mat,extensions:{KHR_materials_transmission:{transmissionFactor:1}}}]},uri));
});
