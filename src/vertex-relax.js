// Selection-scoped entry point for the same tangent Relax used by Quad Clean.
import * as THREE from 'three';
import {quadRelaxFlow,polygonRelaxFlow} from './quad-clean-core.js?v=0.36.18.1321';
import {createFaceBevelPreview,disposeFaceBevelPreview} from './bevel-face-preview.js?v=0.36.18.716';

const noChange=(reason)=>({changed:false,reason});

const SMOOTH_FAN_DOT=Math.cos(25*Math.PI/180), MILD_QUAD_DOT=Math.cos(15*Math.PI/180);

function quadShapeNormal(mesh,face,expected=null,curved=false){
  if(face.length!==4||new Set(face).size!==4)return null;
  const p=face.map(i=>mesh.vertices[i]);
  if(p.some(v=>!v||![v.x,v.y,v.z].every(Number.isFinite)))return null;
  const edge=p.map((v,i)=>p[(i+1)%4].clone().sub(v));
  const size=Math.max(...edge.map(e=>e.length()));
  if(!(size>0))return null;
  const margin=size*size*1e-8;
  const turns=edge.map((e,i)=>e.clone().cross(edge[(i+1)%4]));
  if(turns[0].length()<=margin)return null;
  if(!curved){
    const normal=expected||turns[0].clone().normalize();
    if(turns.some(t=>t.dot(normal)<=margin))return null;
    if(p.some(v=>Math.abs(v.clone().sub(p[0]).dot(normal))>size*1e-7))return null;
    return normal;
  }
  const diagonal=p[2].clone().sub(p[0]);
  const a=edge[0].clone().cross(diagonal),b=diagonal.cross(p[3].clone().sub(p[0]));
  if(a.length()<=margin||b.length()<=margin||a.clone().normalize().dot(b.clone().normalize())<MILD_QUAD_DOT)return null;
  const normal=a.add(b).normalize();
  if((expected&&normal.dot(expected)<SMOOTH_FAN_DOT)||turns.some(t=>t.dot(normal)<=margin))return null;
  return normal;
}

function triangleNormal(mesh,face,expected=null,curved=false){
  if(face.length!==3||new Set(face).size!==3)return null;
  const p=face.map(i=>mesh.vertices[i]);
  if(p.some(v=>!v||![v.x,v.y,v.z].every(Number.isFinite)))return null;
  const a=p[1].clone().sub(p[0]),b=p[2].clone().sub(p[0]);
  const scale=Math.max(a.lengthSq(),b.lengthSq(),p[2].distanceToSquared(p[1]));
  const n=a.cross(b);
  if(!(n.length()>scale*1e-8))return null;
  n.normalize();
  return !expected||n.dot(expected)>=(curved?SMOOTH_FAN_DOT:1-1e-10)?n:null;
}

// Each interior fan must be a single loop of neighbours (not two shells
// that share only this vertex, and not a duplicate/oppositely wound face).
function closedFan(mesh,centre,indices){
  const next=new Map(),incoming=new Set();
  for(const fi of indices){
    const face=mesh.faces[fi],slot=face.indexOf(centre);
    const a=face[(slot+face.length-1)%face.length],b=face[(slot+1)%face.length];
    if(next.has(a)||incoming.has(b))return false;
    next.set(a,b);incoming.add(b);
  }
  const start=next.keys().next().value;
  let n=start,count=0;
  do{n=next.get(n);count++;}while(n!==undefined&&n!==start&&count<=indices.length);
  return count===indices.length&&n===start&&count>=3;
}

// Local projection to the same original triangle/quad splits used for the viewport.
// No global nearest search: another shell must never attract these vertices.
function surfaceProjection(mesh,candidate,incident,curvedFans,limit){
  const byPoint=new Map([...curvedFans].map(i=>[candidate.vertices[i],incident.get(i)]));
  const triangle=new THREE.Triangle(),hit=new THREE.Vector3();
  return (target,current,average,index)=>{
    const faces=index===undefined?byPoint.get(current):curvedFans.has(index)?incident.get(index):null;
    if(!faces)return target;
    let closest=null,sq=Infinity;
    for(const fi of faces){
      const [a,b,c,d]=mesh.faces[fi].map(i=>mesh.vertices[i]);
      for(const [p,q,r] of (d?[[a,b,c],[a,c,d]]:[[a,b,c]])){
        triangle.set(p,q,r).closestPointToPoint(target,hit);
        const distance=hit.distanceToSquared(target);
        if(distance<sq){sq=distance;(closest??=new THREE.Vector3()).copy(hit);}
      }
    }
    return closest&&closest.distanceTo(current)<=average*(limit+1e-7)?closest:null;
  };
}

export function planVertexRelax(mesh,selection,markedEdges=[],percent=50,{followSurface=false,includeTriangles=false}={}){
  if(!Number.isFinite(percent)||percent<0||percent>100)return noChange('Strength must be between 0 and 100%');
  if(percent===0)return noChange('0% • original spacing');
  const strength=percent/100;
  if(!mesh?.clone)return noChange('No editable mesh');
  const selected=new Set(selection.filter(i=>Number.isInteger(i)&&i>=0&&i<mesh.vertices.length));
  if(!selected.size)return noChange('Select interior vertices on a flat quad patch');
  for(const [a,b] of markedEdges){selected.delete(a);selected.delete(b);}
  if(!selected.size)return noChange('Marked UV seam vertices stay fixed');
  const incident=new Map([...selected].map(i=>[i,[]]));
  const normals=new Map(),flatNormals=new Map(),curvedFans=new Set(),mixedFans=new Set();
  mesh.faces.forEach((f,fi)=>{
    const picked=f.filter(i=>incident.has(i));
    if(!picked.length)return;
    const triangle=includeTriangles&&f.length===3;
    const flat=triangle?triangleNormal(mesh,f):quadShapeNormal(mesh,f);flatNormals.set(fi,flat);
    normals.set(fi,followSurface&&!triangle?quadShapeNormal(mesh,f,null,true):flat);
    for(const i of picked)incident.get(i).push(fi);
  });
  for(const [i,faces] of incident){
    const first=faces[0],n=normals.get(first),group=mesh.faceGroups?.[first];
    if(!n||faces.some(fi=>!normals.get(fi)||mesh.faceGroups?.[fi]!==group)){
      selected.delete(i);continue;
    }
    const mixed=faces.some(fi=>mesh.faces[fi].length===3);
    const planar=flatNormals.get(first),centre=mesh.vertices[i];
    const flat=planar&&faces.every(fi=>flatNormals.get(fi)?.dot(planar)>=1-1e-10&&mesh.faces[fi].every(j=>{
      const delta=mesh.vertices[j].clone().sub(centre);
      return Math.abs(delta.dot(planar))<=delta.length()*1e-7;
    }));
    if(mixed&&!closedFan(mesh,i,faces)){selected.delete(i);continue;}
    if(flat){if(mixed)mixedFans.add(i);continue;}
    if(!followSurface||faces.some((fi,k)=>faces.slice(k+1).some(fj=>normals.get(fi).dot(normals.get(fj))<SMOOTH_FAN_DOT))){
      selected.delete(i);continue;
    }
    curvedFans.add(i);if(mixed)mixedFans.add(i);
  }
  if(!selected.size&&includeTriangles)return noChange(followSurface?'No supported interior • N-gons, folds and Facegroup borders stay fixed':'No supported flat interior • turn on Follow Surface for a gentle curve');
  if(!selected.size)return noChange(followSurface?'Select inside a smooth quad patch • sharp folds, triangles and Facegroup borders stay fixed':'Select inside a flat quad patch, or turn on Follow Surface for gently curved quads');
  if(mixedFans.size&&(mesh.faces.length>20000||mesh.vertices.length>24000))
    return noChange('Include Triangles is limited to 20,000 faces and 24,000 vertices');
  const fixed=new Set();
  for(const e of mesh.edges()){
    if(e.faces.length!==2||(mesh.creases.get(mesh.edgeKey(e.a,e.b))||0)>0){fixed.add(e.a);fixed.add(e.b);}
  }
  for(const i of fixed){selected.delete(i);curvedFans.delete(i);mixedFans.delete(i);}
  if(!selected.size)return noChange('Rim and creased vertices stay fixed • select an interior vertex');
  const candidate=mesh.clone();
  const maxFraction=.36*strength;
  const project=curvedFans.size?surfaceProjection(mesh,candidate,incident,curvedFans,maxFraction):null;
  const quad=quadRelaxFlow(candidate,{strength,maxFraction,project,weight:i=>selected.has(i)&&!mixedFans.has(i)?1:0});
  // Retopo already owns mixed-polygon quality. Give it only the eligible
  // interior triangle fans; the existing quad solver remains authoritative.
  const mixedLimit=.2*strength;
  const mixedProject=curvedFans.size?surfaceProjection(mesh,candidate,incident,curvedFans,mixedLimit):null;
  const mixed=mixedFans.size?polygonRelaxFlow(candidate,{strength,maxFraction:mixedLimit,project:mixedProject,weight:i=>mixedFans.has(i)?1:0}):null;
  const result={changed:quad.changed||mixed?.changed,candidates:quad.candidates};
  if(!result.changed)return noChange(result.candidates?'No safe improvement at this strength • try a lower value':includeTriangles?'No safe spacing improvement in this selection':'No movement • spacing is already even or this vertex is not in a full quad fan');
  const moved=[...selected].filter(i=>!mesh.vertices[i].equals(candidate.vertices[i]));
  const affected=new Set(moved.flatMap(i=>incident.get(i)));
  const afterNormals=new Map();
  for(const fi of affected){
    const curved=mesh.faces[fi].some(i=>curvedFans.has(i));
    const face=mesh.faces[fi];
    const normal=face.length===3?triangleNormal(candidate,face,normals.get(fi),curved):quadShapeNormal(candidate,face,curved?normals.get(fi):flatNormals.get(fi),curved);
    if(!normal)return noChange('Relax would distort a face • try a lower strength');
    afterNormals.set(fi,normal);
  }
  for(const i of moved){
    if(!curvedFans.has(i))continue;
    const fan=incident.get(i).map(fi=>afterNormals.get(fi));
    if(fan.some((n,k)=>fan.slice(k+1).some(other=>n.dot(other)<SMOOTH_FAN_DOT)))
      return noChange('Relax would introduce a fold • try a lower strength');
  }
  return {changed:true,positions:moved.map(i=>[i,candidate.vertices[i]])};
}

// Whole Model is a scope for the same safe solver; it never changes the selection.
export function planWholeModelRelax(mesh,markedEdges=[],percent=50,options){
  if(!mesh?.clone)return noChange('No editable mesh');
  if(mesh.faces.length>20000||mesh.vertices.length>24000)
    return noChange('Whole Model is limited to 20,000 faces and 24,000 vertices • use Selected for a smaller region');
  return planVertexRelax(mesh,mesh.vertices.map((_,i)=>i),markedEdges,percent,options);
}

function install(){
  const host=document.querySelector('[data-mode-tools="vertex"]');
  if(!host)return;
  const row=document.createElement('div');row.className='outliner-actions';
  const button=document.createElement('button');button.type='button';button.id='vertexRelaxBtn';button.textContent='Relax';
  row.appendChild(button);host.appendChild(row);
  const status=document.querySelector('#selectionStatus');
  function input(){
    const bridge=globalThis.__boxlabSelectionBridge,manager=globalThis.__boxlabObjectManager;
    const object=manager?.activeObject?.(),mesh=globalThis.__boxlabBridgeState?.mesh,history=globalThis.__boxlabHistory;
    const inVertex=bridge?.mode?.()==='vertex';
    const busy=globalThis.__boxlabViewportPaint?.active||globalThis.__boxlabVertexTweak?.active||globalThis.__boxlabRetopo?.active||globalThis.__boxlabUVWorkspace?.active;
    if(!inVertex||!mesh||!history||!object||object.kind==='reference'||object.locked||object.sourceId||
      object.arrayRecipe||object.booleanRecipe||object.curveProfile||object.retopoReferenceId||
      (object.settings?.meshRelax>0||object.settings?.meshSmooth>0)||object.settings?.subd||Object.values(object.settings?.mirror||{}).some(Boolean)||
      (object.glbPassthrough&&(object.glbPassthrough.source!=='boxlab'||object.glbPassthrough.version!==1))||
      object.materials||object.textures||mesh.uvs||mesh.faceUVs||mesh.uvLayers||
      object.colourPaint||object.roughnessPaint||object.metalnessPaint||object.opacityPaint||object.normalPaint||busy)return null;
    return {mesh,object,history,ids:[...new Set(bridge.indices?.()||[])].sort((a,b)=>a-b)};
  }
  function sync(){
    const current=input();
    button.disabled=!current;
    button.title=current?'Relax selected vertices or the whole active model; rims and creases stay fixed':'Relax needs an independent unpainted Base mesh';
  }
  const marks=()=>globalThis.__boxlabUVTools?.getMarkedEdges?.()||[];
  function begin(){
    const current=input();
    if(!current)return null;
    return {...current,before:current.mesh.clone(),marked:marks().map(pair=>[...pair]),ghost:null,plan:null,percent:null,scope:null};
  }
  const sameSet=(a,b)=>(a?.size||0)===(b?.size||0)&&(!a||[...a].every(key=>b?.has(key)));
  function valid(s,deep=false){
    const current=input();
    if(!s||!current||current.mesh!==s.mesh||current.object!==s.object||current.history!==s.history||
      current.ids.length!==s.ids.length||current.ids.some((id,i)=>id!==s.ids[i]))return false;
    if(!deep)return true;
    const {mesh,before}=s;
    return mesh.vertices.length===before.vertices.length&&mesh.vertices.every((p,i)=>p.equals(before.vertices[i]))&&
      mesh.faces.length===before.faces.length&&mesh.faces.every((face,i)=>face.length===before.faces[i].length&&
        face.every((v,j)=>v===before.faces[i][j])&&mesh.faceGroups?.[i]===before.faceGroups?.[i])&&
      mesh.creases.size===before.creases.size&&[...mesh.creases].every(([key,value])=>before.creases.get(key)===value)&&
      sameSet(mesh.looseEdges,before.looseEdges)&&sameSet(mesh.looseVertices,before.looseVertices)&&
      JSON.stringify(marks())===JSON.stringify(s.marked);
  }
  function discard(s){
    disposeFaceBevelPreview(s?.ghost);
    if(s)s.ghost=null;
  }
  function preview(s,percent,scope='selected',followSurface=false,includeTriangles=false){
    if(!valid(s,true)){discard(s);return noChange('Selection or mesh changed');}
    if(s.percent===percent&&s.scope===scope&&s.followSurface===followSurface&&s.includeTriangles===includeTriangles&&s.plan)return s.plan;
    discard(s);s.percent=percent;s.scope=scope;s.followSurface=followSurface;s.includeTriangles=includeTriangles;
    s.plan=scope==='whole'?planWholeModelRelax(s.before,s.marked,percent,{followSurface,includeTriangles}):planVertexRelax(s.before,s.ids,s.marked,percent,{followSurface,includeTriangles});
    if(s.plan.changed){
      const candidate=s.before.clone();
      for(const [i,p] of s.plan.positions)candidate.vertices[i].copy(p);
      s.ghost=createFaceBevelPreview(globalThis.__boxlabBridgeState?.scene,candidate,s.before);
      if(s.ghost){
        s.ghost.name='BoxLab Vertex Relax Preview';
        s.ghost.visible=s.previewVisible!==false;
        const guides=[],dots=[];
        for(const [i,p] of s.plan.positions){guides.push(...s.before.vertices[i].toArray(),...p.toArray());dots.push(...p.toArray());}
        const geometry=data=>new THREE.BufferGeometry().setAttribute('position',new THREE.Float32BufferAttribute(data,3));
        const lines=new THREE.LineSegments(geometry(guides),new THREE.LineBasicMaterial({color:0xffdd84,depthTest:false,depthWrite:false}));
        const points=new THREE.Points(geometry(dots),new THREE.PointsMaterial({color:0x69ffd5,size:9,sizeAttenuation:false,depthTest:false,depthWrite:false}));
        lines.renderOrder=15;points.renderOrder=16;points.name='BoxLab Relax destination points';
        s.ghost.add(lines,points);
      }
    }
    return s.plan;
  }
  function setPreviewVisible(s,visible){
    if(s)s.previewVisible=visible;
    if(s?.ghost)s.ghost.visible=visible;
  }
  function apply(s,percent,scope='selected',followSurface=false,includeTriangles=false){
    if(!valid(s,true))return {ok:false,reason:'Selection or mesh changed'};
    const plan=preview(s,percent,scope,followSurface,includeTriangles);
    if(!plan.changed)return {ok:false,reason:plan.reason};
    discard(s);
    s.history.push(s.mesh);
    for(const [i,p] of plan.positions)s.mesh.vertices[i].copy(p);
    document.querySelector('#cageToggle')?.dispatchEvent(new Event('change',{bubbles:true}));
    if(status)status.textContent=`Relax • ${percent}% • ${plan.positions.length} vertices`;
    return {ok:true};
  }
  globalThis.__boxlabVertexRelax={available:()=>!!input(),begin,valid,discard,preview,apply,setPreviewVisible};
  button.addEventListener('click',()=>globalThis.__boxlabVertexViewportSession?.openFromHub?.({tool:'Relax'}));
  window.addEventListener('boxlab-core-mesh-published',sync);
  window.addEventListener('boxlab-bridge-state',sync);
  window.addEventListener('boxlab-object-manager-ready',sync);
  document.querySelector('#selectionModes')?.addEventListener('click',()=>queueMicrotask(sync));
  document.addEventListener('pointerup',()=>queueMicrotask(sync),true);
  sync();
}

if(typeof document!=='undefined')install();
