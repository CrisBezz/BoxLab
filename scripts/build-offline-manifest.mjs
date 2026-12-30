// Deterministic manifest of the main editor only. Do not include frozen betas,
// tests, documentation or an arbitrary CDN response. Every executable asset
// must match the checked-in source/npm lock before a release becomes ready.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import {fileURLToPath} from 'node:url';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const version=JSON.parse(fs.readFileSync(path.join(root,'version.json'))).version;
const threeRoot=path.join(root,'node_modules/three');
const threeVersion=JSON.parse(fs.readFileSync(path.join(threeRoot,'package.json'))).version;
if(threeVersion!=='0.179.1')throw Error('Review the pinned Three.js version');
const cdn='https://cdn.jsdelivr.net/npm/three@'+threeVersion+'/';
const walk=dir=>fs.readdirSync(dir,{withFileTypes:true}).flatMap(e=>e.isDirectory()?walk(path.join(dir,e.name)):[path.join(dir,e.name)]);
const local=['index.html','version.json','manifest.webmanifest','icon.svg',...fs.readdirSync(root).filter(n=>n.endsWith('.css')),...['src','icons','evaluations/uv-paint'].flatMap(d=>walk(path.join(root,d)).map(f=>path.relative(root,f)).filter(f=>/\.(?:js|mjs|css|html|json|png|svg|wasm|base64|nom|jpg|jpeg|webp|woff2?)$/.test(f)))].sort();
const vendor=new Set(['build/three.module.js']);
const addSpecifier=s=>{
 let p=s==='three'?'build/three.module.js':s.startsWith('three/addons/')?'examples/jsm/'+s.slice(13):s.startsWith('three/')?s.slice(6):null;
 if(p)vendor.add(p);
};
// Source references include lazy tools, so traverse all checked-in JS.
for(const rel of local.filter(f=>/\.m?js$/.test(f)))for(const m of fs.readFileSync(path.join(root,rel),'utf8').matchAll(/['"](three(?:\/[^'"]+)?)['"]/g))addSpecifier(m[1]);
for(const rel of vendor){
 const src=fs.readFileSync(path.join(threeRoot,rel),'utf8');
 for(const m of src.matchAll(/(?:\bfrom\s*|\bimport\s*(?:\(\s*)?)['"]([^'"]+)['"]/g)){
  if(m[1].startsWith('.'))vendor.add(path.posix.normalize(path.posix.join(path.posix.dirname(rel),m[1])));
  else addSpecifier(m[1]);
 }
}
const record=(url,file)=>{const b=fs.readFileSync(file);return [url,crypto.createHash('sha256').update(b).digest('hex'),b.length];};
const assets=[...local.map(f=>record(f,path.join(root,f))),...[...vendor].sort().map(f=>record(cdn+f,path.join(threeRoot,f)))];
const manifest={protocol:1,version,assets};
const json=JSON.stringify(manifest,null,0)+'\n';
const target=path.join(root,'offline-manifest.json');
// Online entry is an exact same-directory shell but deliberately not part of
// the pinned offline manifest: pre-1489 workers intercept only / and index.html.
// The online Worker entry similarly stays outside their src/ client scope.
const onlineShell=fs.readFileSync(path.join(root,'index.html'));
const workerSpec=fs.readFileSync(path.join(root,'src/auto-unwrap-job.js'),'utf8').match(/['"]\.\/auto-unwrap-worker\.js\?v=([\d.]+)['"]/);
if(!workerSpec)throw Error('Review the canonical UV worker pin');
const onlineWorker=Buffer.from("// Generated online-only entry; uses canonical UV worker.\nimport './src/auto-unwrap-worker.js?v="+workerSpec[1]+"';\n");
for(const [name,bytes] of [['live.html',onlineShell],['live-uv-worker.js',onlineWorker]]){
 const file=path.join(root,name);
 if(process.argv.includes('--check')){if(!fs.existsSync(file)||!fs.readFileSync(file).equals(bytes))throw Error(name+' is stale; regenerate the online entry');}
 else fs.writeFileSync(file,bytes);
}

if(process.argv.includes('--check')){if(fs.readFileSync(target,'utf8')!==json)throw Error('Offline manifest is stale; regenerate after changing runtime assets');}
else fs.writeFileSync(target,json);
console.log(assets.length+' assets, '+(assets.reduce((n,a)=>n+a[2],0)/1048576).toFixed(2)+' MiB; '+vendor.size+' Three.js files; '+version);
