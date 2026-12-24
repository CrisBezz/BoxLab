import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import {spawnSync} from 'node:child_process';
const root=new URL('../',import.meta.url);
const source=fs.readFileSync(new URL('src/release-bootstrap.js',root),'utf8');
const running=JSON.parse(fs.readFileSync(new URL('version.json',root),'utf8')).version;
test('Offline manifest matches all main runtime source bytes and pinned Three graph',()=>{
 const r=spawnSync(process.execPath,['scripts/build-offline-manifest.mjs','--check'],{cwd:root,encoding:'utf8'});
 assert.equal(r.status,0,r.stdout+r.stderr);
 const m=JSON.parse(fs.readFileSync(new URL('offline-manifest.json',root),'utf8'));
 assert.equal(m.version,running);
 for(const path of ['index.html','src/templates/nomad-tube.nom','src/fonts/helvetiker_regular.typeface.json','src/uv-vendor/watlas.wasm.base64','https://cdn.jsdelivr.net/npm/three@0.179.1/build/three.core.js'])assert(m.assets.some(a=>a[0]===path));
 assert(m.assets.every(a=>!/^beta-/.test(a[0])));
});
const check=async({pinned=false,dirty=false,manager=false})=>{
 const redirects=[];
 vm.runInNewContext(source,{URL,Date,document:{title:'BoxLab v'+running},window:{location:{href:'https://example.test/BoxLab/'+(pinned?'?offline-release='+running:''),replace:u=>redirects.push(u)}},navigator:{serviceWorker:{controller:pinned?{}:null}},sessionStorage:{getItem(){return null},setItem(){}},fetch:async()=>({ok:true,json:async()=>({version:'99.0.0.0'})}),__boxlabProjectRecovery:dirty?{blocksReload:()=>true}:undefined,__boxlabObjectManager:manager?{}:undefined,console});
 await new Promise(r=>setImmediate(r));
 return redirects;
};
test('Prepared release and editor with unsaved changes never auto-navigate on a late version manifest',async()=>{
 assert.equal((await check({pinned:true})).length,0);
 assert.equal((await check({dirty:true})).length,0);
 assert.equal((await check({manager:true})).length,0);
 assert.equal((await check({})).length,1);
});
