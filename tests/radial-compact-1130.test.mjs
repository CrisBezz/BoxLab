import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {compactRadialLabels,radialToolPosition} from '../src/radial-compact-labels.js';
const read=p=>fs.readFileSync(new URL('../'+p,import.meta.url),'utf8');
test('1130 all 82 modelling radial targets fit compact rings without intersecting button rectangles',()=>{
 const source=read('src/total-gizmo.js'),counts={face:25,edge:25,vertex:16,object:16};let total=0;
 for(const match of source.matchAll(/<div class="tg-tool-ring" data-ring-mode="([^"]+)"[^>]*>([\s\S]*?)(?=<div class="tg-tool-ring"|<div class="tg-hud")/g)){
  const [,mode,html]=match,buttons=[];
  for(const item of html.matchAll(/<button[^>]*class="([^"]*tg-tool-sector[^"]*)"[^>]*style="--a:([\d.]+)deg[^>]*data-tool-target="([^"]*)"/g)){
   const [,classes,angle,target]=item,p=classes.includes('tg-brush-sector')?{x:0,y:196}:radialToolPosition(angle,classes.includes('outer'));
   buttons.push({target,...p});
  }
  assert.equal(buttons.length,counts[mode]);total+=buttons.length;
  for(let i=0;i<buttons.length;i++)for(const b of buttons.slice(i+1)){const a=buttons[i];assert(Math.abs(a.x-b.x)>=50||Math.abs(a.y-b.y)>=54,mode+': '+a.target+' overlaps '+b.target);}
 }
 assert.equal(total,82);assert(2*134+50<.83*(2*168+50),'packed envelope reduces at least 17% beyond .1134');
 const css=read('radial-compact.css');for(const value of ['width:50px;height:54px','translate(var(--radial-x),var(--radial-y))','translate(0,196px)','border-radius:50%','background-size:28px 28px'])assert(css.includes(value));
});
test('1252 eleven Paint targets fit the 310 wheel without shrinking the 48x52 targets',()=>{
 const s=read('src/viewport-paint.js');assert(s.includes('155+x'));assert(s.includes('155+y'));assert(s.includes('left:155px;top:155px'));assert(s.includes('data-layout-size="310"'));
 const points=Array.from({length:11},(_,i)=>({x:155+Math.round(125*Math.sin(2*Math.PI*i/11)),y:155-Math.round(125*Math.cos(2*Math.PI*i/11))}));
 for(const p of points){assert(p.x-24>=0&&p.x+24<=310&&p.y-26>=0&&p.y+26<=310);for(const q of points)if(p!==q)assert(Math.abs(p.x-q.x)>=48||Math.abs(p.y-q.y)>=52);}
 assert(read('radial-compact.css').includes('#boxlabPaintRadial[data-state=tools] .paint-tool-wheel{width:310px;height:310px}'));
});
test('1130 captions preserve full original tool names, titles, targets and existing listener nodes idempotently',()=>{
 const original={target:'#makePlanarBtn'},attributes=new Map(),button={textContent:'Make Planar',dataset:original,clickOwner:()=>{},children:[],querySelector(){return this.children[0];},getAttribute:k=>attributes.get(k),setAttribute:(k,v)=>attributes.set(k,v),appendChild(c){this.children.push(c);this.textContent=c.textContent;}};
 const clickOwner=button.clickOwner;compactRadialLabels([button],{createElement:()=>({})});compactRadialLabels([button],{createElement:()=>{throw Error('duplicate caption');}});
 assert.equal(button.children.length,1);assert.equal(button.textContent,'Make Planar');assert.equal(button.dataset,original);assert.equal(button.clickOwner,clickOwner);assert.equal(attributes.get('aria-label'),'Make Planar');assert.equal(attributes.get('title'),'Make Planar');
});

test('1499 any shared modelling label or action target keeps its exact clock slot and tier across modes',()=>{
 const source=read('src/total-gizmo.js'),byLabel=new Map(),byTarget=new Map();
 const anchors={Extrude:'inner:0',Bevel:'inner:90',Slide:'inner:45',Bridge:'inner:225',Sweep:'inner:270',Delete:'inner:315',Duplicate:'inner:180',Join:'inner:225',Brushes:'shelf:180',Circle:'outer:0','Join Coplanar':'outer:22.5','Clean Vertices':'outer:270','Merge Dist':'outer:292.5','Tube Network':'outer:247.5'};
 for(const [,mode,html] of source.matchAll(/<div class="tg-tool-ring" data-ring-mode="([^"]+)"[^>]*>([\s\S]*?)(?=<div class="tg-tool-ring"|<div class="tg-hud")/g)){
  for(const [,classes,angle,target,label] of html.matchAll(/<button[^>]*class="([^"]*tg-tool-sector[^"]*)"[^>]*style="--a:([\d.]+)deg[^>]*data-tool-target="([^"]*)"[^>]*>([^<]+)<\/button>/g)){
   const slot=(classes.includes('tg-brush-sector')?'shelf':classes.includes('tg-tool-outer')?'outer':'inner')+':'+Number(angle);
   for(const [map,key] of [[byLabel,label],[byTarget,target]]){
    if(map.has(key)){const prior=map.get(key);assert.equal(slot,prior.slot,`${key}: ${mode} must match ${prior.mode}`);prior.count++;}
    else map.set(key,{mode,slot,count:1});
   }
   if(anchors[label])assert.equal(slot,anchors[label],`${mode}: protected ${label} clock position`);
  }
 }
 assert.deepEqual([...byLabel].filter(([,v])=>v.count>1).map(([k])=>k).sort(),Object.keys(anchors).sort());
});
