import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {Vector3} from 'three';
import {createUVNavigation} from '../src/uv-navigation.js';
import {inspectImportedUV} from '../src/imported-uv-inspection.js';
import {meshTopologySignature} from '../src/mesh-topology-signature.js';
import {planUVRelax} from '../src/uv-relax.js';
import {measureUVStretch,describeUVRelaxStretch} from '../src/uv-stretch-metric.js';

test('1346 frame zooms about the selected island bounds, independent of old view; Fit and invalid bounds preserve normal navigation',()=>{
 let draws=0;
 const nav=createUVNavigation({size:()=>({width:800,height:600}),changed:()=>draws++});
 nav.zoomAt({x:300,y:100},2);
 assert(nav.frame({left:100,right:300,top:80,bottom:180}));
 assert.equal(nav.view.zoom,3.76);assert.equal(nav.view.panX,752);assert(Math.abs(nav.view.panY-639.2)<1e-9);
 const snap={...nav.view};assert.equal(nav.frame({left:Infinity,right:Infinity,top:0,bottom:2}),false);
 assert.deepEqual(nav.view,snap);assert.equal(draws,2);
 nav.fit();assert.deepEqual(nav.view,{zoom:1,panX:0,panY:0});assert.equal(draws,3);
});
const inspect=(m,p)=>inspectImportedUV(m,p,meshTopologySignature,{includeEdgeOwners:true});
function compare(mesh,payload,fullReport){
 const original=measureUVStretch(mesh,payload,fullReport,{island:0});
 const plan=planUVRelax(mesh,payload,fullReport,0);
 assert.equal(plan.reason,undefined);
 const candidate=plan.sample(1);assert(candidate.changed);
 const preview=measureUVStretch(mesh,{...payload,uvCorners:candidate.uvCorners},fullReport,{island:0});
 return {original,preview};
}
test('1346 reports lower stretch on published practice grid, but increased stretch on already matched UV/geometry',()=>{
 const {mesh:m,glbResource:{payload}}=JSON.parse(fs.readFileSync(new URL('./fixtures/uv-relax-1345.boxlab',import.meta.url))).objects[0];
 const mesh={...m,vertices:m.vertices.map(v=>new Vector3(...v))};
 const good=compare(mesh,payload,inspect(mesh,payload));
 assert.equal(describeUVRelaxStretch(good.original,good.preview),'Island shape stretch: 3.57× → 1.35× · less stretch');
 const points=[[.1,.1],[.42,.1],[.74,.1],[.1,.45],[.54,.63],[.74,.45],[.1,.8],[.42,.8],[.74,.8],[.87,.1],[.96,.1],[.96,.3]];
 const faces=[[0,1,4,3],[1,2,5,4],[3,4,7,6],[4,5,8,7],[9,10,11]];
 const matched={vertices:points.map(([u,v])=>new Vector3(u,v,0)),faces};
 const p={uvTopologySignature:meshTopologySignature(matched),uvCorners:faces.map(f=>f.map(i=>points[i]))};
 const report=inspect(matched,p),negative=compare(matched,p,report);
 assert.equal(describeUVRelaxStretch(negative.original,negative.preview),'Island shape stretch: 1.00× → 2.58× · more stretch');
 assert.match(describeUVRelaxStretch(negative.original,negative.original),/no visible change/);
 assert.match(describeUVRelaxStretch(negative.original,null),/preview unavailable/);
 const collapsed={...p,uvCorners:p.uvCorners.map((face,i)=>i===4?face.map(()=>[.9,.1]):face)};
 assert.equal(measureUVStretch(matched,collapsed,report).state,'collapsed');
 assert.equal(measureUVStretch(matched,collapsed,report,{island:0}).ratio.toFixed(2),'1.00');
});
