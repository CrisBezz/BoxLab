const wrap=document.querySelector('#viewportWrap');
const tabs=[['lights','Lights'],['materials','Materials'],['raytracer','Ray Tracer'],['camera','Camera']];
const environments=[['studio','Studio Cyclorama'],['golden','Golden Hour'],['loft','Daylight Loft'],['cornell','Cornell Bounce'],['obsidian','Obsidian Void']];
const rigs=[['three-point','Three-Point Studio'],['golden-hour','Golden Hour'],['chiaroscuro','Chiaroscuro'],['product-softbox','Product Softbox'],['cornell-gi','Cornell Bounce']];
let active=false,ready=false,wasReady=false,collapsed=false,presetsOpen=false,tab='lights',state=null,selectedLight='',selectedMaterial='';
let dock=null,lightingStatus='';
let outputSize='1024x1024',outputStatus='',outputRunning=false,outputAvailable=false;
const outputSizes=[['256x256','256 × 256 · draft'],['384x256','384 × 256 · draft wide'],['512x512','512 × 512 · square'],['1024x1024','1024 × 1024 · square'],['1280x720','1280 × 720 · wide'],['720x1280','720 × 1280 · portrait'],['1920x1080','1920 × 1080 · HD wide'],['1080x1920','1080 × 1920 · HD portrait']];

function emit(action){document.dispatchEvent(new CustomEvent('boxlab-helios-dock-action',{detail:action}));}
function field(label,group,key,min,max,step,value,suffix=''){
  const display=key==='emissiveOpacity'||key==='surfaceOpacity'?`${Math.round(Number(value)*100)}%`:`${Number(value).toFixed(step<1?2:0)}${suffix}`;
  return `<label class="helios-field"><span>${label}<output>${display}</output></span><input type="range" data-group="${group}" data-key="${key}" min="${min}" max="${max}" step="${step}" value="${value}" aria-label="${label}"/></label>`;
}
function button(label,attrs='',selected=false){return `<button type="button" class="helios-choice${selected?' is-selected':''}" ${attrs}>${label}</button>`;}
function makeDock(){
  if(dock||!wrap)return;
  dock=document.createElement('section');dock.id='boxlabHeliosDock';dock.className='helios-dock';dock.hidden=true;dock.setAttribute('aria-label','Helios render controls');
  dock.innerHTML='<div class="helios-dock-header"><button type="button" class="helios-dock-toggle" aria-expanded="true"><span class="helios-chevron">⌄</span><span>Ray Trace</span><span class="helios-status">Loading…</span></button><button type="button" class="helios-choice helios-return-studio" data-do="return-studio" title="Return to Studio modelling view (stops any current trace)" aria-label="Return to Studio modelling view">Studio ↩</button></div><div class="helios-dock-panel"><nav class="helios-tabs" role="tablist" aria-label="Helios controls"></nav><div class="helios-panel-body"></div></div><input class="helios-map-file" type="file" accept="image/*" aria-label="Choose a material map"/><input class="helios-lighting-file" type="file" hidden aria-label="Open BoxLab lighting file"/><input class="helios-render-file" type="file" hidden aria-label="Open BoxLab render setup"/>';
  wrap.append(dock);
  dock.addEventListener('pointerdown',event=>event.stopPropagation());
  dock.addEventListener('touchstart',event=>event.stopPropagation(),{passive:true});
  dock.querySelector('.helios-dock-toggle').addEventListener('click',()=>{collapsed=!collapsed;syncVisibility();});
  dock.addEventListener('click',onClick);
  dock.addEventListener('input',onInput);
  dock.addEventListener('change',onChange);
  drawTabs();
}
function syncVisibility(){
  if(!dock)return;
  dock.hidden=!active;
  dock.classList.toggle('is-collapsed',collapsed);
  const toggle=dock.querySelector('.helios-dock-toggle');
  toggle.setAttribute('aria-expanded',String(!collapsed));
  dock.querySelector('.helios-chevron').textContent=collapsed?'⌄':'⌃';
  dock.querySelector('.helios-status').textContent=ready?'Helios ready':'Preparing trace…';
}
function drawTabs(){
  if(!dock)return;
  dock.querySelector('.helios-tabs').innerHTML=tabs.map(([id,label])=>`<button type="button" role="tab" aria-selected="${tab===id}" class="helios-tab${tab===id?' is-active':''}" data-tab="${id}">${label}</button>`).join('');
  drawPanel();
}
function drawPanel(){
  if(!dock)return;
  const body=dock.querySelector('.helios-panel-body');
  body.style.maxHeight=tab==='materials'&&presetsOpen?'min(60dvh, 440px)':'';
  if(!state||!ready){body.innerHTML=`<p class="helios-note">${state?'The current model changed; Helios is rebuilding the trace controls…':'Helios is preparing the current BoxLab model…'}</p>`;return;}
  if(outputRunning)body.innerHTML=drawOutputProgress();
  else if(tab==='lights')body.innerHTML=drawLights();
  else if(tab==='materials')body.innerHTML=drawMaterials();
  else if(tab==='raytracer')body.innerHTML=drawRaytracer();
  else body.innerHTML=drawCamera();
}
function syncPanelValues(){
  if(!state||!dock)return;
  const selected=tab==='lights'?state.lights.find(item=>item.id===selectedLight):state.materials.find(item=>item.id===selectedMaterial);
  for(const input of dock.querySelectorAll('[data-group][data-key]')){
    const group=input.dataset.group,key=input.dataset.key;
    const source=group==='light'?selected:group==='material'?selected:group==='camera'?{fov:state.cameraFov}:state.settings;
    if(!source||!(key in source))continue;
    const value=source[key];
    if(input.type==='checkbox')input.checked=Boolean(value);else if(document.activeElement!==input)input.value=String(value);
    if(input.type==='range'){
      const output=input.closest('.helios-field')?.querySelector('output');
      if(output&&document.activeElement!==input)output.textContent=formatValue(key,value);
    }
  }
  for(const buttonNode of dock.querySelectorAll('[data-do="environment"]'))buttonNode.classList.toggle('is-selected',buttonNode.dataset.id===state.settings.environment);
  const material=state.materials.find(item=>item.id===selectedMaterial);
  if(material?.mapPreviews)for(const preview of dock.querySelectorAll('[data-map-preview]')){
    const source=material.mapPreviews[preview.dataset.mapPreview];
    if(source&&preview.src!==source)preview.src=source;
  }
  const note=dock.querySelector('.helios-sample-note');
  if(note)note.textContent=`${state.samples} samples accumulated at ${state.resolution[0]} × ${state.resolution[1]}.`;
  const capture=dock.querySelector('[data-do="render-output"]');
  if(capture){const complete=state.samples>=(state.settings.maxSamples||128);capture.disabled=!complete;capture.title=complete?'Download the clean render without interface controls':'Wait for the selected sample target';}
}
function formatValue(key,value){
  if(key==='emissiveOpacity'||key==='surfaceOpacity')return `${Math.round(Number(value)*100)}%`;
  const digits=['roughness','metalness','transmission','ior','clearcoat','emissiveIntensity','exposure','envIntensity','uvScaleX','uvScaleY','uvOffsetX','uvOffsetY','normalStrength'].includes(key)?2:0;
  const suffix={intensity:' lm',kelvin:' K',azimuth:'°',elevation:'°',radius:' m',exposure:' EV',uvScaleX:'×',uvScaleY:'×',uvRotation:'°'}[key]||'';
  return `${Number(value).toFixed(digits)}${suffix}`;
}
function drawLights(){
  const current=state.lights.find(light=>light.id===selectedLight)||state.lights[0];
  if(!current)return '<p class="helios-note">No Helios lights are available.</p>';
  selectedLight=current.id;
  const temperature=current.useKelvin?field('Kelvin temperature','light','kelvin',2000,9500,100,current.kelvin,' K'):`<label class="helios-colour"><span>Light colour</span><input type="color" data-group="light" data-key="color" value="${current.color}" aria-label="Light colour"/></label>`;
  return `<div class="helios-stack"><div class="helios-scroll-row">${state.lights.map(light=>button(`${light.enabled?'●':'○'} ${light.name}`,`data-do="select-light" data-id="${light.id}"`,light.id===current.id)).join('')}<button type="button" class="helios-choice" data-do="toggle-light">${current.enabled?'Enabled':'Muted'}</button></div><div class="helios-settings-heading"><span>Light properties</span><button type="button" class="helios-reset" data-do="reset-light" title="Reset ${escapeText(current.name)} to default" aria-label="Reset ${escapeText(current.name)} to default"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 11a8 8 0 0 0-14.9-3M4 4v4h4M4 13a8 8 0 0 0 14.9 3M20 20v-4h-4"/></svg></button></div><div class="helios-grid">${field('Intensity','light','intensity',0,60,1,current.intensity,' lm')}${temperature}${field('Azimuth','light','azimuth',-180,180,1,current.azimuth,'°')}${field('Elevation','light','elevation',6,85,1,current.elevation,'°')}${field('Softbox radius','light','radius',0.05,1.6,0.05,current.radius,' m')}<label class="helios-toggle"><input type="checkbox" data-group="light" data-key="useKelvin" ${current.useKelvin?'checked':''}/> Use Kelvin temperature</label></div><div class="helios-scroll-row helios-presets"><span class="helios-row-label">Lighting rigs</span>${rigs.map(([id,label])=>button(label,`data-do="lighting-rig" data-id="${id}"`)).join('')}</div><div class="helios-settings-heading">Reusable lighting</div><div class="helios-grid">${button('Save lighting','data-do="save-lighting"')}${button('Open lighting','data-do="open-lighting"')}</div><p class="helios-note">Four lights and trace settings only. No camera, model or materials.</p><div class="helios-settings-heading">Full render setup</div><div class="helios-grid">${button('Save render setup','data-do="save-render-setup"')}${button('Open render setup','data-do="open-render-setup"')}</div><p class="helios-note">Camera, lights, trace and material factors for the matching BoxLab model. Source maps stay with the model; temporary map uploads are not portable.</p><p class="helios-note" role="status" data-lighting-status>${escapeText(lightingStatus)}</p></div>`;
}
function drawMaterials(){
  const current=state.materials.find(material=>material.id===selectedMaterial)||state.materials[0];
  if(!current)return '<p class="helios-note">No material slots were found in the current BoxLab scene.</p>';
  selectedMaterial=current.id;
  const customMaps=current.hasCustomAlbedo||current.hasCustomNormal||current.hasCustomRoughness||current.hasCustomMetalness||current.hasCustomEmissive||current.hasCustomOpacity;
  const maps=[['albedo','Albedo / Color',current.hasCustomAlbedo],['normal','Normal',current.hasCustomNormal],['roughness','Roughness',current.hasCustomRoughness],['metalness','Metalness',current.hasCustomMetalness],['emissive','Emissive',current.hasCustomEmissive],['opacity','Opacity',current.hasCustomOpacity],['displacement','Height / displacement',!!current.displacementPreview]];
  const mapCards=maps.map(([slot,label,custom])=>{
    const scalar=['metalness','emissive','opacity','displacement'].includes(slot)&&!custom;
    const amount=Math.max(0,Math.min(slot==='emissive'?4:1,Number(slot==='opacity'?current.surfaceOpacity??1:slot==='metalness'?current.metalness:slot==='emissive'?current.emissiveIntensity:0)||0));
    const level=Math.round(Math.min(1,amount)*255);
    const preview=scalar
      ? `<div class="helios-map-preview helios-map-preview-constant" role="img" aria-label="${label} scalar ${amount.toFixed(2)}" style="background:rgb(${level},${level},${level})"></div>`
      : `<img class="helios-map-preview" data-map-preview="${slot}" src="${current.mapPreviews?.[slot]||''}" alt="${label} map preview"/>`;
    const source=slot==='displacement'?(custom?current.displacementTriangles.toLocaleString()+' render triangles':'No height map'):custom?'Imported / active map':scalar?`Constant ${amount.toFixed(2)}`:'Active map';
    return `<article class="helios-map-card">${preview}<div class="helios-map-info"><strong>${label}</strong><span>${source}</span>${slot==='displacement'?'<small>Edit Height in Materials</small>':'<button type="button" class="helios-choice" data-do="upload-map" data-slot="'+slot+'">Change map</button>'}</div></article>`;
  }).join('');
  return `<div class="helios-stack"><div class="helios-scroll-row">${state.materials.map(material=>button(`<span class="helios-swatch" style="--swatch:${material.color}"></span>${escapeText(material.name)}`,`data-do="select-material" data-id="${material.id}"`,material.id===current.id)).join('')}</div><div class="helios-settings-heading"><span>Material properties</span><button type="button" class="helios-reset" data-do="reset-material" title="Reset ${escapeText(current.name)} to default" aria-label="Reset ${escapeText(current.name)} to default"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 11a8 8 0 0 0-14.9-3M4 4v4h4M4 13a8 8 0 0 0 14.9 3M20 20v-4h-4"/></svg></button></div><div class="helios-grid"><label class="helios-colour"><span>Albedo</span><input type="color" data-group="material" data-key="color" value="${current.color}" aria-label="Albedo colour"/></label>${field('Roughness','material','roughness',0.02,1,0.01,current.roughness)}${field('Metalness','material','metalness',0,1,0.01,current.metalness)}${field('Transmission','material','transmission',0,1,0.01,current.transmission)}${field('IOR','material','ior',1.1,2.2,0.01,current.ior)}${field('Clearcoat','material','clearcoat',0,1,0.01,current.clearcoat)}${field('Emission','material','emissiveIntensity',0,4,0.05,current.emissiveIntensity)}${current.emissiveIntensity>0.01?field('Emitter opacity','material','emissiveOpacity',0.05,1,0.01,current.emissiveOpacity??1,'%'):field('Surface opacity','material','surfaceOpacity',0,1,0.01,current.surfaceOpacity??1,'%')}${current.emissiveIntensity>0.01&&(current.hasCustomOpacity||current.importedEmission)?field('Surface opacity','material','surfaceOpacity',0,1,0.01,current.surfaceOpacity??1,'%'):''}</div><div class="helios-settings-heading"><span>Texture maps</span>${customMaps?'<button type="button" class="helios-choice" data-do="restore-maps">Restore preset maps</button>':''}</div><div class="helios-map-grid">${mapCards}</div><div class="helios-settings-heading"><span>UV mapping</span><button type="button" class="helios-choice" data-do="reset-mapping">Reset</button></div><div class="helios-grid">${field('Scale U','material','uvScaleX',0.1,12,0.05,current.uvScaleX??current.uvScale)}${field('Scale V','material','uvScaleY',0.1,12,0.05,current.uvScaleY??current.uvScale)}${field('Offset U','material','uvOffsetX',-1,1,0.01,current.uvOffsetX??0)}${field('Offset V','material','uvOffsetY',-1,1,0.01,current.uvOffsetY??0)}${field('Rotation','material','uvRotation',-180,180,1,current.uvRotation??0,'°')}${field('Normal / height relief','material','normalStrength',0,4,0.05,current.normalStrength)}</div><div class="helios-settings-heading"><span>Preset gallery</span><button type="button" class="helios-gallery-toggle" data-do="toggle-presets" aria-label="${presetsOpen?'Close':'Open'} material preset gallery" aria-expanded="${presetsOpen}" title="Browse material presets"><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/></svg></button></div>${presetsOpen?`<div class="helios-material-gallery">${(state.materialPresets||[]).map(preset=>`<button type="button" class="helios-material-card" data-do="material-preset" data-id="${preset.id}" aria-label="Apply ${escapeText(preset.name)} to ${escapeText(current.name)}"><span class="helios-material-preview">${preset.previewSvg}</span><span>${escapeText(preset.name)}</span></button>`).join('')}</div>`:''}<p class="helios-note">Render-only controls; BoxLab’s saved material is unchanged. Normal relief affects shading. Source Height maps displace private render geometry within a 65,536-triangle budget; edit Height in Materials. Displacement is at most 10% of object size at full strength. Render UV controls adjust shading only; edit placement in Materials to reposition Height. Source mesh and maps are unchanged.</p></div>`;
}
function drawOutputProgress(){
  return `<div class="helios-stack"><p class="helios-note" role="status" data-output-status>${escapeText(outputStatus)}</p><p class="helios-note">Preview paused. Camera movement or model edits cancel the output.</p>${button('Cancel render','data-do="cancel-sized-output"')}</div>`;
}
function drawRaytracer(){
  const settings=state.settings;
  return `<div class="helios-stack"><div class="helios-scroll-row">${environments.map(([id,label])=>button(label,`data-do="environment" data-id="${id}"`,settings.environment===id)).join('')}${button('Restart trace','data-do="restart"')}</div><div class="helios-grid"><button type="button" class="helios-capture" data-do="render-output" ${state.samples<(settings.maxSamples||128)?'disabled':''} aria-label="Save clean ray trace image" title="Save clean ray trace image"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h3l1.5-2h7L17 7h3v12H4z"/><circle cx="12" cy="13" r="4"/></svg><span>Save render image</span></button>${field('Exposure','settings','exposure',0.4,2.4,0.04,settings.exposure,' EV')}${field('GI bounces','settings','maxBounces',1,6,1,settings.maxBounces)}${field('Environment fill','settings','envIntensity',0,2,0.05,settings.envIntensity)}<label class="helios-toggle"><input type="checkbox" data-group="settings" data-key="denoiser" ${settings.denoiser?'checked':''}/> Denoiser</label><label class="helios-toggle"><input type="checkbox" data-group="settings" data-key="clayMode" ${settings.clayMode?'checked':''}/> Clay render</label><label class="helios-field"><span>Sample target</span><select data-group="settings" data-key="maxSamples"><option value="32" ${settings.maxSamples===32?'selected':''}>32 spp</option><option value="64" ${settings.maxSamples===64?'selected':''}>64 spp</option><option value="128" ${settings.maxSamples===128?'selected':''}>128 spp</option><option value="256" ${settings.maxSamples===256?'selected':''}>256 spp</option><option value="512" ${settings.maxSamples===512?'selected':''}>512 spp</option></select></label></div><p class="helios-note helios-sample-note">${state.samples} samples accumulated at ${state.resolution[0]} × ${state.resolution[1]}.</p><div class="helios-settings-heading">Sized PNG output</div><label class="helios-field"><span>Resolution / aspect</span><select data-output-size aria-label="Resolution / aspect">${outputSizes.map(([id,label])=>`<option value="${id}" ${id===outputSize?'selected':''}>${label}</option>`).join('')}</select></label><div class="helios-grid">${button('Render PNG','data-do="sized-output"')}${button('Save PNG',`data-do="save-sized-output" ${outputAvailable?'':'disabled'}`)}</div><p class="helios-note">New GPU trace at exact pixels using current vertical framing. Narrower aspects may crop the sides. Larger renders may be slow.</p><p class="helios-note" role="status" data-output-status>${escapeText(outputStatus)}</p></div>`;
}
function drawCamera(){
  return `<div class="helios-stack"><p class="helios-note">View presets keep the current BoxLab orbit target.</p><div class="helios-scroll-row">${[['hero','3/4 Hero'],['front','Front'],['side','Profile'],['top','Overhead'],['closeup','Macro']].map(([id,label])=>button(label,`data-do="camera" data-id="${id}"`)).join('')}</div><div class="helios-grid">${field('Lens field of view','camera','fov',20,65,1,state.cameraFov||42,'°')}</div></div>`;
}
function escapeText(value){return String(value).replace(/[&<>"']/g,char=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));}
function onClick(event){
  const tabButton=event.target.closest('[data-tab]');
  if(tabButton){
    if(!outputRunning&&tab!==tabButton.dataset.tab){
      tab=tabButton.dataset.tab;drawTabs();
      dock.querySelector('.helios-panel-body').scrollTop=0;
    }
    return;
  }
  const buttonNode=event.target.closest('[data-do]');
  if(!buttonNode)return;
  const action=buttonNode.dataset.do,id=buttonNode.dataset.id;
  if(action==='return-studio'){document.querySelector('#viewportRenderLooks [data-render="studio"]')?.click();}
  else if(action==='select-light'){selectedLight=id;drawPanel();}
  else if(action==='toggle-light'){const light=state?.lights.find(item=>item.id===selectedLight);if(light)emit({action:'light',id:selectedLight,patch:{enabled:!light.enabled}});}
  else if(action==='reset-light')emit({action:'reset-light',id:selectedLight});
  else if(action==='select-material'){selectedMaterial=id;drawPanel();}
  else if(action==='reset-material')emit({action:'reset-material',id:selectedMaterial});
  else if(action==='upload-map'){const input=dock.querySelector('.helios-map-file');if(input){input.dataset.slot=buttonNode.dataset.slot||'albedo';input.value='';input.click();}}
  else if(action==='restore-maps')emit({action:'restore-maps',id:selectedMaterial});
  else if(action==='reset-mapping'){const material=state?.materials.find(item=>item.id===selectedMaterial);if(material)emit({action:'material',id:selectedMaterial,patch:{uvScaleX:material.uvScale,uvScaleY:material.uvScale,uvOffsetX:0,uvOffsetY:0,uvRotation:0}});}
  else if(action==='lighting-rig')emit({action,id});
  else if(action==='save-lighting'||action==='save-render-setup')emit({action});
  else if(action==='open-render-setup'){const input=dock.querySelector('.helios-render-file');input.value='';input.click();}
  else if(action==='open-lighting'){const input=dock.querySelector('.helios-lighting-file');input.value='';input.click();}
  else if(action==='material-preset'){emit({action,id:selectedMaterial,presetId:id});presetsOpen=false;drawPanel();}
  else if(action==='toggle-presets'){presetsOpen=!presetsOpen;drawPanel();}
  else if(action==='render-output')emit({action:'render-output'});
  else if(action==='sized-output'){const [width,height]=outputSize.split('x').map(Number);emit({action,width,height});}
  else if(action==='cancel-sized-output'||action==='save-sized-output')emit({action});
  else if(action==='environment')emit({action:'settings',patch:{environment:id}});
  else if(action==='restart')emit({action:'restart'});
  else if(action==='camera')emit({action:'camera',preset:id});
}
function onChange(event){
  if(event.target.matches?.('[data-output-size]')){if(outputSizes.some(([id])=>id===event.target.value))outputSize=event.target.value;return;}
  const render=event.target.closest('.helios-render-file');
  if(render){const file=render.files?.[0];if(file)emit({action:'open-render-setup',file});render.value='';return;}
  const lighting=event.target.closest('.helios-lighting-file');
  if(lighting){const file=lighting.files?.[0];if(file)emit({action:'open-lighting',file});lighting.value='';return;}
  const input=event.target.closest('.helios-map-file');
  const file=input?.files?.[0];
  if(!file)return;
  emit({action:'upload-map',id:selectedMaterial,slot:input.dataset.slot||'albedo',file});
}
function onInput(event){
  const input=event.target.closest('[data-group][data-key]');
  if(!input)return;
  const group=input.dataset.group,key=input.dataset.key;
  const value=input.type==='checkbox'?input.checked:input.type==='range'||input.tagName==='SELECT'?Number(input.value):input.value;
  if(input.type==='range'){
    const output=input.closest('.helios-field')?.querySelector('output');
    if(output)output.textContent=formatValue(key,value);
  }
  if(group==='light')emit({action:'light',id:selectedLight,patch:{[key]:value,...(key==='kelvin'?{useKelvin:true}:key==='color'?{useKelvin:false}:{})}});
  else if(group==='material')emit({action:'material',id:selectedMaterial,patch:{[key]:value}});
  else if(group==='camera')emit({action:'camera-fov',value});
  else emit({action:'settings',patch:{[key]:value}});
}
document.addEventListener('boxlab-helios-output-notice',event=>{
  const prior=outputRunning;outputRunning=!!event.detail?.running;outputAvailable=!!event.detail?.available;outputStatus=String(event.detail?.text||'');
  if(prior!==outputRunning){tab='raytracer';collapsed=false;syncVisibility();drawTabs();if(dock)dock.querySelector('.helios-panel-body').scrollTop=0;}
  else{const note=dock?.querySelector('[data-output-status]');if(note)note.textContent=outputStatus;const save=dock?.querySelector('[data-do="save-sized-output"]');if(save)save.disabled=!outputAvailable;}
});
document.addEventListener('boxlab-helios-lighting-notice',event=>{
  lightingStatus=String(event.detail?.text||'');
  const note=dock?.querySelector('[data-lighting-status]');if(note)note.textContent=lightingStatus;
});
document.addEventListener('boxlab-helios-trace-state',event=>{
  const detail=event.detail||{};active=Boolean(detail.active);ready=Boolean(detail.ready);if(detail.state)state=detail.state;
  makeDock();syncVisibility();
  if(ready&&!wasReady)drawPanel();else if(ready)syncPanelValues();else if(active)drawPanel();
  wasReady=ready;
});
document.addEventListener('boxlab-render-mode-change',event=>{
  active=event.detail?.mode==='pathtrace';makeDock();syncVisibility();if(active&&!ready)drawPanel();
});
makeDock();
