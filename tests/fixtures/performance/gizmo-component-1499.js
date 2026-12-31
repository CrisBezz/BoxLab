function componentVertexIndices(mesh,mode=currentMode()){
  if(!mesh)return[];
  if(mode==='object')return mesh.vertices.map((_,i)=>i);
  const ids=[...new Set(globalThis.__boxlabSelectionBridge?.indices?.()||[])],out=new Set();
  if(mode==='vertex')ids.forEach(i=>{if(mesh.vertices[i])out.add(i);});
  else if(mode==='edge'){
    const edges=mesh.edges();
    ids.forEach(i=>{const e=edges[i];if(e){out.add(e.a);out.add(e.b);}});
  }else if(mode==='face'){
    ids.forEach(i=>(mesh.faces[i]||[]).forEach(v=>out.add(v)));
  }
  return [...out];
}
function selectionAvailable(mesh,mode=currentMode()){
  return mode==='object'?objectSelected():componentVertexIndices(mesh,mode).length>0;
}
function centerOf(mesh,mode=currentMode()){
  const local=globalThis.__boxlabLocalPivot?.frame?.();if(local)return local.center.clone();
  // Presentation anchor only: Multi's protected transform/pivot owner is unchanged.
  const selected=globalThis.__boxlabObjectSelection,mgr=globalThis.__boxlabObjectManager;
  if(mode==='object'&&selected?.multi){
    const objects=mgr?.objects||[];
    for(const id of selected.ids){
      const object=objects.find(o=>o.id===id&&o.visible!==false);
      const anchorMesh=id===mgr?.activeId?mesh:object?.mesh;
      if(object&&anchorMesh?.vertices?.length){mesh=anchorMesh;break;}
    }
  }
  const indices=componentVertexIndices(mesh,mode),c=new THREE.Vector3();
  if(!indices.length)return c;
  indices.forEach(i=>c.add(mesh.vertices[i]));
  return c.multiplyScalar(1/indices.length);
}
