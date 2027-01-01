import * as THREE from 'three';
import { buildSceneBVH } from './engine/bvh';
import { applyRenderDisplacement, DisplacementSource } from './engine/displacement';
import { importModelFromFile } from './engine/models';
import { GPUPathTracer } from './engine/pathTracer';
import { CUSTOM_LAYER_OFFSET, PbrTextureManager } from './engine/textures';
import { TextureSlot } from './types/studio';
import {
  DEFAULT_LIGHTS,
  DEFAULT_RAYTRACER_SETTINGS,
  LIGHTING_RIG_PRESETS,
  MATERIAL_PRESETS,
} from './data/presets';
import { PRESET_TO_LAYER } from './engine/textures';
import { createMaterialPreviewSvg } from './utils/materialPreviewSvg';

function softwareRenderer(renderer: THREE.WebGLRenderer): boolean {
  try {
    const gl = renderer.getContext();
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const key = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(String(gl.getParameter(key)));
  } catch {
    return true;
  }
}

function disposeProject(project: Awaited<ReturnType<typeof importModelFromFile>> | null) {
  if (!project) return;
  project.group.traverse((node) => {
    node.geometry?.dispose?.();
    for (const material of Array.isArray(node.material) ? node.material : [node.material]) {
      material?.dispose?.();
    }
  });
}

export async function createBoxLabHeliosTrace(
  renderer: THREE.WebGLRenderer,
  glb: ArrayBuffer,
  displacements: DisplacementSource[] = [],
) {
  const textureManager = new PbrTextureManager(renderer.capabilities.getMaxAnisotropy());
  const materialLayerMap = new Map<string, number>();
  let project: Awaited<ReturnType<typeof importModelFromFile>> | null = null;
  let pathTracer: GPUPathTracer | null = null;

  try {
    const file = new File([glb], 'BoxLab_Current.glb', { type: 'model/gltf-binary' });
    project = await importModelFromFile(file, softwareRenderer(renderer), textureManager, materialLayerMap);
    if(displacements.length){
      const results=await applyRenderDisplacement(project.group,displacements);
      for(const material of project.materials){
        const info=results.get(material.id);if(info){material.displacementPreview=info.preview;material.displacementTriangles=info.triangles;}
      }
    }
    const bvh = buildSceneBVH(project.group);
    pathTracer = new GPUPathTracer(renderer);
    pathTracer.setTextureArrays(textureManager);
    pathTracer.setBVH(bvh);

    const settings = { ...DEFAULT_RAYTRACER_SETTINGS };
    const lights = DEFAULT_LIGHTS.map((light) => ({ ...light }));
    const transform = {
      scale: project.rayTransform.scale,
      offset: project.rayTransform.offset.clone(),
    };
    const importedProject = project;
    const pendingUploads = new Map<string, number>();
    let disposed = false;

    function getState() {
      return {
        settings: { ...settings },
        lights: lights.map((light) => ({ ...light })),
        materials: importedProject.materials.map((material) => {
          const layer = materialLayerMap.get(material.id)
            ?? PRESET_TO_LAYER[material.texturePreset]
            ?? 0;
          return {
            ...material,
            mapPreviews: {
              albedo: textureManager.getMapPreviewDataUrl(layer, 'albedo'),
              normal: textureManager.getMapPreviewDataUrl(layer, 'normal'),
              roughness: textureManager.getMapPreviewDataUrl(layer, 'roughness'),
              metalness: material.hasCustomMetalness
                ? textureManager.getMapPreviewDataUrl(layer, 'metalness')
                : null,
              emissive: material.hasCustomEmissive ? textureManager.getMapPreviewDataUrl(layer, 'emissive') : null,
              opacity: material.hasCustomOpacity ? textureManager.getMapPreviewDataUrl(layer, 'opacity') : null,
              displacement: material.displacementPreview || null,
            },
          };
        }),
        samples: pathTracer?.getSamples() ?? 0,
        resolution: pathTracer?.getResolution() ?? [0, 0],
        materialPresets: MATERIAL_PRESETS.map((preset) => ({ ...preset, previewSvg: createMaterialPreviewSvg(preset, 'boxlab-material') })),
      };
    }

    function updateLights(next: typeof lights) {
      for (let index = 0; index < lights.length; index++) {
        if (next[index]) Object.assign(lights[index], next[index]);
      }
      pathTracer?.resetAccumulation();
    }

    function updateMaterial(id: string, patch: Partial<(typeof importedProject.materials)[number]>) {
      const material = importedProject.materials.find((item) => item.id === id);
      if (!material) return;
      const safePatch: Partial<(typeof importedProject.materials)[number]> = {};
      for (const key of [
        'color', 'roughness', 'metalness', 'ior', 'transmission', 'clearcoat',
        'emissiveIntensity', 'emissiveOpacity', 'surfaceOpacity', 'texturePreset', 'uvScale',
        'uvScaleX', 'uvScaleY', 'uvOffsetX', 'uvOffsetY', 'uvRotation',
        'normalStrength',
      ] as const) {
        if (patch[key] !== undefined) Object.assign(safePatch, { [key]: patch[key] });
      }
      const hasImportedMaps = Boolean(
        material.hasCustomAlbedo || material.hasCustomNormal ||
        material.hasCustomRoughness || material.hasCustomMetalness || material.hasCustomEmissive || material.hasCustomOpacity,
      );
      if (hasImportedMaps) delete safePatch.texturePreset;
      Object.assign(material, safePatch);
      if (!hasImportedMaps && safePatch.texturePreset) {
        materialLayerMap.set(id, PRESET_TO_LAYER[safePatch.texturePreset]);
      }
      pathTracer?.resetAccumulation();
    }

    async function uploadMaterialMap(id: string, slot: TextureSlot, file: File) {
      const material = importedProject.materials.find((item) => item.id === id);
      if (!material || !file.type.startsWith('image/')) return;
      if (disposed) throw new Error('Helios scene has been disposed.');
      if (pendingUploads.has(id)) throw new Error('Wait for this material texture upload to finish.');
      let layer = materialLayerMap.get(id);
      const newlyAllocated = layer === undefined || layer < CUSTOM_LAYER_OFFSET;
      if (newlyAllocated) layer = textureManager.allocateCustomLayer(material.texturePreset, false);
      pendingUploads.set(id, layer!);
      try {
        await textureManager.writeFileToLayer(layer!, slot, file);
        if (disposed) throw new Error('Texture upload cancelled: Helios scene closed.');
        materialLayerMap.set(id, layer!);
      } catch (error) {
        if (newlyAllocated) textureManager.releaseCustomLayer(layer!);
        throw error;
      } finally {
        pendingUploads.delete(id);
      }
      if (slot === 'albedo') material.hasCustomAlbedo = true;
      else if (slot === 'normal') material.hasCustomNormal = true;
      else if (slot === 'roughness') material.hasCustomRoughness = true;
      else if (slot === 'metalness') material.hasCustomMetalness = true;
      else if (slot === 'emissive') {
        material.hasCustomEmissive = true;
        material.importedEmission = true;
        material.emissiveColor = '#ffffff';
        if (material.emissiveIntensity <= 0.01) material.emissiveIntensity = 1;
      } else if (slot === 'opacity') {
        material.hasCustomOpacity = true;
        material.alphaCutoff = 0;
      }
      pathTracer?.resetAccumulation();
    }

    function restoreMaterialPresetMaps(id: string) {
      const material = importedProject.materials.find((item) => item.id === id);
      if (!material) return;
      const layer = materialLayerMap.get(id);
      if (layer !== undefined) textureManager.releaseCustomLayer(layer);
      const pending = pendingUploads.get(id);
      if (pending !== undefined) textureManager.releaseCustomLayer(pending);
      materialLayerMap.delete(id);
      material.hasCustomAlbedo = false;
      material.hasCustomNormal = false;
      material.hasCustomRoughness = false;
      material.hasCustomMetalness = false;
      material.hasCustomEmissive = false;
      material.hasCustomOpacity = false;
      if(material.importedEmission)material.emissiveIntensity=0;
      material.importedEmission = false;
      pathTracer?.resetAccumulation();
    }

    function applyMaterialPreset(id: string, presetId: string) {
      const material = importedProject.materials.find((item) => item.id === id);
      const preset = MATERIAL_PRESETS.find((item) => item.id === presetId);
      if (!material || !preset) return;
      updateMaterial(id, { ...preset });
    }

    function updateSettings(patch: Partial<typeof settings>) {
      Object.assign(settings, patch);
      pathTracer?.resetAccumulation();
    }

    function applyLightingRig(id: string) {
      const preset = LIGHTING_RIG_PRESETS.find((item) => item.id === id);
      if (!preset) return;
      updateLights(preset.lights.map((light) => ({ ...light })));
      updateSettings({ environment: preset.environment, envIntensity: preset.envIntensity });
    }

    function applyPreferences(saved: ReturnType<typeof getState>) {
      updateSettings(saved.settings);
      updateLights(saved.lights);
      for (const material of importedProject.materials) {
        const prior = saved.materials.find((item) => item.id === material.id);
        if (prior) updateMaterial(material.id, prior);
      }
    }

    function dispose() {
      disposed = true;
      pathTracer?.dispose();
      pathTracer = null;
      textureManager.dispose();
      disposeProject(importedProject);
    }

    return {
      transform,
      getState,
      updateLights,
      updateMaterial,
      uploadMaterialMap,
      restoreMaterialPresetMaps,
      applyMaterialPreset,
      updateSettings,
      applyLightingRig,
      applyPreferences,
      render(camera: THREE.PerspectiveCamera, interacting = false) {
        if (!pathTracer) return 0;
        const cap = interacting ? 1 : settings.maxSamples;
        if (pathTracer.getSamples() < cap) {
          pathTracer.traceSample(camera, lights, importedProject.materials, settings, interacting, materialLayerMap, textureManager);
        }
        pathTracer.displayToScreen(settings);
        return pathTracer.getSamples();
      },
      resize(width: number, height: number, interacting = false) {
        const dpr = softwareRenderer(renderer) ? 1 : Math.min(window.devicePixelRatio || 1, 1.5);
        const scale = interacting ? settings.interactiveScale : 1;
        pathTracer?.resize(Math.floor(width * dpr * scale), Math.floor(height * dpr * scale));
      },
      beginOutput(width: number, height: number) {
        if (!pathTracer) throw Error('Helios trace is not ready');
        const max = renderer.capabilities.maxTextureSize;
        if (!Number.isInteger(width) || !Number.isInteger(height) ||
            width < 256 || height < 256 || width > Math.min(1920, max) ||
            height > Math.min(1920, max) || width * height > 2073600)
          throw Error('Render size exceeds the bounded GPU output budget');
        pathTracer.resize(width, height);
        pathTracer.resetAccumulation();
      },
      renderOutput(camera: THREE.PerspectiveCamera) {
        if (!pathTracer) throw Error('Helios trace is not ready');
        if (renderer.getContext().isContextLost()) throw Error('Graphics context lost');
        if (pathTracer.getSamples() < settings.maxSamples)
          pathTracer.traceSample(camera, lights, importedProject.materials, settings, false, materialLayerMap, textureManager);
        return pathTracer.getSamples();
      },
      captureOutput() {
        if (!pathTracer || pathTracer.getSamples() < settings.maxSamples) throw Error('Render is incomplete');
        const [width, height] = pathTracer.getResolution();
        const pixels = pathTracer.capturePixels(settings);
        const canvas = document.createElement('canvas');
        canvas.width = width; canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) throw Error('Cannot allocate PNG output');
        const image = ctx.createImageData(width, height);
        const stride = width * 4;
        for (let y = 0; y < height; y++)
          image.data.set(pixels.subarray((height - 1 - y) * stride, (height - y) * stride), y * stride);
        ctx.putImageData(image, 0, 0);
        const url = canvas.toDataURL('image/png');
        canvas.width = canvas.height = 1;
        if (!url.startsWith('data:image/png;base64,')) throw Error('PNG output failed');
        return url;
      },
      captureSnapshot() {
        if (!pathTracer || pathTracer.getSamples() < settings.maxSamples) return null;
        pathTracer.displayToScreen(settings);
        return renderer.domElement.toDataURL('image/png');
      },
      reset() { pathTracer?.resetAccumulation(); },
      dispose,
    };
  } catch (error) {
    pathTracer?.dispose();
    textureManager.dispose();
    disposeProject(project);
    throw error;
  }
}
