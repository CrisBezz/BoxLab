// One active display result only. Kernels remain supplied by the native owner.
// Direct component edits do not carry a universal revision, so compare exact inputs.
function inputs(mesh, level, axes, cornerUVs = null, flat = false, directional = null) {
  const values = [level, axes.x||false, axes.y||false, axes.z||false, mesh.vertices.length, !!cornerUVs, flat, ...(flat&&Array.isArray(directional)?directional:[])];
  for (const v of mesh.vertices) values.push(v.x, v.y, v.z);
  values.push(mesh.faces.length);
  for (const face of mesh.faces) {
    values.push(face.length);
    for (const index of face) values.push(index);
  }
  values.push(mesh.creases.size);
  for (const [key, value] of mesh.creases) values.push(key, value);
  const groups = mesh.faceGroups || [];
  values.push(groups.length);
  for (const group of groups) values.push(group);
  for (const set of [mesh.looseEdges, mesh.looseVertices]) {
    values.push(set?.size || 0);
    if (set) for (const value of set) values.push(value);
  }
  if (cornerUVs) {
    values.push(cornerUVs.length);
    for (const face of cornerUVs) {
      values.push(face?.length ?? -1);
      if (face) for (const uv of face) {
        values.push(uv?.[0] ?? NaN, uv?.[1] ?? NaN);
      }
    }
  }
  return values;
}

// Shared eligibility gate for the active and inactive NOM SubD display owners.
// Keep texture preview constraints aligned while each owner keeps its own cache.
export function subdCornerUVPreviewSource(mesh, object, level, axes, topologySignature, cornerCap = 20000, directional = null) {
  const payload = object?.glbPassthrough;
  if (!mesh || !object || object.kind === 'reference' || object.sourceId || object.booleanRecipe ||
      object.arrayRecipe || object.curveProfile || Object.values(axes || {}).some(Boolean) ||
      payload?.source !== 'nomad' || typeof topologySignature !== 'function' ||
      topologySignature(mesh) !== payload.uvTopologySignature || !Array.isArray(payload.uvCorners) ||
      payload.uvCorners.length !== mesh.faces.length) return null;
  const sourceCorners = mesh.faces.reduce((count, face) => count + face.length, 0);
  const safeLevel = Math.max(1, Math.min(4, Number(level) || 1));
  const outputCorners = directional ? sourceCorners * (2 ** ([...directional].sort((a,b)=>b-a).slice(0,2).reduce((a,b)=>a+b,0))) : sourceCorners * (4 ** safeLevel);
  if (!Number.isFinite(outputCorners) || outputCorners > cornerCap) return null;
  return { payload, topologySignature };
}

export function createSubdDisplayCache(subdivide, applyMirror, subdivideWithCornerUVs = null) {
  let source = null, previous = null, display = null, cornerUVs = null, hit = false;
  function matches(mesh, next) {
    return source === mesh && previous?.length === next.length &&
      next.every((value, i) => Object.is(value, previous[i]));
  }
  function remember(mesh, next, result, nextCornerUVs = null) {
    source = mesh;
    previous = next;
    display = result;
    cornerUVs = nextCornerUVs;
  }
  return {
    get hit() { return hit; },
    // Returned mesh is read-only display data. Export callers must clone it.
    get(mesh, level, axes, flat = false, directional = null) {
      const next = inputs(mesh, level, axes, null, flat, directional);
      if (matches(mesh, next)) { hit = true; return display; }
      this.clear();
      const result = applyMirror(subdivide(mesh, level, flat, directional), axes);
      remember(mesh, next, result);
      return display;
    },
    // Keep the same display geometry owner while retaining the UV result used
    // by the native textured-surface overlay. UVs participate in invalidation.
    getWithCornerUVs(mesh, level, axes, sourceCornerUVs, flat = false, directional = null) {
      if (Object.values(axes || {}).some(Boolean)) return null;
      if (typeof subdivideWithCornerUVs !== 'function') return null;
      const next = inputs(mesh, level, axes, sourceCornerUVs, flat, directional);
      if (matches(mesh, next) && cornerUVs) { hit = true; return {display, cornerUVs}; }
      this.clear();
      const result = subdivideWithCornerUVs(mesh, sourceCornerUVs, level, flat, directional);
      const mirrored = applyMirror(result.mesh, axes);
      remember(mesh, next, mirrored, result.cornerUVs);
      return {display, cornerUVs};
    },
    clear() { source = previous = display = cornerUVs = null; hit = false; }
  };
}
