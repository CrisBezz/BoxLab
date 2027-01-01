import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {assertAssetReference} from './helpers/release-contract.mjs';
const read=p=>fs.readFileSync(new URL('../'+p,import.meta.url),'utf8');
test('View launches the canonical separate Helios app without transferring the current model',()=>{
 const view=read('src/view-modes.js'),index=read('index.html');
 assert.match(view,/id="heliosStandaloneLink" href="https:\/\/crisbezz\.github\.io\/HeliosStudio\/" target="_blank" rel="noopener noreferrer"/);
 assert.match(view,/mountStandaloneHelios\(viewPanel\)/);
 assert.match(view,/For all seven PBR maps including Height, use the embedded Helios/);
 assert.match(view,/id==='heliosExportOptionsBtn'[\s\S]*exportOwner\?\.openOptions\?\.\(\)[\s\S]*#exportFormat \[data-export-format="glb"\]/);
 assertAssetReference(index,'view-modes.js');
});
test('Helios return uses the existing Studio render mode, and tab changes start at the top',()=>{
 const dock=read('src/helios-dock.js'),css=read('helios-dock.css'),index=read('index.html');
 assert.match(dock,/data-do="return-studio"/);
 assert.match(dock,/action==='return-studio'\)\{document\.querySelector\('#viewportRenderLooks \[data-render="studio"\]'\)\?\.click\(\)/);
 assert.match(dock,/tab!==tabButton\.dataset\.tab[\s\S]*drawTabs\(\);[\s\S]*scrollTop=0/);
 assert.match(css,/\.helios-dock\.is-collapsed \.helios-return-studio/);
 assertAssetReference(index,'helios-dock.js');
});
