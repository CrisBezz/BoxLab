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
