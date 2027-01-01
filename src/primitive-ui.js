import {editableArchitectureRecipe,validateArchitectureRecipe} from './architectural-recipe.js?v=0.36.18.1482';
import {projectUnit,sceneLength,displayLength,lengthUnitLabel} from './project-units.js?v=0.36.18.1478';
import {createNativeUVCandidate} from './imported-uv-edit.js?v=0.36.18.1502';
import './curve-profile-ui.js?v=0.36.18.1389';
import { makePrimitive,primitiveDensity,architectureControls,archFrameThicknessLimit } from './primitive-factory.js?v=0.36.18.1470';
import { makeTextObject } from './text-object-core.js?v=0.36.18.771';
import { placeToolSessionPanel } from './tool-session-panel-position.js?v=0.36.18.732';
import { createAddObjectPreview,createAddShapeCard } from './add-object-preview.js?v=0.36.18.1355';
import { fitAddObjectToUnitCube,scaleAddObject } from './add-object-fit.js?v=0.36.18.1350';

const addButton=document.querySelector('#outlinerAddBtn'),status=document.querySelector('#selectionStatus');
let menu=null,fontPromise=null,preview=null;
const manager=()=>globalThis.__boxlabObjectManager;
const label=type=>type.charAt(0).toUpperCase()+type.slice(1);
const node=(tag,text)=>{const n=document.createElement(tag);if(text)n.textContent=text;return n;};
function closeMenu(){preview?.dispose();preview=null;menu?.remove();menu=null;}
function fontData(){if(!fontPromise)fontPromise=fetch(new URL('./fonts/helvetiker_regular.typeface.json?v=0.36.18.771',import.meta.url)).then(r=>{if(!r.ok)throw new Error('Text font could not load; try again');return r.json();}).catch(e=>{fontPromise=null;throw e;});return fontPromise;}
function panel(title){closeMenu();const p=node('div');p.className='boxlab-primitive-menu';p.id='primitiveAddPanel';Object.assign(p.style,{zIndex:'2000',padding:'10px',border:'1px solid #ffffff29',borderRadius:'12px',background:'rgba(24,27,33,.98)',boxShadow:'0 14px 36px #0006'});p.append(node('strong',title));menu=p;return p;}
function button(parent,text,fn){const b=node('button',text);b.type='button';b.addEventListener('click',e=>{e.preventDefault();e.stopPropagation();fn();});parent.append(b);return b;}
function activeArchitecture(){
 const m=manager(),object=m?.activeObject?.();
 if(!object||document.querySelector('#selectionModes button.active')?.dataset?.mode!=='object'||globalThis.__boxlabObjectSelection?.multi||
 globalThis.__boxlabToolSession?.current?.()||globalThis.__boxlabRetopo?.active||globalThis.__boxlabUVWorkspace?.active||globalThis.__boxlabViewportPaint?.active||globalThis.__boxlabMeshHealth?.active||globalThis.__boxlabActiveGizmoDrag||globalThis.__boxlabMainDirectTool?.ownsModellingGesture?.()||globalThis.__boxlabFaceDirect?.active?.()||globalThis.__boxlabVertexTweak?.active)return null;
 m.saveActive?.();
 if(m.objects.some(o=>o.id!==object.id&&(o.retopoReferenceId===object.id||o.booleanRecipe?.aId===object.id||o.booleanRecipe?.bId===object.id)))return null;
 if(globalThis.__boxlabSelectionSetPolish?.exportQuick?.().some(e=>e.objectId===object.id)||
 globalThis.__boxlabUVTools?.exportSeamGuides?.(m.objects).some(e=>e.objectId===object.id))return null;
 const recipe=editableArchitectureRecipe(object);
 return recipe?{object,recipe}:null;
}
function showSettings(type,gallery,edit=null){
 const dimensions=Object.hasOwn(architectureControls,type)?architectureControls[type]:null;
 // Freeze the unit context while this private preview is open. Sliders and the
 // primitive factory continue to use their original canonical scene lengths.
 const unit=projectUnit(),physical=unit!=='model';
 const shownLength=value=>physical?String(Number(displayLength(Number(value),unit).toFixed(4))):String(value);
 const text=type==='text',spec=text?{x:4,y:1,minX:1,minY:1,xLabel:'X · Curve detail',yLabel:'Y · Depth bands'}:primitiveDensity[type],p=panel((edit?'Edit ':'Add ')+label(type));
 const body=node('div');body.style.display='grid';body.style.gap='8px';p.append(body);const inputs={},editors=new Map(),errors=new Map();let fieldHost=body;
 p.dataset.addParams='true';
 button(p,'‹ Back to shapes',()=>buildMenu(gallery)).dataset.addAction='back';
 function syncExact(name){
  const entry=editors.get(name);
  if(entry){
   const value=entry.length?shownLength(inputs[name].value):inputs[name].value;
   if(!errors.has(name))entry.input.value=value;
   if(entry.length&&physical)inputs[name].setAttribute('aria-valuetext',value+' '+unit);
  }
 }
 function exactError(name,message=''){
  const entry=editors.get(name);
  if(message)errors.set(name,message);else errors.delete(name);
  entry.input.setAttribute('aria-invalid',String(!!message));
  feedback.textContent=errors.values().next().value??'';
 }
 function field(name,title,kind,value,min,max,{step=1,whole=false,length=false}={}){
  const ranged=kind==='range',row=node(ranged?'div':'label'),caption=node('span',title),input=node('input');
  input.type=kind;input.dataset.addSetting=name;input.setAttribute('aria-label',title);
  if(min!==undefined)input.min=String(min);if(max!==undefined)input.max=String(max);
  if(ranged)input.step=String(step);
  input.value=String(value);
  Object.assign(row.style,{display:'grid',gridTemplateColumns:'minmax(90px,1fr) minmax(90px,2fr) auto',gap:'8px',alignItems:'center'});
  row.append(caption,input);fieldHost.append(row);inputs[name]=input;
  if(!ranged){input.addEventListener('input',update);return input;}
  const exact=node('input');exact.type='text';exact.inputMode=whole?'numeric':'decimal';exact.enterKeyHint='done';
  exact.autocomplete='off';exact.spellcheck=false;exact.maxLength=12;exact.dataset.addExact=name;
  exact.setAttribute('aria-label',title+' exact value');exact.title='Tap to type an exact value';
  Object.assign(exact.style,{width:'68px',padding:'4px',boxSizing:'border-box',textAlign:'right',fontSize:'16px',minHeight:'32px'});
  row.append(exact);editors.set(name,{input:exact,step,length});syncExact(name);
  function settle(){
   if(menu!==p)return false;
   const raw=exact.value.trim().replace(',','.'),typed=Number(raw),n=length&&physical?sceneLength(typed,unit):typed,lo=Number(input.min),hi=Number(input.max);
   const number=/^(?:\d+(?:\.\d{0,4})?|\.\d{1,4})$/.test(raw);
   const aligned=!whole||(Number.isInteger(n)&&(n-lo)%step===0);
   if(!number||n===null||n<lo||n>hi||!aligned){
    const rule=whole?(step===1?'a whole number':'an even number'):'a number (up to 4 decimal places)';
    exactError(name,`${title}: enter ${rule} from ${length?shownLength(lo):lo} to ${length?shownLength(hi):hi}.`);
    apply.disabled=true;return false;
   }
   if(String(n)===input.value&&!errors.has(name)){syncExact(name);return true;}
   exactError(name);input.step='any';input.value=String(n);syncExact(name);update();return true;
  }
  exact.addEventListener('focus',()=>exact.select());
  exact.addEventListener('blur',settle);
  exact.addEventListener('keydown',e=>{
   if(e.key==='Escape'){
    e.preventDefault();e.stopPropagation();exactError(name);syncExact(name);update();exact.blur?.();
   }else if(e.key==='Enter'){
    e.preventDefault();e.stopPropagation();if(settle())exact.blur?.();
   }
  });
  input.addEventListener('input',()=>{
   if(input.step==='any'){
    const lo=Number(input.min),current=Number(input.value);
    input.step=String(step);input.value=String(Number((lo+Math.round((current-lo)/step)*step).toFixed(8)));
   }
   exactError(name);syncExact(name);update();
  });
  return input;
 }
 function setRanges(values){
  for(const [name,value] of Object.entries(values)){
   const entry=editors.get(name);if(!entry)continue;
   const input=inputs[name];input.step=String(entry.step);input.value=String(value);
   exactError(name);syncExact(name);
  }
  update();
 }
 const uvProjection={cube:'box',plane:'xz',cylinder:'cylinder',cone:'cylinder',sphere:'sphere',torus:'torus',frustum:'cylinder',capsule:'cylinder'}[type];
 let withUV=null;
 if(uvProjection){const row=node('label'),input=node('input');input.type='checkbox';input.checked=true;input.dataset.addSetting='uv';input.setAttribute('aria-label','Generate UVs');row.append(input,node('span','Generate UVs · ready to paint'));body.append(row);withUV=input;input.addEventListener('change',update);}
 else body.append(node('small',(dimensions||type==='tube')?'Add without UVs, then unwrap in Materials mode.':'Automatic UVs unavailable for this shape; add without UVs.'));
 let word,thickness,data=null,infill=null,previewHost=body;
 if(dimensions){
  const pair=node('div'),form=node('div');previewHost=node('div');
  Object.assign(pair.style,{display:'flex',flexWrap:'wrap',gap:'10px',width:'min(530px, calc(100vw - 120px))'});
  Object.assign(form.style,{display:'grid',gap:'6px',flex:'1 1 240px',minWidth:'0',alignContent:'start'});
  Object.assign(previewHost.style,{display:'grid',gap:'5px',flex:'1 1 240px',minWidth:'0'});
  pair.append(form,previewHost);body.append(pair);fieldHost=form;
  for(const {id,label,value,min,max,step,length} of dimensions){
   const title=length&&physical?label.replace('(units)',`(${unit})`):label;
   const input=field(id,title,'range',value,min,max,{step,whole:id==='steps'||id==='segments',length});
   if(edit){input.step='any';input.value=String(edit.recipe.params[id]);syncExact(id);}
   Object.assign(input.parentElement.style,{gridTemplateColumns:'minmax(82px,1fr) minmax(55px,1.5fr) auto'});
   input.style.width='100%';
  }
  if(type==='frame'){
   const row=node('label');infill=node('input');infill.type='checkbox';infill.dataset.addSetting='infill';infill.checked=!!edit?.recipe.params.infill;
   infill.setAttribute('aria-label','Add infill panel');row.append(infill,node('span','Add infill panel'));form.append(row);
   infill.addEventListener('change',update);
  }
  fieldHost=body;
 }
 if(!dimensions){
  if(text){word=field('text','Text','text','Text');word.maxLength=64;word.autocomplete='off';word.spellcheck=false;thickness=field('thickness','Relative thickness','number',.2,.01,100);thickness.step='.01';}
  field('x',spec.xLabel,'range',spec.x,spec.minX,text?16:32,{whole:true});field('y',spec.yLabel,'range',spec.y,spec.minY,32,{whole:true});
  const presets=node('div');Object.assign(presets.style,{display:'grid',gridTemplateColumns:'repeat(3,1fr)',gap:'6px'});body.append(presets);for(const [i,name] of ['Low','Medium','High'].entries())button(presets,name,()=>{setRanges({x:text?[2,4,8][i]:['cube','plane'].includes(type)?[1,2,4][i]:[8,12,16][i],y:spec.levels?.[i]??(text||['cylinder','cone'].includes(type)?1:['cube','plane'].includes(type)?[1,2,4][i]:[4,6,8][i])});});
  if(spec.parameter){const {label,value,min,max}=spec.parameter;field('shape',label,'range',value,min,max,{step:5});}
  if(!text){
   const detail=node('details'),rows=node('div');detail.append(node('summary','Proportions'),rows);body.append(detail);
   Object.assign(rows.style,{display:'grid',gap:'5px',marginTop:'6px'});fieldHost=rows;
   for(const [axis,title] of [['x','Width'],['y','Height'],['z','Depth']]){
    if(type==='plane'&&axis==='y')continue;
    field('size-'+axis,title+' (%)','range',100,25,300,{step:5});
   }
   field('size-all','Scale all (%)','range',100,25,300,{step:5});
   button(rows,'Reset proportions',()=>setRanges({'size-x':100,'size-y':100,'size-z':100,'size-all':100}));
   fieldHost=body;
  }
 }
 preview=createAddObjectPreview(previewHost,{controls:true});
 p.append(node('small',dimensions?(physical?`Final mesh dimensions in ${lengthUnitLabel(unit)} · 1 scene unit = 1 metre.`:'Dimensions are the final mesh size.'):text?'Fits within 1 × 1 × 1 · proportions preserved':'Starts at unit size · proportions scale the live preview'));
 const count=node('small');count.setAttribute('role','status');
 const feedback=node('small');feedback.dataset.addExactFeedback='';feedback.setAttribute('aria-live','polite');feedback.style.color='#ffd493';
 p.append(count,feedback);
 const apply=button(p,'Apply',()=>{
   if(errors.size)return;
   let mesh,uv;try{mesh=build();uv=withUV?.checked?createNativeUVCandidate(mesh,uvProjection):null;reshape(mesh);}catch(e){count.textContent=e.message;return;}
   const m=manager(),h=globalThis.__boxlabObjectHistory; m?.saveActive?.();
   const current=edit?activeArchitecture():null;
   if(edit&&(!current||current.object!==edit.object||JSON.stringify(current.recipe)!==JSON.stringify(edit.recipe))){count.textContent='Original Base was changed; edit cancelled. Close this preview.';apply.disabled=true;return;}
   const before=h?.capture?.();if(!m?.addMesh||!before){count.textContent='Object creation is not ready; try again';return;}
   const recipe=dimensions?validateArchitectureRecipe({version:1,type,params:{...Object.fromEntries(dimensions.map(({id})=>[id,Number(inputs[id].value)])),...(type==='frame'?{infill:!!infill.checked}:{})}}):null;
   let created;
   if(edit){
    if(JSON.stringify(recipe)===JSON.stringify(edit.recipe)){closeMenu();return;}
    if(!m.replaceActiveMesh(mesh)){count.textContent='Object could not be changed';return;}
    created=edit.object;
   }else created=m.addMesh(mesh,text?word.value.trim():label(type),{enterObjectMode:true,...(uv?{glbPassthrough:uv,settings:{mirror:{x:false,y:false,z:false},subd:false,subdLevel:1,cage:true}}:{})});
   if(!created){count.textContent='Object could not be created';return;}
   if(recipe)created.architectureRecipe=recipe;
   globalThis.__boxlabObjectSelection?.single?.(created.id);h.checkpointSnapshot(before,edit?before.objects.find(o=>o.id===before.activeId)?.mesh:undefined);
   if(status)status.textContent=`${text?'Text':label(type)} ${edit?'updated':'added'} • ${mesh.faces.length} faces${uv?' • UVs ready':''}`;closeMenu();
 });apply.dataset.addAction='apply';
 button(p,'Cancel',closeMenu).dataset.addAction='cancel';
 function build(){
  if(dimensions){
   if(type==='frame'){
    const t=inputs.thickness,limit=archFrameThicknessLimit(Number(inputs.width.value),Number(inputs.height.value));
    const prior=Number(t.value);
    t.step='any';t.max=String(limit);t.value=String(Math.min(prior,limit));
    syncExact('thickness');
   }
   return makePrimitive(type,{...Object.fromEntries(dimensions.map(({id})=>[id,inputs[id].value])),infill:!!infill?.checked});
  }
  if(text){if(!data)throw new Error('Loading text font…');return fitAddObjectToUnitCube(makeTextObject(data,word.value,{thickness:thickness.value,x:inputs.x.value,y:inputs.y.value}));}return fitAddObjectToUnitCube(makePrimitive(type,{x:inputs.x.value,y:inputs.y.value,shape:inputs.shape?.value}));}
 function reshape(mesh){
  if(text||dimensions)return mesh;
  const overall=Number(inputs['size-all'].value)/100;
  scaleAddObject(mesh,['x','y','z'].map(k=>Number(inputs['size-'+k]?.value??100)/100));
  return scaleAddObject(mesh,[overall,overall,overall]);
 }
 function sizeLabel(mesh){
  if(text)return '';
  const lo=[Infinity,Infinity,Infinity],hi=[-Infinity,-Infinity,-Infinity];
  for(const v of mesh.vertices)['x','y','z'].forEach((k,i)=>{lo[i]=Math.min(lo[i],v[k]);hi[i]=Math.max(hi[i],v[k]);});
  return ' · '+hi.map((x,i)=>{const span=x-lo[i];return physical?shownLength(span):Number(span.toFixed(dimensions?4:3));}).join(' × ')+' '+(physical?unit:'units');
 }
 function update(){try{const mesh=reshape(build());preview?.setMesh(mesh);count.textContent=`${mesh.faces.length} faces · ${mesh.vertices.length} vertices`+sizeLabel(mesh);apply.disabled=errors.size>0;}catch(e){preview?.setMesh(null);count.textContent=e.message;apply.disabled=true;}}
 document.querySelector('#viewportWrap').append(p);placeToolSessionPanel(p);update();
 if(text){word.focus();word.select();fontData().then(font=>{if(menu!==p)return;data=font;update();}).catch(e=>{if(menu===p)count.textContent=e.message;});}
}
const cardColors={cube:'#ffd29a',plane:'#8ee7b6',cylinder:'#9de4ff',cone:'#fac4df',sphere:'#c6bcff',torus:'#ffc476',text:'#e4dfff',tube:'#79e8e0',frustum:'#ffe792',capsule:'#d3ed9a',wedge:'#ffc593',stairs:'#b4d9ff',arch:'#f0b8ff',frame:'#95f0d4'};
function shapeButton(grid,type,title,action,mesh=null){
 const b=button(grid,title,action);
 Object.assign(b.style,{minHeight:'88px',padding:'4px',fontWeight:'650',lineHeight:'1.25',background:'#223042'});
 b.append(createAddShapeCard(mesh,{outline:cardColors[type]}));return b;
}
function buildMenu({scrollTop=0}={}){
 const p=panel('Add'),grid=node('div');
 const components=button(p,'My Components…',()=>{
  const gallery=globalThis.__boxlabComponentLibrary;
  if(gallery?.openGallery){closeMenu();gallery.openGallery();}
  else if(status)status.textContent='My Components is not ready yet; open File → My Components.';
 });
 components.dataset.specialObject='my-components';
 components.title='Open your local reusable assets (also in File)';
 Object.assign(components.style,{marginTop:'8px',minHeight:'44px'});
 Object.assign(grid.style,{display:'grid',gridTemplateColumns:'repeat(3,minmax(0,1fr))',gap:'6px',margin:'8px 0'});
 for(const type of ['cube','plane','cylinder','sphere','cone','torus','tube','frustum','capsule','wedge','stairs','arch','frame','text']){
  const mesh=type==='text'?null:makePrimitive(type,primitiveDensity[type]);
  shapeButton(grid,type,label(type),()=>showSettings(type,{scrollTop:p.scrollTop}),mesh).dataset.primitive=type;
 }
 p.append(grid);
 button(p,'Curve',()=>{closeMenu();globalThis.__boxlabCurveProfile?.open?.();}).dataset.specialObject='curve-profile';
 button(p,'Balloon',()=>{closeMenu();globalThis.__boxlabCurveProfile?.open?.(false,true);}).dataset.specialObject='balloon';
 const active=manager()?.objects.find(o=>o.id===manager()?.activeId);
 if(active?.architectureRecipe){
  const edit=activeArchitecture(),b=button(p,'Edit '+label(active.architectureRecipe.type)+' parameters',()=>{const current=activeArchitecture();if(current)showSettings(current.recipe.type,{scrollTop:p.scrollTop},current);});
  b.dataset.specialObject='edit-architecture';b.disabled=!edit;
  if(!edit)p.append(node('small','Parameters unavailable for changed, moved, mapped, painted or evaluated meshes, or saved selections/guides/dependencies.'));
 }
 if(globalThis.__boxlabCurveProfile?.eligible?.())button(p,active?.curveProfile?.output==='balloon'?'Edit Balloon':'Edit Curve',()=>{closeMenu();globalThis.__boxlabCurveProfile.open(true);}).dataset.specialObject='edit-curve';
 button(p,'Revolve Profile',()=>{window.dispatchEvent(new CustomEvent('boxlab-add-revolve-profile'));closeMenu();}).dataset.specialObject='revolve-profile';
 button(p,'Live Nomad primitive',()=>{closeMenu();globalThis.__boxlabNativeNomad?.open('primitive');}).dataset.specialObject='live-nomad';
 button(p,'Sweep',()=>{window.dispatchEvent(new CustomEvent('boxlab-add-sweep-path'));closeMenu();}).dataset.specialObject='sweep-path';
 Object.assign(p.style,{position:'fixed',boxSizing:'border-box',width:'min(370px, calc(100vw - 16px))',maxHeight:'calc(100% - 16px)',overflowY:'auto',overscrollBehaviorY:'contain'});document.body.append(p);
 function placeGallery(){
  if(menu!==p)return;
  const r=addButton.getBoundingClientRect(),w=p.offsetWidth||250,h=p.offsetHeight||0;
  p.style.left=`${Math.max(8,Math.min(window.innerWidth-w-8,r.left))}px`;
  p.style.top=`${Math.max(8,Math.min(window.innerHeight-h-8,r.bottom+6))}px`;
 }
 placeGallery();p.scrollTop=scrollTop;
}
addButton?.addEventListener('click',e=>{e.preventDefault();e.stopImmediatePropagation();if(menu)closeMenu();else buildMenu();},true);
if(addButton)addButton.textContent='+ Add';
document.addEventListener('pointerdown',e=>{if(menu&&!menu.contains(e.target)&&e.target!==addButton)closeMenu();},true);
let lastWidth=window.innerWidth;
window.addEventListener('resize',()=>{
 const widthChanged=lastWidth!==window.innerWidth;lastWidth=window.innerWidth;
 if(widthChanged||!menu?.dataset.addParams)closeMenu();
});
document.addEventListener('keydown',e=>{if(e.key==='Escape')closeMenu();});
