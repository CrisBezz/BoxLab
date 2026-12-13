import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const source=fs.readFileSync(new URL('../src/main.js',import.meta.url),'utf8');
const shell=fs.readFileSync(new URL('../index.html',import.meta.url),'utf8');
function ui(){
 const section={listeners:{},querySelector(selector){return nodes[selector.slice(1)]},querySelectorAll(){return axes},
  addEventListener(type,listener){this.listeners[type]=listener}};
 const hint={textContent:''},uniform={style:{}},grid={hidden:true};
 const preview={checked:false},keep={checked:false};
 const toggle={id:'subdSeparateAxes',checked:false,matches:()=>false};
 const axes=[...'xyz'].map(subdAxis=>({dataset:{subdAxis},value:'1',nextElementSibling:{},matches:s=>s==='[data-subd-axis]'}));
 const nodes={directionalSubd:section,subdSeparateAxes:toggle,subdAxisHint:hint,subdAxisLevels:grid,subdToggle:preview,subdFlatToggle:keep};
 const context=vm.createContext({doc:nodes,document:{getElementById:id=>nodes[id],querySelector:()=>({closest:()=>uniform})},subdEnabled:false,subdFlat:false,subdAxes:null,draws:0});
 context.renderMesh=()=>context.draws++;
 const start=source.indexOf('function syncDirectionalSubd()'),end=source.indexOf("\ndocument.querySelectorAll('[data-mirror-axis]')",start);
 assert(start>0&&end>start);vm.runInContext(source.slice(start,end),context);
 return {context,section,hint,uniform,grid,preview,keep,toggle,axes,send:(type,target)=>section.listeners[type]({target})};
}
test('separate X/Y/Z is in the plain subdivision drawer and one tap activates the preview',()=>{
 assert.match(shell,/<section id="directionalSubd">\s*<label[^>]*>\s*<input id="subdSeparateAxes"/);
 const t=ui();assert.equal(t.grid.hidden,true);
 t.toggle.checked=true;t.send('change',t.toggle);
 assert(t.preview.checked&&t.keep.checked);assert.equal(t.grid.hidden,false);assert.equal(t.uniform.style.display,'none');
 assert.equal(t.context.draws,1);
 t.axes[0].value='2';t.send('change',t.axes[0]);assert.equal(t.axes[0].nextElementSibling.value,'2');assert.equal(t.context.draws,2);
 t.send('input',t.axes[0]);assert.equal(t.context.draws,2);
});
test('restoring saved levels does not silently enable SubD or Keep Shape',()=>{
 const t=ui();t.toggle.checked=true;
 t.axes[1].value='0';t.send('change',t.section);
 assert(!t.preview.checked&&!t.keep.checked);assert.equal(t.context.draws,0);
 assert.equal(t.axes[1].nextElementSibling.value,'0');assert.equal(t.grid.hidden,false);
 assert.match(t.hint.textContent,/preview is off/i);
});
