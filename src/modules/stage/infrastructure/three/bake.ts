import * as THREE from "three";
import { FullScreenQuad } from "three/examples/jsm/postprocessing/Pass.js";

/** Pinta mapas completos en la tarjeta gráfica. Se guarda el sombreador, para los que se rehacen seguido. */
export function baker(
  renderer: THREE.WebGLRenderer,
  fragmentShader: string,
  uniforms: Record<string, THREE.IUniform> = {},
): { paint(target: THREE.WebGLRenderTarget): void; dispose(): void } {
  const material = new THREE.ShaderMaterial({
    uniforms,
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() { vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }`,
    fragmentShader,
    depthTest: false,
    depthWrite: false,
    blending: THREE.NoBlending,
  });
  const quad = new FullScreenQuad(material);
  return {
    paint(target) {
      renderer.setRenderTarget(target);
      quad.render(renderer);
      renderer.setRenderTarget(null);
    },
    dispose() {
      material.dispose();
      quad.dispose();
    },
  };
}

/** Pinta un mapa una sola vez. */
export function bake(
  renderer: THREE.WebGLRenderer,
  target: THREE.WebGLRenderTarget,
  fragmentShader: string,
  uniforms: Record<string, THREE.IUniform> = {},
): void {
  const once = baker(renderer, fragmentShader, uniforms);
  once.paint(target);
  once.dispose();
}

/**
 * Azar por celdas con aritmética entera: a diferencia de `hash21`, no pierde precisión lejos del origen.
 * Con `period` el dibujo se repite sin costura.
 */
export const CELLS_GLSL = /* glsl */ `
  const float ENDLESS = 65536.;
  float roll(vec2 cell, float seed) {
    uvec2 q = uvec2(ivec2(cell) + ivec2(int(seed) * 131)) * uvec2(1597334673U, 3812015801U);
    uint n = (q.x ^ q.y) * 1597334673U;
    return float(n ^ (n >> 15)) / 4294967295.;
  }
  float grain(vec2 p, vec2 period, float seed) {
    vec2 i = floor(p), f = fract(p);
    f = f * f * f * (f * (f * 6. - 15.) + 10.);
    vec2 a = mod(i, period), b = mod(i + 1., period);
    return mix(mix(roll(a, seed), roll(vec2(b.x, a.y), seed), f.x),
      mix(roll(vec2(a.x, b.y), seed), roll(b, seed), f.x), f.y);
  }
  float grains(vec2 p, vec2 period, float seed) {
    float sum = 0., amplitude = .5;
    for (int i = 0; i < 6; i++) {
      sum += grain(p, period, seed + float(i)) * amplitude;
      p *= 2.; period *= 2.; amplitude *= .5;
    }
    return sum;
  }
  // Celdas: qué tan lejos queda el borde, qué tan cerca el centro, hacia dónde está y cuál es.
  struct Cell { float edge, near; vec2 to, id; };
  Cell cellAt(vec2 p, vec2 period, float seed) {
    vec2 i = floor(p), f = fract(p), second = vec2(9.);
    Cell found = Cell(0., 9., vec2(0.), vec2(0.));
    float runner = 9.;
    for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {
      vec2 o = vec2(x, y), id = mod(i + o, period);
      vec2 v = o + vec2(roll(id, seed), roll(id, seed + 1.)) - f;
      float d = dot(v, v);
      if (d < found.near) {
        runner = found.near; second = found.to;
        found.near = d; found.to = v; found.id = id;
      } else if (d < runner) { runner = d; second = v; }
    }
    found.edge = (runner - found.near) / max(length(second - found.to), .1);
    return found;
  }
  // Cada bloque queda inclinado hacia su lado, como piedra partida.
  float facet(Cell cell, float seed) {
    return dot(cell.to, vec2(roll(cell.id, seed), roll(cell.id, seed + 1.)) - .5) + roll(cell.id, seed + 2.) * .4;
  }`;
