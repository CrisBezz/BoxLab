import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const source=fs.readFileSync(new URL('../src/drawer-ui.js',import.meta.url),'utf8').split('function installGroupUiPolish()')[0];
function runtime(){
 const dock={},left={},drawer=(parent,keepOpen=false)=>({parent,open:false,dataset:keepOpen?{keepOpen:'true'}:{},handlers:{},closest(){return this.parent===dock?dock:null},addEventListener(type,fn){this.handlers[type]=fn;},toggle(){this.handlers.toggle();}});
 const edit=drawer(left,true),otherLeft=drawer(left),objects=drawer(dock),modifiers=drawer(dock);
 const drawers=[edit,otherLeft,objects,modifiers];
 const document={querySelectorAll(selector){return selector==='.drawer-section'?drawers:[];},querySelector(selector){return selector==='#objectsDrawer'?objects:selector==='#editDrawer'?edit:null;}};
 vm.runInNewContext(source,{document});
 return {edit,otherLeft,objects,modifiers,left};
}
test('Independent left accordion cannot close the open right Objects/Modifiers dock; exclusivity survives within each panel',()=>{
 const {edit,otherLeft,objects,modifiers}=runtime();
 objects.open=true;otherLeft.open=true;edit.open=true;edit.toggle();
 assert.equal(objects.open,true);assert.equal(otherLeft.open,false);
 modifiers.open=true;modifiers.toggle();
 assert.equal(objects.open,false);assert.equal(edit.open,true);
 objects.open=true;objects.toggle();
 assert.equal(modifiers.open,false);assert.equal(edit.open,true);
 otherLeft.open=true;otherLeft.toggle();assert.equal(edit.open,true);assert.equal(objects.open,true);
});
test('When the Objects and Modifiers drawers are returned home, original accordion exclusivity is retained',()=>{
 const {edit,objects,modifiers,left}=runtime();
 objects.parent=modifiers.parent=left;
 objects.open=true;edit.open=true;edit.toggle();
 assert.equal(objects.open,false);
 objects.open=true;modifiers.open=true;objects.toggle();assert.equal(modifiers.open,false);
});
