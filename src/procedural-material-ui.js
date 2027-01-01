// MM1/MM2: private procedural draft controls, deliberately shared with the
// native material slots preview/validation. No scene changes or second painter.
import {PRESETS,defaultRecipe,validateRecipe} from './procedural-material-core.js?v=0.36.18.1515';
import {validateProceduralMetadata} from './procedural-material-recipe.js?v=0.36.18.1515';
import {PROCEDURAL_THUMBNAILS} from './procedural-material-thumbnails.js?v=0.36.18.1515';

const workerPath=new URL('./procedural-material-worker.js?v=0.36.18.1515',import.meta.url);
export function installProceduralMaterials({dialog,prepare,onOpen,onBusy,onPreview,onUse,onClose}){
 const panel=document.createElement('section');panel.hidden=true;panel.className='procedural-panel';
 panel.innerHTML=`<div class="proc-heading"><strong>Create Material</strong><button type="button" data-proc-back>Cancel recipe</button></div>
 <details data-proc-presets open><summary>Choose a procedural material</summary><div data-proc-grid></div></details>
 <div class="proc-heading"><strong data-proc-name></strong><button type="button" data-proc-reset>Reset</button></div>
 <div data-proc-parameters></div>
 <div class="proc-seed"><label>Seed <input type="number" min="0" max="999999" step="1" inputmode="numeric" data-proc-seed></label><button type="button" data-proc-random>Randomise</button></div>
 <label class="proc-height"><input type="checkbox" data-proc-height> Include height map · NOM only</label>
 <label class="proc-resolution">Bake resolution <select data-proc-resolution><option value="1024">1K · 1024px</option><option value="2048">2K · 2048px</option></select></label>
 <output data-proc-status role="status"></output>
 <div class="proc-footer"><button type="button" data-proc-use disabled>Generate full material</button></div>
 <small>Live 256px previews · offline. Generated maps remain editable in PBR slots. Save the full material and its recipe in My Materials before applying. Height is an export map, not displaced geometry.</small>`;
 dialog.querySelector('.pbr-preview').after(panel);
 const q=s=>panel.querySelector(s),grid=q('[data-proc-grid]'),controls=q('[data-proc-parameters]'),status=q('[data-proc-status]'),use=q('[data-proc-use]'),seed=q('[data-proc-seed]'),height=q('[data-proc-height]'),resolution=q('[data-proc-resolution]');
 const setters={},outputs={};
 let active=false,recipe=null,worker=null,timer=0,watchdog=0,seq=0,baking=false;
 function abort(){seq++;if(timer){clearTimeout(timer);timer=0;}if(watchdog){clearTimeout(watchdog);watchdog=0;}if(worker){worker.terminate();worker=null;}}
 function current(id){return active&&id===seq;}
 function syncControls(){
  for(const [key,input] of Object.entries(setters)){input.value=recipe[key];if(outputs[key])outputs[key].value=key==='scale'?String(recipe[key]):Math.round(recipe[key]*100)+'%';}
  seed.value=recipe.seed;height.checked=recipe.includeHeight;
  q('[data-proc-name]').textContent=PRESETS.find(p=>p.id===recipe.preset)?.label||recipe.preset;
  for(const button of grid.querySelectorAll('button')){const selected=button.dataset.procPreset===recipe.preset;button.setAttribute('aria-pressed',String(selected));button.classList.toggle('active',selected);}
 }
 function setBaking(value){
  baking=value;
  for(const el of panel.querySelectorAll('input,button,select'))if(el!==q('[data-proc-back]'))el.disabled=value;
  use.disabled=value;
 }
 function start(size,final){
  abort();const id=seq,snapshot=validateRecipe(recipe);
  if(final)setBaking(true);else use.disabled=true;
  status.textContent=final?'Generating '+size+'px map set…':'Updating live preview…';
  onBusy?.();
  try{
   const own=new Worker(workerPath,{type:'module'});worker=own;
   // A private worker is terminated on each new edit. Decode/validation may
   // finish later, but its generation token can never publish stale results.
   const fail=e=>{if(!current(id))return;abort();setBaking(false);use.disabled=false;status.textContent=(e?.message||e||'Material generation failed.')+' Previous material retained.';};
   own.onerror=e=>fail(e.message||'Material worker unavailable.');
   watchdog=setTimeout(()=>fail('Material generation timed out; try 1K.'),90000);
   own.onmessage=async event=>{
    if(!current(id))return;clearTimeout(watchdog);watchdog=0;own.terminate();worker=null;
    try{
     const result=event.data;if(!result?.ok)throw Error(result?.reason||'Material generation failed.');
     const expected=['color','normal','roughness','metalness',...(snapshot.includeHeight?['displacement']:[])];
     if(!result.maps||Object.keys(result.maps).length!==expected.length)throw Error('Generated map set is incomplete.');
     const total=expected.reduce((a,k)=>a+(result.maps[k]?.byteLength||0),0);
     if(total>24*1024*1024)throw Error('Generated maps exceed the material budget. Choose 1K or lower detail.');
     const maps={};
     for(const key of expected){
      if(!current(id))return;
      const data=result.maps[key] instanceof Uint8Array?result.maps[key]:new Uint8Array(result.maps[key]);
      maps[key]=await prepare(key,data,snapshot.preset+'-'+key+'.png');
      if(!current(id))return;
      if(maps[key].width!==size||maps[key].height!==size)throw Error('Generated map dimensions are incorrect.');
     }
     const label=PRESETS.find(p=>p.id===snapshot.preset)?.label||snapshot.preset;
     if(final){onUse(maps,{recipe:snapshot,resolution:size},label);close(true);}
     else{onPreview(maps,label);use.disabled=false;status.textContent='Preview ready · Generate to bake the complete '+resolution.value+'px material.';}
    }catch(e){fail(e);}
   };
   own.postMessage({recipe:snapshot,size});
  }catch(e){if(current(id)){setBaking(false);status.textContent=e.message||'Material worker unavailable.';}}
 }
 function changed(){
  if(!active||baking)return;
  abort();use.disabled=true;onBusy?.();status.textContent='Updating live preview…';
  timer=setTimeout(()=>{timer=0;start(256,false);},180);
 }
 function change(key,value){
  try{recipe=validateRecipe({...recipe,[key]:value});syncControls();changed();}
  catch(e){status.textContent=e.message;syncControls();}
 }
 for(const preset of PRESETS){
  const b=document.createElement('button'),img=document.createElement('img'),label=document.createElement('span');
  b.type='button';b.dataset.procPreset=preset.id;b.setAttribute('aria-pressed','false');img.alt='';img.src=PROCEDURAL_THUMBNAILS[preset.id]||'';label.textContent=preset.label;b.append(img,label);
  b.onclick=()=>{if(baking)return;recipe=defaultRecipe(preset.id);syncControls();q('[data-proc-presets]').open=false;changed();};grid.append(b);
 }
 for(const [key,label,min,max,step] of [['scale','Pattern scale',1,16,1],['detail','Detail',0,1,.05],['relief','Relief',0,1,.05],['roughness','Roughness',0,1,.05],['metalness','Metalness',0,1,.05]]){
  const row=document.createElement('label');row.className='proc-slider';const text=document.createElement('span'),input=document.createElement('input'),out=document.createElement('output');text.textContent=label;input.type='range';input.min=min;input.max=max;input.step=step;input.dataset.procParameter=key;input.setAttribute('aria-label',label);row.append(text,input,out);controls.append(row);setters[key]=input;outputs[key]=out;input.oninput=()=>change(key,Number(input.value));
 }
 for(const [key,label] of [['color','Base colour'],['accent','Accent colour']]){
  const row=document.createElement('label'),input=document.createElement('input');row.className='proc-color';row.textContent=label;input.type='color';input.dataset.procParameter=key;input.setAttribute('aria-label',label);row.append(input);controls.append(row);setters[key]=input;input.oninput=()=>change(key,input.value);
 }
 q('[data-proc-random]').onclick=()=>change('seed',Math.floor(Math.random()*1000000));seed.onchange=()=>change('seed',Number(seed.value));height.onchange=()=>change('includeHeight',height.checked);
 resolution.onchange=()=>{if(active&&!use.disabled)status.textContent='Preview ready · Generate to bake the complete '+resolution.value+'px material.';};
 q('[data-proc-reset]').onclick=()=>{recipe=defaultRecipe(recipe.preset);syncControls();changed();};
 q('[data-proc-back]').onclick=()=>close(false);use.onclick=()=>{if(active&&!baking&&!use.disabled)start(Number(resolution.value),true);};
 function open(metadata=null){
  if(active)return;
  const saved=metadata?validateProceduralMetadata(metadata):null;
  recipe=saved?saved.recipe:defaultRecipe(PRESETS[0].id);resolution.value=String(saved?.resolution||1024);
  active=true;panel.hidden=false;dialog.classList.add('pbr-procedural-open');q('[data-proc-presets]').open=!saved;setBaking(false);syncControls();onOpen?.();changed();
 }
 function close(accepted=false){
  if(!active)return;abort();active=false;baking=false;panel.hidden=true;dialog.classList.remove('pbr-procedural-open');onClose?.(accepted);
 }
 const css=document.createElement('style');css.textContent=`
 #boxlabMaterialSlots .procedural-panel{display:grid;gap:5px}
 #boxlabMaterialSlots .proc-heading{display:flex;align-items:center;justify-content:space-between;gap:4px}
 #boxlabMaterialSlots .proc-heading strong{font-size:13px}
 #boxlabMaterialSlots [data-proc-grid]{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:4px;margin:4px 0}
 #boxlabMaterialSlots [data-proc-grid] button{display:grid;justify-items:center;align-content:start;padding:3px;gap:3px;font-size:10px;line-height:1.15;text-align:center}
 #boxlabMaterialSlots [data-proc-grid] button.active{border-color:var(--object-dock-accent);outline:1px solid var(--object-dock-accent)}
 #boxlabMaterialSlots [data-proc-grid] img{width:100%;aspect-ratio:1;object-fit:cover;border-radius:4px;background:#26313e}
 #boxlabMaterialSlots [data-proc-grid] span{overflow-wrap:anywhere}
 #boxlabMaterialSlots [data-proc-parameters]{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:2px 6px}
 #boxlabMaterialSlots.pbr-procedural-open .pbr-preview canvas{width:92px;height:92px}
 #boxlabMaterialSlots .proc-slider{grid-column:1/-1;display:grid;align-items:center;grid-template-columns:70px minmax(0,1fr) 34px;gap:4px;min-height:34px}
 #boxlabMaterialSlots .proc-slider input{width:100%;min-width:0;accent-color:var(--object-dock-accent);touch-action:none}
 #boxlabMaterialSlots .proc-slider output{text-align:right;font-size:11px;font-variant-numeric:tabular-nums}
 #boxlabMaterialSlots .proc-color,#boxlabMaterialSlots .proc-height,#boxlabMaterialSlots .proc-resolution{display:flex;align-items:center;justify-content:space-between;gap:4px;min-height:34px}
 #boxlabMaterialSlots .proc-color input{width:44px;height:34px;padding:2px}
 #boxlabMaterialSlots .proc-seed{display:flex;align-items:center;gap:5px}
 #boxlabMaterialSlots .proc-seed label{flex:1;min-width:0;display:flex;align-items:center;gap:4px}
 #boxlabMaterialSlots .proc-seed input,#boxlabMaterialSlots .proc-resolution select{min-height:34px;min-width:0;background:#222b38;color:#eef1f7;border:1px solid #ffffff30;border-radius:6px;padding:4px}
 #boxlabMaterialSlots .proc-seed input{width:100%}
 #boxlabMaterialSlots [data-proc-status]{color:#c7dffa;overflow-wrap:anywhere;margin:3px 0}
 #boxlabMaterialSlots .proc-footer{position:sticky;bottom:-8px;padding:5px 0;background:var(--object-dock-bg);z-index:1}
 #boxlabMaterialSlots [data-proc-use]{width:100%;background:#265e83}
 #boxlabMaterialSlots [data-procedural-open]{width:100%;margin:2px 0 4px;background:#356a5b}
 #boxlabMaterialSlots.pbr-procedural-open :is([data-material-library],[data-my-materials],[data-procedural-open],.pbr-placement,.pbr-maps,.pbr-caption,.pbr-actions){display:none}
 #boxlabMaterialSlots:is(.pbr-library-open,.pbr-my-materials-open,.pbr-zone-review) [data-procedural-open]{display:none}
 `;document.head.append(css);
 return {open,close,get active(){return active;}};
}
