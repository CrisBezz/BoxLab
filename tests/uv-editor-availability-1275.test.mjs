import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {execFileSync} from 'node:child_process';
test('1275 UV Editor explains selection and read-only gates without changing actions',()=>{
 const source=fs.readFileSync(new URL('../src/uv-workspace.js',import.meta.url),'utf8');
 assert.match(source,/class="uv-action-hint" role="status" aria-live="polite"/);
 assert.match(source,/report\?\.state!=='ready'\?'UV layout unavailable.'/);
 assert.match(source,/!canEdit\(\)\?'Read-only UVs:/);
 assert.match(source,/selectedIsland===null\?'Tap an island to use Move, Scale, Rotate, Fit to tile or Re-unwrap/);
 assert.match(source,/packAll.disabled\?'Pack all supports up to 4096 islands.'\:'Pack all remains available.'/);
 assert.ok(source.includes('for(const control of [moveU,moveV,factor,angle,moveButton,scaleButton,exactRotate,...nudges.map(n=>n.button),dragMove,dragScale,dragRotate,fitTile])control.disabled=selectedIsland===null||!canEdit()'));
 execFileSync(process.execPath,['--check',new URL('../src/uv-workspace.js',import.meta.url).pathname]);
});
