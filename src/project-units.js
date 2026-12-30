// Project presentation only: geometry, history, source-scale exports and snap
// remain in their original scene coordinates. Physical unit display uses metres.
const factors=Object.freeze({model:1,mm:1000,cm:100,m:1});
let current='model';
export function validateProjectUnit(unit){
 if(typeof unit!=='string'||!Object.hasOwn(factors,unit))throw Error('Invalid project length unit');
 return unit;
}
export function projectUnit(){return current;}
export function setProjectUnit(unit){
 const prior=current;current=validateProjectUnit(unit);
 if(prior!==current&&typeof window!=='undefined')window.dispatchEvent(new Event('boxlab-project-unit-change'));
 return current;
}
export function sceneLength(value,unit=projectUnit()){
 const number=value/factors[validateProjectUnit(unit)];
 return Number.isFinite(number)&&!(number===0&&value!==0)?number:null;
}
export function displayLength(value,unit=projectUnit()){
 const number=value*factors[validateProjectUnit(unit)];
 return Number.isFinite(number)?number:null;
}
export function lengthUnitLabel(unit=projectUnit()){
 return validateProjectUnit(unit)==='model'?'model units':unit;
}

// Grid and incremental axis Move are explicit project preferences. All
// stored values are scene metres, independent of the display unit.
export const defaultProjectGrid=Object.freeze({step:.1,snap:false});
let grid=defaultProjectGrid;
export function validateProjectGrid(value){
 if(!value||typeof value!=='object'||Array.isArray(value)||Object.keys(value).length!==2||
    !Object.hasOwn(value,'step')||!Object.hasOwn(value,'snap')||
    typeof value.step!=='number'||!Number.isFinite(value.step)||value.step<.001||value.step>100||
    typeof value.snap!=='boolean')throw Error('Invalid project grid precision');
 return {step:value.step,snap:value.snap};
}
export function projectGrid(){return {...grid};}
export function setProjectGrid(value=defaultProjectGrid){
 const next=validateProjectGrid(value),changed=next.step!==grid.step||next.snap!==grid.snap;
 grid=next;
 if(changed&&typeof window!=='undefined')window.dispatchEvent(new Event('boxlab-project-grid-change'));
 return projectGrid();
}
export function snappedGridDelta(amount,setting=grid){
 if(!setting.snap||!Number.isFinite(amount))return null;
 const count=amount/setting.step;
 if(!Number.isFinite(count)||Math.abs(count)>Number.MAX_SAFE_INTEGER)return null;
 // Symmetric half-step handling for negative drags.
 const result=Math.sign(count)*Math.round(Math.abs(count))*setting.step;
 return Number.isFinite(result)?result||0:null;
}
if(typeof window!=='undefined')globalThis.__boxlabProjectGrid={
 get:projectGrid,set:setProjectGrid,snapAmount:snappedGridDelta,defaults:defaultProjectGrid
};
