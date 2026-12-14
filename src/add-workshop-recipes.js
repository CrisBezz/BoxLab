// Named starting points for the ordinary Add factory, not a second mesh owner.
export const addWorkshopRecipes=Object.freeze([
 {id:'deck-tile',label:'Deck tile',type:'plane',x:6,y:6,axes:[1.8,1,1.3]},
 {id:'timber-slat',label:'Timber slat',type:'cube',x:4,y:1,axes:[2.2,.25,.35]},
 {id:'column',label:'Column',type:'cylinder',x:16,y:5,axes:[.55,2.45,.55]},
 {id:'roof-finial',label:'Roof finial',type:'cone',x:8,y:4,axes:[.75,1.6,.75]},
 {id:'oval-pendant',label:'Oval pendant',type:'sphere',x:14,y:8,axes:[.9,1.65,.6]},
 {id:'collar',label:'Collar',type:'torus',x:24,y:8,axes:[1.3,.35,1.3]}
].map(r=>Object.freeze({...r,axes:Object.freeze(r.axes)})));
