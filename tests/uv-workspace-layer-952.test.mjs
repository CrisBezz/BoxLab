import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {createUVWorkspace,measureUVAtlas,measureUVIsland,measureUVIslandFill} from '../src/uv-workspace.js';
import {EditableMesh} from '../src/mesh.js';
const ready={state:'ready',islandCount:1,faceIslands:[0],previewFaceIndices:[0],previewIslands:[0],previewFaces:[[[0,0],[1,0],[0,1]]],previewSeams:[],bounds:{minU:0,minV:0,maxU:1,maxV:1}};
function fixture(onTransform=()=>false,getTransformContext=()=>null){
 const keys=['document','window','ResizeObserver','devicePixelRatio','__boxlabUVWorkspace'],old=keys.map(k=>Object.getOwnPropertyDescriptor(globalThis,k));
 const ctx=Object.fromEntries(['clearRect','fillRect','strokeRect','beginPath','moveTo','lineTo','closePath','stroke','fill'].map(k=>[k,()=>{}]));
 function node(){const fields=new Map(),listeners=new Map();return {hidden:false,children:[],parentElement:null,style:{},width:256,height:200,rect:{left:0,top:0,width:1340,height:590},setAttribute(k,v){this[k]=v;},append(...children){for(const n of children){if(n.parentElement){const a=n.parentElement.children;a.splice(a.indexOf(n),1);}n.parentElement=this;this.children.push(n);}},appendChild(n){this.append(n);return n;},querySelector(k){if(!fields.has(k)){const n=node();fields.set(k,n);this.append(n);}return fields.get(k);},getBoundingClientRect(){return this.rect;},getContext:()=>ctx,addEventListener(k,fn){if(!listeners.has(k))listeners.set(k,new Set());listeners.get(k).add(fn);},removeEventListener(k,fn){listeners.get(k)?.delete(fn);},fire(k,e={}){for(const fn of listeners.get(k)||[])fn({button:0,cancelable:true,stopPropagation(){},preventDefault(){},...e});},count:k=>listeners.get(k)?.size||0};}
 const app=node(),header=node(),viewport=node(),head=node(),canvas=node(),note=node(),controls=node(),original=node();app.append(header,viewport);controls.append(original);viewport.append(canvas,controls,note);
 let clicks=0,history=[];original.addEventListener('click',()=>clicks++);
 const frames=new Map();let next=0,disconnected=0;const visual=node(),win=node();win.visualViewport=visual;win.requestAnimationFrame=fn=>{frames.set(++next,fn);return next;};win.cancelAnimationFrame=id=>frames.delete(id);
 globalThis.document={head,querySelector:k=>k==='#viewportWrap'?viewport:null,createElement:node};globalThis.window=win;globalThis.devicePixelRatio=2;globalThis.ResizeObserver=class{observe(){}disconnect(){disconnected++;}};
 const api=createUVWorkspace({canvas,note,controls,onDone:()=>api.close(),onHistory:x=>history.push(x),onTransform,getTransformContext}),root=app.children[2];
 return {app,header,viewport,root,canvas,note,controls,original,head,api,win,visual,frames,history,get clicks(){return clicks;},get disconnected(){return disconnected;},flush(){const jobs=[...frames.values()];frames.clear();jobs.forEach(fn=>fn());},restore(){api.close();keys.forEach((k,i)=>old[i]?Object.defineProperty(globalThis,k,old[i]):delete globalThis[k]);}};
}
test('952 real workspace sits beside viewport below original header, reuses controls and retains one root through repeated entry/exit',()=>{
 const f=fixture();try{
  assert.equal(f.root.parentElement,f.app);assert.deepEqual(f.app.children,[f.header,f.viewport,f.root]);assert(!f.viewport.children.includes(f.root));assert.equal(f.canvas.parentElement,f.root.querySelector('.uv-canvas-wrap'));assert.equal(f.controls.parentElement,f.root.querySelector('.uv-footer'));
  for(let i=0;i<12;i++){f.api.setReport(ready,'Cube');assert(f.api.open());assert.equal(f.root.hidden,false);assert.equal(f.win.count('resize'),1);assert.equal(f.visual.count('resize'),1);assert.equal(f.frames.size,1);f.flush();f.original.fire('click');f.root.querySelector('[data-uv="undo"]').fire('click');f.root.querySelector('[data-uv="redo"]').fire('click');f.root.querySelector('[data-uv="done"]').fire('click');assert.equal(f.api.active,false);assert.equal(f.root.hidden,true);assert.equal(f.frames.size,0);assert.equal(f.visual.count('resize'),0);assert.equal(f.win.count('resize'),0);assert.equal(f.win.count('keydown'),0);}
  assert.equal(f.clicks,12);assert.equal(f.history.length,24);assert.equal(f.app.children.length,3);assert.equal(f.disconnected,12);
 }finally{f.restore();}
});
test('952 deferred opening measurement and visual viewport resize use final CSS bounds/DPR with no history and cancel pending work on close',()=>{
 const f=fixture();try{
  f.api.setReport(ready,'Cube');assert(f.api.open());assert.equal(f.canvas.width,2680);f.canvas.rect.width=1000;f.canvas.rect.height=500;f.flush();assert.equal(f.canvas.width,2000);assert.equal(f.canvas.height,1000);
  f.canvas.rect.width=720;f.canvas.rect.height=320;f.visual.fire('resize');assert.equal(f.canvas.width,1440);assert.equal(f.canvas.height,640);assert.deepEqual(f.history,[]);
  f.api.close();f.api.open();const late=[...f.frames.values()][0];assert.equal(f.frames.size,1);f.api.close();assert.equal(f.frames.size,0);f.canvas.rect.width=400;late();assert.equal(f.canvas.width,1440);assert.deepEqual(f.history,[]);
 }finally{f.restore();}
});
test('1001 UV entry preserves plain composition, header priority and reachable Back to 3D with bounded scrolling canvas',()=>{
 const f=fixture();try{
  const css=f.head.children[0].textContent;
  assert.doesNotMatch(css,/isolation\s*:|contain\s*:|:has\(/,'UV entry must not restore retired viewport isolation or paint containment');
  assert.match(css,/#boxlabUVWorkspace\{position:fixed;top:calc\(var\(--boxlab-topbar-h/);
  assert.match(css,/z-index:9;overflow:auto/);
  assert.match(css,/\.uv-canvas-wrap\{flex:1 0 120px;min-height:120px;min-width:0;position:relative/);
  assert.match(css,/overflow:hidden/);assert.match(css,/canvas\{position:absolute;inset:0/);
  const html=f.root.innerHTML;assert.equal((html.match(/data-uv="done"/g)||[]).length,1);assert.match(html,/<strong class="uv-title">UV Editor<\/strong><button data-uv="done" type="button">Back to 3D<\/button>/);
  const shell=fs.readFileSync(new URL('../styles.css',import.meta.url),'utf8');assert.match(shell,/\.topbar\{[^}]*z-index:10/);
 }finally{f.restore();}
});
test('957 original workspace enables Pack and density through 4096 islands and refuses the next count',()=>{
 const f=fixture();try{for(const count of [129,4096,4097]){f.api.setReport({...ready,islandCount:count},'');f.api.open();for(const action of ['pack','density'])assert.equal(f.root.querySelector(`[data-uv="${action}"]`).disabled,count>4096);}}finally{f.restore();}
});
test('1248 UV Editor Pack all forwards chosen map size, pixel gap and optional rotation',()=>{
 const calls=[],f=fixture((...args)=>{calls.push(args);return true;});try{
  f.api.setReport(ready,'Cube');f.api.open();
  const html=f.root.innerHTML;assert.match(html,/data-uv="pack-map"/);assert.match(html,/data-uv="pack-gap"/);assert.match(html,/data-uv="pack-rotate"/);
  f.root.querySelector('[data-uv="pack-map"]').value='2048';f.root.querySelector('[data-uv="pack-gap"]').value='16';
  f.root.querySelector('[data-uv="pack"]').fire('click');
  assert.equal(calls.length,1);assert.deepEqual(calls[0].slice(0,3),['pack',{mapSize:2048,gutter:16,rotate:false},undefined]);
  f.root.querySelector('[data-uv="pack-rotate"]').checked=true;f.root.querySelector('[data-uv="pack"]').fire('click');
  assert.deepEqual(calls[1].slice(0,3),['pack',{mapSize:2048,gutter:16,rotate:true},undefined]);
 }finally{f.restore();}
});
test('1249 read-only atlas area measures all UV corners, including faces beyond the preview',()=>{
 const payload={uvCorners:[[[0,0],[.5,0],[.5,.5],[0,.5]],[[.5,0],[1,0],[1,.25],[.5,.25]]]},report={...ready,faces:2,mappedFaces:2,islandCount:2,outsideCorners:0,faceIslands:[0,1]};
 assert.deepEqual(measureUVAtlas(payload,report),{area:.375,percentage:37.5,islands:2,outsideCorners:0});
 assert.equal(measureUVAtlas(payload,{...report,state:'stale'}),null);
 assert.equal(measureUVAtlas({uvCorners:payload.uvCorners.slice(0,1)},report),null);
 const f=fixture(()=>false,()=>({payload}));try{
  f.api.setReport(report,'Two islands');f.api.open();
  assert.equal(f.root.querySelector('[data-uv="atlas-area"]').textContent,'UV area sum 37.5% · 2 islands · Overlapping faces 0');
  assert.deepEqual(f.history,[]);
  payload.uvCorners[1]=[[.5,0],[1,0],[1,.5],[.5,.5]];
  f.api.setReport({...report,outsideCorners:1},'Two islands');
  assert.equal(f.root.querySelector('[data-uv="atlas-area"]').textContent,'UV area sum 50.0% · 2 islands · 1 corner outside tile · Overlapping faces 0');
  assert.deepEqual(f.history,[]);
 }finally{f.restore();}
});
test('1250 selected UV island reports full bounds and chosen-map pixel size without editing',()=>{
 const payload={uvCorners:[[[0,0],[.5,0],[.5,.5],[0,.5]],[[.5,0],[1,0],[1,.25],[.5,.25]]]},report={...ready,faces:2,mappedFaces:2,islandCount:2,outsideCorners:0,faceIslands:[0,1]};
 assert.deepEqual(measureUVIsland(payload,report,1),{minU:.5,minV:0,maxU:1,maxV:.25});
 assert.equal(measureUVIsland(payload,report,2),null);
 const f=fixture(()=>false,()=>({payload}));try{
  f.api.setReport(report,'Two islands');f.api.open();f.api.retainSelection([1]);
  assert.match(f.root.querySelector('[data-uv="atlas-area"]').textContent,/Island 2: U 0\.500–1\.000, V 0\.000–0\.250 · 512 × 256 px at 1024/);
  const map=f.root.querySelector('[data-uv="pack-map"]');map.value='2048';map.fire('change');
  assert.match(f.root.querySelector('[data-uv="atlas-area"]').textContent,/1024 × 512 px at 2048/);
  assert.deepEqual(f.history,[]);assert.deepEqual(payload.uvCorners[1],[[.5,0],[1,0],[1,.25],[.5,.25]]);
 }finally{f.restore();}
});

test('1254 selected island bounds fill uses all saved faces and stays read-only',()=>{
 const payload={uvCorners:[[[0,0],[1,0],[0,1]],[[2,0],[3,0],[3,1],[2,1]]]},report={...ready,faces:2,mappedFaces:2,islandCount:2,outsideCorners:0,faceIslands:[0,1]};
 assert.deepEqual(measureUVIslandFill(payload,report,0),{area:.5,percentage:50});
 assert.deepEqual(measureUVIslandFill(payload,report,1),{area:1,percentage:100});
 assert.equal(measureUVIslandFill(payload,{...report,state:'stale'},0),null);
 assert.equal(measureUVIslandFill(payload,report,3),null);
 const f=fixture(()=>false,()=>({payload}));try{
  f.api.setReport(report,'Two islands');f.api.open();f.api.retainSelection([0]);
  assert.match(f.root.querySelector('[data-uv="atlas-area"]').textContent,/bounds fill sum 50\.0%/);
  f.api.retainSelection([1]);assert.match(f.root.querySelector('[data-uv="atlas-area"]').textContent,/bounds fill sum 100\.0%/);
  assert.deepEqual(f.history,[]);assert.deepEqual(payload.uvCorners[0],[[0,0],[1,0],[0,1]]);
 }finally{f.restore();}
 const stacked={uvCorners:[[[0,0],[1,0],[1,1],[0,1]],[[0,0],[1,0],[1,1],[0,1]]]};
 assert.deepEqual(measureUVIslandFill(stacked,{...report,faceIslands:[0,0]},0),{area:2,percentage:200});
});

test('1263 workspace shows shape stretch for the complete mesh and selected island without editing',()=>{
 const mesh=new EditableMesh([[0,0,0],[1,0,0],[1,1,0],[0,1,0]],[[0,1,2,3]]);
 const payload={uvCorners:[[[0,0],[2,0],[2,1],[0,1]]]};
 const report={...ready,faces:1,mappedFaces:1};
 const f=fixture(()=>false,()=>({mesh,payload}));try{
  f.api.setReport(report,'One island');f.api.open();
  assert.match(f.root.querySelector('[data-uv="atlas-area"]').textContent,/Shape stretch max 2\.00×/);
  f.api.retainSelection([0]);
  assert.match(f.root.querySelector('[data-uv="atlas-area"]').textContent,/island shape stretch 2\.00×/);
  assert.deepEqual(f.history,[]);assert.deepEqual(payload.uvCorners[0],[[0,0],[2,0],[2,1],[0,1]]);
 }finally{f.restore();}
});
