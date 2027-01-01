import test from 'node:test';import assert from 'node:assert/strict';
import {defaultRecipe,generateProceduralMaps,PRESETS} from '../src/procedural-material-core.js';
import {PROCEDURAL_THUMBNAILS} from '../src/procedural-material-thumbnails.js';
import {validateProceduralMetadata} from '../src/procedural-material-recipe.js';
import {prepareMaterialSlot,buildMaterialSlotsPayload,existingMaterialDraft} from '../src/uv-material-slots.js';
import {encodeMaterialFile,decodeMaterialFile,encodeMaterialBackup,decodeMaterialBackup} from '../src/my-materials.js';
test('MM2 every preset card displays its actual deterministic rendered colour map',async()=>{
 for(const p of PRESETS){
  const maps=await generateProceduralMaps(p.recipe,64);
  assert.equal(PROCEDURAL_THUMBNAILS[p.id],'data:image/png;base64,'+Buffer.from(maps.color).toString('base64'));
 }
});
test('MM2 portable recipe and complete material survive native validation, file and library backup exactly',async()=>{
 const recipe={...defaultRecipe('brick'),seed:123,scale:8,includeHeight:true},resolution=1024,raw=await generateProceduralMaps(recipe,resolution),maps={};
 for(const [k,data] of Object.entries(raw))maps[k]=await prepareMaterialSlot(k,data,k+'.png');
 const draft={maps,values:{roughness:1,metalness:1,normal:1,emissive:1,opacity:1,displacement:.1,displacementMid:.5},procedural:{recipe,resolution}};
 const payload=buildMaterialSlotsPayload({uvTopologySignature:'test',uvCorners:[[[0,0],[1,0],[1,1],[0,1]]]},draft).payload;assert(payload);
 assert.deepEqual(existingMaterialDraft(payload).maps,draft.maps);assert(!existingMaterialDraft(payload).procedural,'NOM uses ordinary baked maps');
 const rec={name:'Brick variations',thumbnail:'',draft},blob=encodeMaterialFile(rec),read=await decodeMaterialFile(blob,prepareMaterialSlot);assert.deepEqual(read,rec);
 const backup=encodeMaterialBackup([{blob}]);assert.deepEqual((await decodeMaterialBackup(backup,prepareMaterialSlot))[0].entry,rec);
 for(const invalid of [{recipe,resolution:512},{recipe:{...recipe,seed:Infinity},resolution},{recipe,resolution:2048},{recipe:{...recipe,includeHeight:false},resolution},{recipe,resolution,script:'evil'}])assert.throws(()=>validateProceduralMetadata(invalid,maps));
 assert.throws(()=>encodeMaterialFile({...rec,draft:{...draft,procedural:{recipe,resolution:2048}}}));
});
