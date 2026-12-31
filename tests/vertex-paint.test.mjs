import test from 'node:test';
import assert from 'node:assert/strict';
import {EditableMesh} from '../src/mesh.js';
import {newVertexPaint,validateVertexPaint,vertexPaintBlock,vertexPaintCorners,vertexPaintFan,vertexPaintGraph,brushVertices,paintVertexDab} from '../src/vertex-paint-core.js';
import {encodeBoxlabScene,decodeBoxlabScene} from '../src/boxlab-project-codec.js';
import {paintTargetKey} from '../src/paint-target.js';
const object=()=>{const mesh=EditableMesh.cube();return {id:1,name:'Paint',mesh,locked:true,kind:'editable',visible:true,settings:{},vertexPaint:newVertexPaint(mesh)}};
test('linear colour is vertex-index exact across native project, hidden state, fan and corner export',()=>{
 const o=object(),m=o.mesh;for(let i=0;i<o.vertexPaint.rgb.length;i++)o.vertexPaint.rgb[i]=i*9%256;
 const saved=encodeBoxlabScene({objects:[o],activeId:1,selected:[],multi:false,groups:[]}),decoded=decodeBoxlabScene(saved,(...args)=>new EditableMesh(...args)).objects[0];
 assert.deepEqual(decoded.vertexPaint,o.vertexPaint);assert.equal(decoded.locked,true);assert.deepEqual(validateVertexPaint({...decoded,visible:false}),o.vertexPaint);
 const corners=vertexPaintCorners(decoded,decoded.mesh);assert.deepEqual(corners[0][1],o.vertexPaint.rgb.slice(9,12).map(n=>n/255));
 const geo=m.triangulatedGeometry();const color=vertexPaintFan(m,o.vertexPaint.rgb,geo);assert.equal(color.length,108);assert.equal(color[3],Math.fround(o.vertexPaint.rgb[9]/255));
 geo.getAttribute('position').setX(0,99);assert.equal(vertexPaintFan(m,o.vertexPaint.rgb,geo),null);geo.dispose();
});
test('stale or malformed resources refuse; clear restores eligibility; modifiers and UV paint guarded',()=>{
 const o=object(),m=o.mesh;
 for(const p of [null,{...o.vertexPaint,topology:'wrong'},{...o.vertexPaint,rgb:o.vertexPaint.rgb.slice(1)},{...o.vertexPaint,rgb:o.vertexPaint.rgb.map(()=>256)}])assert.throws(()=>validateVertexPaint({...o,vertexPaint:p}));
 assert.throws(()=>validateVertexPaint({...o,locked:false}));assert.throws(()=>validateVertexPaint({...o,settings:{subd:true}}));assert.throws(()=>vertexPaintCorners(o,m,true));assert.ok(vertexPaintBlock({...o,colourPaint:{}},m));
 assert.equal(vertexPaintBlock({kind:'editable',mesh:m,settings:{}},m),'');assert.notEqual(vertexPaintBlock({...o,visible:false},m),'');
});
test('brush stays on connected vertex graph, strength is bounded and falls off',()=>{
 const m=new EditableMesh([[0,0,0],[1,0,0],[0,1,0],[0,0,.01],[1,0,.01],[0,1,.01]],[[0,1,2],[3,4,5]]);
 const graph=vertexPaintGraph(m),p=newVertexPaint(m),weighted=brushVertices(m,graph,0,m.vertices[0],1.5);
 assert.deepEqual(weighted.map(a=>a.i),[0,1,2]);assert(paintVertexDab(p.rgb,weighted,[0,0,0],.5));assert.deepEqual(p.rgb.slice(0,3),[128,128,128]);assert(p.rgb[3]>128&&p.rgb[3]<255);assert.deepEqual(p.rgb.slice(9),Array(9).fill(255));
});
test('material channels are independent and copy-on-write, exact byte range and fan mapping',async()=>{
 const {vertexPaintDraft,brushVertexChannel,vertexMaterialFan,vertexPaintHasScalars}=await import('../src/vertex-paint-core.js');
 const o=object(),m=o.mesh,d=vertexPaintDraft(m,o.vertexPaint,'roughness');
 assert(!vertexPaintHasScalars(o.vertexPaint));assert.deepEqual(d.rgb,o.vertexPaint.rgb);assert(d.roughness.every(x=>x===166));assert(d.metalness.every(x=>x===0));
 assert(brushVertexChannel(d,'roughness',[{i:0,weight:1}],255));assert.equal(d.roughness[0],255);assert(d.metalness.every(x=>x===0));
 const b=vertexPaintDraft(m,d,'metalness');assert(brushVertexChannel(b,'metalness',[{i:3,weight:.5}],255));assert.equal(b.metalness[3],128);assert(d.metalness.every(x=>x===0));assert.deepEqual(b.rgb,d.rgb);assert.deepEqual(b.roughness,d.roughness);
 assert.throws(()=>validateVertexPaint({...o,vertexPaint:{...b,metalness:[0]}}));assert.throws(()=>validateVertexPaint({...o,vertexPaint:{...b,roughness:null}}));assert.equal(validateVertexPaint({...o,vertexPaint:b}),b);
 const g=m.triangulatedGeometry(),a=vertexMaterialFan(m,b,g);assert.equal(a.roughness[0],1);assert.equal(a.metalness[1],Math.fround(128/255));g.dispose();
 const saved=encodeBoxlabScene({objects:[{...o,vertexPaint:b}],activeId:1,selected:[],multi:false,groups:[]});assert.deepEqual(decodeBoxlabScene(saved,(...args)=>new EditableMesh(...args)).objects[0].vertexPaint,b);
});
test('paint topology signature permits position changes but rejects index identity changes',async()=>{
 const {vertexPaintTopologyMatches}=await import('../src/vertex-paint-core.js');
 const o=object(),p=o.vertexPaint,m=o.mesh;
 assert(vertexPaintTopologyMatches(p,m));
 m.vertices[0].x+=.12;
 assert(vertexPaintTopologyMatches(p,m));
 assert.equal(validateVertexPaint(o),p);
 m.faces.reverse();
 assert(!vertexPaintTopologyMatches(p,m));
 m.faces.reverse();
 m.vertices[0].x=Infinity;
 assert(!vertexPaintTopologyMatches(p,m));
});
