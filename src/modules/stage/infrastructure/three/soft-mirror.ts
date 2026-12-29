import * as THREE from "three";
import { Reflector } from "three/examples/jsm/objects/Reflector.js";
import { FullScreenQuad } from "three/examples/jsm/postprocessing/Pass.js";

/** Ruido que empata en los bordes, para que la textura se pueda repetir. */
export const TILED_NOISE_GLSL = /* glsl */ `
  float hash(vec2 p) {
    p = fract(p * vec2(123.34, 456.21));
    p += dot(p, p + 45.32);
    return fract(p.x * p.y);
  }
  float tiled(vec2 p, vec2 period) {
    vec2 i = floor(p), f = fract(p);
    f = f * f * f * (f * (f * 6. - 15.) + 10.);
    vec4 k = vec4(mod(i, period), mod(i + 1., period));
    return mix(mix(hash(k.xy), hash(k.zy), f.x), mix(hash(k.xw), hash(k.zw), f.x), f.y);
  }`;

/** Calcula una textura una sola vez, en la tarjeta gráfica. */
function bakeSurface(
  renderer: THREE.WebGLRenderer,
  resolution: number,
  fragmentShader: string,
): THREE.Texture {
  const target = new THREE.WebGLRenderTarget(resolution, resolution, {
    depthBuffer: false,
    generateMipmaps: true,
    minFilter: THREE.LinearMipmapLinearFilter,
    wrapS: THREE.RepeatWrapping,
    wrapT: THREE.RepeatWrapping,
    anisotropy: 8,
  });
  const material = new THREE.ShaderMaterial({
    defines: { RESOLUTION: resolution.toFixed(1) },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() { vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }`,
    fragmentShader,
  });
  const quad = new FullScreenQuad(material);
  renderer.setRenderTarget(target);
  quad.render(renderer);
  renderer.setRenderTarget(null);
  material.dispose();
  quad.dispose();
  target.texture.addEventListener("dispose", () => target.dispose());
  return target.texture;
}

export interface SoftMirrorOptions {
  readonly width: number;
  readonly depth: number;
  readonly compact: boolean;
  readonly material: THREE.MeshStandardMaterial;
  /** Sombreador que calcula `surface`: normal en rojo y verde, aspereza en azul y tono al final. */
  readonly bake: string;
  /** Cuántas veces más fina que el reflejo es esa textura. */
  readonly detail?: number;
  readonly uniforms?: Record<string, THREE.IUniform>;
  readonly glsl: {
    readonly declare?: string;
    /** Lee `surface` en `vAt`; deja `wear` y `slope`, y el color en `diffuseColor`. */
    readonly look: string;
    readonly roughness: string;
    /** Suma el reflejo a `outgoingLight`, con `reflection(radio, nivel)`. */
    readonly reflect: string;
  };
}

/** Un plano horizontal que refleja la escena según su aspereza, y que también recibe luz y sombra. */
export function softMirror(renderer: THREE.WebGLRenderer, options: SoftMirrorOptions): THREE.Mesh {
  const { width, depth, compact, material, bake, detail = 1, glsl } = options;
  const resolution = compact ? 512 : 1024;
  const plane = new Reflector(new THREE.PlaneGeometry(width, depth), {
    textureWidth: resolution,
    textureHeight: Math.round(resolution * 0.7),
    clipBias: 0.003,
    multisample: 0,
  });
  const mirror = plane.getRenderTarget().texture;
  mirror.generateMipmaps = true;
  mirror.minFilter = THREE.LinearMipmapLinearFilter;

  // El reflector trae un material sin luces: se cambia por uno físico que lee el mismo reflejo.
  const plain = plane.material as THREE.ShaderMaterial;
  const surface = bakeSurface(renderer, resolution * detail, bake);
  const uniforms = {
    ...options.uniforms,
    mirror: { value: mirror },
    surface: { value: surface },
    textureMatrix: { value: plain.uniforms["textureMatrix"]?.value as THREE.Matrix4 },
  };
  plain.dispose();
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = shader.vertexShader
      .replace(
        "#include <common>",
        /* glsl */ `#include <common>
        uniform mat4 textureMatrix;
        varying vec4 vMirror;
        varying vec3 vAt;`,
      )
      .replace(
        "#include <project_vertex>",
        /* glsl */ `#include <project_vertex>
        vMirror = textureMatrix * vec4(position, 1.);
        vAt = (modelMatrix * vec4(position, 1.)).xyz;`,
      );
    shader.fragmentShader = shader.fragmentShader
      .replace(
        "#include <common>",
        /* glsl */ `#include <common>
        uniform sampler2D mirror, surface;
        varying vec4 vMirror;
        varying vec3 vAt;
        // Ocho lecturas en disco, alargadas hacia la cámara: donde la superficie es áspera, se abre.
        vec3 reflection(vec2 slope, float radius, float level) {
          vec2 spot = vMirror.xy / vMirror.w + slope * .014;
          float turn = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715)))) * 6.283;
          vec3 seen = vec3(0.);
          for (int i = 0; i < 8; i++) {
            vec2 tap = vec2(cos(turn) * .6, sin(turn) * 2.) * sqrt((float(i) + .5) / 8.) * radius;
            seen += min(textureLod(mirror, spot + tap, level).rgb, vec3(4.));
            turn += 2.39996;
          }
          return seen / 8.;
        }
        ${glsl.declare ?? ""}`,
      )
      .replace("#include <map_fragment>", glsl.look)
      .replace("#include <roughnessmap_fragment>", `float roughnessFactor = ${glsl.roughness};`)
      .replace(
        "#include <normal_fragment_maps>",
        "normal = normalize((viewMatrix * vec4(normalize(vec3(slope.x, 1., slope.y)), 0.)).xyz);",
      )
      .replace(
        "#include <opaque_fragment>",
        /* glsl */ `
        vec3 look = normalize(vAt - cameraPosition);
        float fresnel = .04 + .96 * pow(1. - max(-look.y, 0.), 5.);
        ${glsl.reflect}
        #include <opaque_fragment>`,
      );
  };
  material.addEventListener("dispose", () => surface.dispose());
  plane.material = material;
  plane.receiveShadow = true;
  plane.rotation.x = -Math.PI / 2;
  return plane;
}
