import { CircleGeometry, Color, Mesh, MeshPhysicalMaterial } from 'three';

import type { Glaze } from './glazes';

export type Liquid = {
  surface: Mesh;
  material: MeshPhysicalMaterial;
  /** How much goes on in the bucket, 0 to 1. */
  stir: (strength: number) => void;
  step: (time: number) => void;
};

/** Glaze before the fire: thick, and paler than it will ever be again. Rings run over it when it is stirred. */
export function createLiquid(glaze: Glaze): Liquid {
  const uniforms = { uStir: { value: 0 }, uTime: { value: 0 } };
  const color = new Color(glaze.coat).lerp(new Color('#cfccc2'), 0.45);
  const material = new MeshPhysicalMaterial({
    color,
    roughness: 0.3,
    clearcoat: 1,
    clearcoatRoughness: 0.05,
  });
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vAt;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvAt = position;');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vAt;\nuniform float uStir, uTime;')
      .replace(
        '#include <normal_fragment_maps>',
        /* glsl */ `#include <normal_fragment_maps>
        float away = length(vAt.xy);
        float slope = (sin(away * 34.0 - uTime * 7.0) * 0.2 + sin(away * 19.0 - uTime * 5.0) * 0.12) * uStir;
        vec2 lean = away > 0.001 ? vAt.xy / away * slope : vec2(0.0);
        normal = normalize(normal + mat3(viewMatrix) * vec3(lean.x, 0.0, -lean.y));`,
      )
      .replace('#include <clearcoat_normal_fragment_begin>', 'vec3 clearcoatNormal = normal;');
  };
  const surface = new Mesh(new CircleGeometry(1.17, 72), material);
  surface.rotation.x = -Math.PI / 2;
  surface.receiveShadow = true;
  return {
    surface,
    material,
    stir: (strength) => (uniforms.uStir.value = strength),
    step: (time) => (uniforms.uTime.value = time),
  };
}
