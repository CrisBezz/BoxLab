// MM4 private atlas treatment. Same PBR draft owner as procedural materials;
// smart masks are tied to this object's current UVs, not a generic tile recipe.
import {SMART_PRESETS,defaultSmartSettings,smartMaterialMinimumSize,smartMaterialReason,bakeSmartMaterial} from './smart-material-core.js?v=0.36.18.1516';

export function installSmartMaterials({dialog,prepare,onOpen,onBusy,onPreview,onUse,onClose,onError}){
 const launch=document.createElement('button');launch.type='button';launch.dataset.smartOpen='';launch.textContent='Smart Wear · surface masks';
 dialog.querySelector('[data-procedural-open]').after(launch);
 const panel=document.createElement('section');panel.hidden=true;panel.className='smart-panel';
 panel.innerHTML=`
 <div class="smart-heading"><strong>Smart Wear</strong><button type="button" data-smart-back>Cancel wear</button></div>
 <label class="smart-select">Surface mask <select data-smart-mode aria-label="Smart material surface mask"></select></label>
 <small data-smart-explain></small>
 <div data-smart-controls></div>
 <label class="smart-color">Wear colour <input type="color" data-smart-color aria-label="Wear colour"></label>
 <label class="smart-select">Bake resolution <select data-smart-resolution><option value="1024">1K</option><option value="2048">2K</option></select></label>
 <output data-smart-status role="status"></output>
 <div class="smart-footer"><button type="button" data-smart-use disabled>Bake wear maps</button></div>
 <small>Actual UV surface treatment, not repeating texture noise. Colour, roughness and metalness are baked into the UV atlas; normal, emissive and height maps stay unchanged. Opacity is resized only if needed to match the new atlas for GLB, with its strength retained. Apply to whole UV when ready. Save the original first if you want to reuse it. The result is a baked, object-specific material.</small>`;
 dialog.querySelector('.pbr-preview').after(panel);
 const q=s=>panel.querySelector(s),mode=q('[data-smart-mode]'),color=q('[data-smart-color]'),resolution=q('[data-smart-resolution]'),status=q('[data-smart-status]'),use=q('[data-smart-use]'),controls=q('[data-smart-controls]'),explain=q('[data-smart-explain]');
 const inputs={},outputs={};
 let active=false,settings=null,source=null,controller=null,timer=0,generation=0,baking=false,previewReady=false;
 const descriptions={
  edge:'Real convex polygon folds; worn edges fade by surface distance.',
  cavity:'Real concave polygon folds; grime collects inside creases.',
  ao:'Actual ray-traced object self-occlusion · 64px / 16 rays; not inter-object shadows.',
  dust:'Faces pointing toward local +Y receive dust; downward and vertical faces stay clear.'
 };
 function abort(){generation++;if(timer){clearTimeout(timer);timer=0;}controller?.abort();controller=null;}
 function busy(value){
  baking=value;for(const el of panel.querySelectorAll('input,button,select'))if(el!==q('[data-smart-back]'))el.disabled=value;
  if(!value){inputs.reach.disabled=settings?.mode==='dust';resolution.querySelector('option[value="1024"]').disabled=source&&smartMaterialMinimumSize(source.base)===2048;}
  use.disabled=value||!previewReady;
 }
 function sync(){
  mode.value=settings.mode;color.value=settings.color;explain.textContent=descriptions[settings.mode];
  inputs.reach.max=settings.mode==='ao'?.5:.15;inputs.reach.disabled=settings.mode==='dust'||baking;
  for(const [key,input] of Object.entries(inputs)){
   input.value=settings[key];
   outputs[key].value=Math.round(settings[key]*100)+'%';
  }
  inputs.reach.closest('label').hidden=settings.mode==='dust';
 }
 async function start(size,final){
  abort();const own=new AbortController(),id=generation,current=()=>active&&generation===id;controller=own;
  previewReady=false;busy(final);use.disabled=true;onBusy?.();
  status.textContent=final?'Baking UV maps…':'Reading actual surface…';
  try{
   const result=await bakeSmartMaterial({...source,size,settings:{...settings},prepare,signal:own.signal,
    progress:p=>{if(current())status.textContent=(final?'Baking UV maps · ':'Surface preview · ')+Math.round(p*100)+'%';}});
   if(!current())return;
   const label=SMART_PRESETS.find(p=>p.id===settings.mode)?.label||'Smart Wear';
   if(final){onUse(result.draft,label);close(true);}
   else{
    onPreview(result.draft,label);previewReady=true;busy(false);
    const {hit,coverage,missing}=result.mask;
    status.textContent=hit?'Preview ready · mask covers '+Math.round(hit/coverage*100)+'% of sampled surface.'+(missing?' Small charts resolve at full bake.':''):'Preview ready · no matching surface detected. Try another mask or reach.';
   }
  }catch(e){
   if(!current())return;
   previewReady=false;busy(false);status.textContent=(e.message||'Smart material unavailable.')+' Previous material retained. Change settings or Cancel.';
  }finally{if(current())controller=null;}
 }
 function changed(){
  if(!active||baking)return;abort();previewReady=false;use.disabled=true;onBusy?.();status.textContent='Updating surface preview…';
  timer=setTimeout(()=>{timer=0;start(256,false);},180);
 }
 for(const preset of SMART_PRESETS){const o=document.createElement('option');o.value=preset.id;o.textContent=preset.label;mode.append(o);}
 for(const [key,label,min,max,step] of [['strength','Strength',0,1,.05],['reach','Reach · size',.002,.15,.002],['roughness','Roughness',0,1,.05],['metalness','Metalness',0,1,.05]]){
  const row=document.createElement('label');row.className='smart-slider';const text=document.createElement('span'),input=document.createElement('input'),output=document.createElement('output');
  text.textContent=label;input.type='range';input.min=min;input.max=max;input.step=step;input.dataset.smartParameter=key;input.setAttribute('aria-label',label);row.append(text,input,output);controls.append(row);inputs[key]=input;outputs[key]=output;
  input.oninput=()=>{if(!active||baking)return;settings={...settings,[key]:Number(input.value)};sync();changed();};
 }
 mode.onchange=()=>{if(active&&!baking){settings=defaultSmartSettings(mode.value);sync();changed();}};
 color.oninput=()=>{if(active&&!baking){settings={...settings,color:color.value};changed();}};
 q('[data-smart-back]').onclick=()=>close(false);
 use.onclick=()=>{if(active&&!baking&&previewReady)start(Number(resolution.value),true);};
 launch.onclick=()=>{
  if(active)return;
  try{
   const next=onOpen?.();if(!next)return;
   const reason=smartMaterialReason(next.base);
   if(reason)throw Error(reason);
   source=next;settings=defaultSmartSettings();active=true;panel.hidden=false;dialog.classList.add('pbr-smart-open');
   resolution.value=String(smartMaterialMinimumSize(source.base));previewReady=false;busy(false);sync();changed();
  }catch(e){onError?.(e.message);}
 };
 function close(accepted=false){if(!active)return;abort();active=false;baking=false;source=null;panel.hidden=true;dialog.classList.remove('pbr-smart-open');onClose?.(accepted);}
 const css=document.createElement('style');css.textContent=`
 #boxlabMaterialSlots .smart-panel{display:grid;gap:5px}
 #boxlabMaterialSlots .smart-heading,#boxlabMaterialSlots .smart-select,#boxlabMaterialSlots .smart-color{display:flex;align-items:center;justify-content:space-between;gap:4px;min-height:34px}
 #boxlabMaterialSlots .smart-select select{min-width:0;max-width:68%;min-height:34px;padding:4px;background:#222b38;color:#eef1f7;border:1px solid #ffffff30;border-radius:6px}
 #boxlabMaterialSlots .smart-color input{width:44px;height:34px;padding:2px}
 #boxlabMaterialSlots .smart-slider{display:grid;grid-template-columns:76px minmax(0,1fr) 32px;gap:4px;align-items:center;min-height:34px}
 #boxlabMaterialSlots .smart-slider input{width:100%;min-width:0;touch-action:none;accent-color:var(--object-dock-accent)}
 #boxlabMaterialSlots .smart-slider output{font-variant-numeric:tabular-nums;text-align:right;font-size:11px}
 #boxlabMaterialSlots [data-smart-status]{color:#c7dffa;overflow-wrap:anywhere}
 #boxlabMaterialSlots .smart-footer{position:sticky;bottom:-8px;padding:5px 0;background:var(--object-dock-bg);z-index:1}
 #boxlabMaterialSlots [data-smart-use]{width:100%;background:#265e83}
 #boxlabMaterialSlots [data-smart-open]{width:100%;margin:2px 0 4px;background:#725a46}
 #boxlabMaterialSlots.pbr-smart-open .pbr-preview canvas{width:92px;height:92px}
 #boxlabMaterialSlots.pbr-smart-open :is([data-material-library],[data-my-materials],[data-procedural-open],[data-smart-open],[data-texture-set-open],.pbr-placement,.pbr-maps,.pbr-caption,.pbr-actions){display:none}
 #boxlabMaterialSlots:is(.pbr-library-open,.pbr-my-materials-open,.pbr-procedural-open,.pbr-zone-review,.pbr-texture-set-open) [data-smart-open]{display:none}
 `;document.head.append(css);
 return {launch,close,get active(){return active;}};
}
