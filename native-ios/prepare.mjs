// Generate an offline-only iPad resource directory from the current web source.
// Never edits source files or the Pages distribution.
import fs from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const dest=path.join(root,'native-ios','GeneratedWeb');
await fs.rm(dest,{recursive:true,force:true});
await fs.mkdir(dest,{recursive:true});
const copy=async rel=>fs.cp(path.join(root,rel),path.join(dest,rel),{recursive:true});
for(const name of await fs.readdir(root))if(/\.css$/.test(name))await copy(name);
for(const name of ['index.html','version.json','icon.svg','src','icons','evaluations/uv-paint'])await copy(name);
const pkg=JSON.parse(await fs.readFile(path.join(root,'node_modules/three/package.json'),'utf8'));
if(pkg.version!=='0.179.1')throw Error('Unexpected Three.js version '+pkg.version);
const vendor=path.join(dest,'vendor','three');
await fs.mkdir(vendor,{recursive:true});
for(const rel of ['build','examples/jsm','LICENSE'])await fs.cp(path.join(root,'node_modules/three',rel),path.join(vendor,rel),{recursive:true});
const edit=async(rel,fn)=>{const p=path.join(dest,rel);await fs.writeFile(p,fn(await fs.readFile(p,'utf8')));};
function replaceOne(s,a,b){if(s.split(a).length!==2)throw Error('Expected exactly one packaging hook: '+a.slice(0,70));return s.replace(a,b);}
await edit('index.html',s=>{
 s=s.replaceAll('https://cdn.jsdelivr.net/npm/three@0.179.1/','./vendor/three/');
 s=s.replace(/<link rel="manifest"[^>]*\/>/,'').replace(/<script src="\.\/src\/release-bootstrap\.js[^"]*"><\/script>/,'');
 s=s.replace(/<script type="module" src="\.\/src\/pwa-install\.js[^"]*"><\/script>/,'');
 return replaceOne(s,'<head>','<head><script src="./native-adapter.js"></script>');
});
await fs.copyFile(path.join(root,'native-ios','native-adapter.js'),path.join(dest,'native-adapter.js'));
await edit('src/release-version.js',s=>{
 const a=s.indexOf('async function refresh(){'),b=s.indexOf('\nstamp(SHELL_VERSION||VERSION);',a);
 if(a<0||b<0)throw Error('Release stamping hook missing');
 return s.slice(0,a)+'async function refresh(){stamp();}\n'+s.slice(b);
});
await edit('src/export-as-panel.js',s=>{
 s=replaceOne(s,"    downloadBlob(new Blob([result.bytes],{type:mime}),cleanName(nameInput?.value)+'.nom',60000);","    const nativeOutcome=await globalThis.BoxLabNative.deliver(new Blob([result.bytes],{type:mime}),cleanName(nameInput?.value)+'.nom','share');\n    if(nativeOutcome==='cancelled'){reportNomad('NOMAD export cancelled');return;}");
 s=s.replaceAll('open browser download, then Open In / Share → Nomad','open with Nomad or Save to Files').replaceAll('Open the .nom from Downloads, then Share → Nomad.','Choose Nomad or Save to Files in the share sheet.');
 s=replaceOne(s,"async function saveBlob(blob,fileName,mime,{description=format==='glb'?'GLB 3D Model':'Wavefront OBJ',suffix=extension()}={}){","async function saveBlob(blob,fileName,mime,{description=format==='glb'?'GLB 3D Model':'Wavefront OBJ',suffix=extension()}={}){\n  return globalThis.BoxLabNative.deliver(blob,fileName,'save');\n  /* unused web-only fallback */");
 const a=s.indexOf('  /* unused web-only fallback */'),b=s.indexOf('\nfunction faceNormal',a);
 if(a<0||b<0)throw Error('Export fallback hook missing');
 return s.slice(0,a)+'}'+s.slice(b);
});
await edit('src/object-management.js',s=>{
 s=replaceOne(s,'function exportBasicProject(button,output){','async function exportBasicProject(button,output){');
 const from=s.indexOf('  url=URL.createObjectURL(blob);'),to=s.indexOf('\n }catch(error)',from);
 if(from<0||to<0)throw Error('Project save hook missing');
 s=s.slice(0,from)+`  const result=await globalThis.BoxLabNative.deliver(blob,projectFileName(),'save');
  output.textContent=result==='cancelled'?'Save cancelled · current scene unchanged':'.boxlab saved · '+data.objects.length+' objects · UV / imported GLB / colour resources included; Undo history not included.';`+s.slice(to);
 return s.replaceAll('Choose a .boxlab file in the picker (Browse → Downloads).','Choose a .boxlab file in Files.');
});
// The donor is served from the signed local package, never a web request.
const donor=await fs.readFile(path.join(dest,'src/templates/nomad-tube.nom'));
if(donor.length!==180271)throw Error('Unexpected NOM donor size');
console.log('Prepared offline BoxLab '+JSON.parse(await fs.readFile(path.join(dest,'version.json'),'utf8')).version+'; original NOM donor '+donor.length+' bytes; Three.js '+pkg.version);
