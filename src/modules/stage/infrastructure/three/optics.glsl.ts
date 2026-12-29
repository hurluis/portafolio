import { FXAAShader } from "three/examples/jsm/shaders/FXAAShader.js";

/** Las pasadas de la cámara, en el orden en que se hacen. */
export const VERTEX = /* glsl */ `
  varying vec2 vUv;
  void main() { vUv = uv; gl_Position = vec4(position.xy, 1., 1.); }`;

const DEPTH_GLSL = /* glsl */ `
  uniform sampler2D depthMap;
  uniform float near, far;
  float metres(vec2 uv) {
    float d = texture2D(depthMap, uv).r;
    return near * far / (far - d * (far - near));
  }`;

// Oclusión ambiental por horizontes (GTAO): por cada punto mira qué tanto lo tapan sus vecinos.
export const OCCLUDE = /* glsl */ `
  varying vec2 vUv;
  uniform mat4 lens;
  uniform vec2 size;
  uniform float focus, occlusion;
  ${DEPTH_GLSL}
  const float HALF_PI = 1.5707963;
  vec3 pointAt(vec2 uv) {
    vec2 ray = (uv * 2. - 1. + vec2(lens[2][0], lens[2][1])) / vec2(lens[0][0], lens[1][1]);
    return vec3(ray, -1.) * metres(uv);
  }
  // La normal sale de la profundidad: usa el vecino más parecido, para no doblarse en los bordes.
  vec3 normalAt(vec3 p) {
    vec2 px = 2. / size;
    vec3 r = pointAt(vUv + vec2(px.x, 0.)) - p, l = p - pointAt(vUv - vec2(px.x, 0.));
    vec3 u = pointAt(vUv + vec2(0., px.y)) - p, d = p - pointAt(vUv - vec2(0., px.y));
    return normalize(cross(abs(r.z) < abs(l.z) ? r : l, abs(u.z) < abs(d.z) ? u : d));
  }
  void main() {
    float depth = metres(vUv);
    gl_FragColor = vec4(1., depth, 0., 1.);
    if (occlusion <= 0. || depth > far * .5) return;
    float reach = focus * .055, onScreen = min(reach * lens[1][1] * .5 / depth, .16);
    // De lejos la sombra mide menos que un píxel y solo quedaría el error de la profundidad.
    float worth = smoothstep(4., 14., onScreen * size.y);
    if (worth <= 0.) return;
    vec3 p = pointAt(vUv), v = normalize(-p), n = normalAt(p);
    float noise = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715))));
    float open = 0.;
    for (int s = 0; s < SLICES; s++) {
      float turn = (float(s) + noise) * 3.14159265 / float(SLICES);
      vec3 along = vec3(cos(turn), sin(turn), 0.), axis = normalize(cross(along, v));
      vec3 flat_ = n - axis * dot(n, axis);
      float weight = max(length(flat_), 1e-4), cosine = clamp(dot(flat_, v) / weight, 0., 1.);
      float lean = sign(dot(along - v * dot(along, v), flat_)) * acos(cosine);
      for (int side = -1; side <= 1; side += 2) {
        float lowest = cos(lean + float(side) * HALF_PI), horizon = lowest;
        for (int i = 0; i < STEPS; i++) {
          float k = (float(i) + fract(noise * 7. + float(s) * .37)) / float(STEPS);
          vec2 at = vUv + along.xy * vec2(size.y / size.x, 1.) * onScreen * float(side) * (k * k + .008);
          vec3 toward = pointAt(at) - p;
          float away = length(toward);
          float near_ = 1. - smoothstep(reach * .45, reach, away);
          horizon = max(horizon, mix(lowest, dot(toward / max(away, 1e-5), v), near_));
        }
        float h = lean + clamp(float(side) * acos(clamp(horizon, -1., 1.)) - lean, -HALF_PI, HALF_PI);
        open += weight * .25 * (cosine + 2. * h * sin(lean) - cos(2. * h - lean));
      }
    }
    gl_FragColor.r = mix(1., clamp(open / float(SLICES), 0., 1.), worth);
  }`;

// Quita el ruido de la oclusión sin pasar por encima de los bordes.
export const SMOOTH_OCCLUSION = /* glsl */ `
  varying vec2 vUv;
  uniform sampler2D shade;
  uniform vec2 size;
  void main() {
    vec2 px = 2. / size;
    float depth = texture2D(shade, vUv).g, sum = 0., total = 0.;
    for (int y = -2; y <= 2; y++) for (int x = -2; x <= 2; x++) {
      vec2 tap = texture2D(shade, vUv + vec2(x, y) * px).rg;
      float weight = exp(-abs(tap.g - depth) / depth * 90.);
      sum += tap.r * weight;
      total += weight;
    }
    gl_FragColor = vec4(sum / total, 0., 0., 1.);
  }`;

// La sombra de los rincones no apaga lo que tiene luz propia.
const SHADED_GLSL = /* glsl */ `
  uniform sampler2D sharp, corners;
  uniform float occlusion;
  vec3 shaded(vec2 uv) {
    // En un triángulo diminuto el color puede salir negativo, y el desenfoque haría de él una mancha.
    vec3 color = clamp(texture2D(sharp, uv).rgb, 0., 400.);
    float bright = smoothstep(.9, 2.6, dot(color, vec3(.2126, .7152, .0722)));
    return color * mix(1., texture2D(corners, uv).r, occlusion * (1. - bright));
  }`;

// Desenfoque de lente real: crece con la distancia al plano enfocado. Un punto del borde cuenta como
// parte del objeto más cercano; si se tomara por fondo, el objeto dejaría un contorno fantasma.
export const DOWNSAMPLE = /* glsl */ `
  varying vec2 vUv;
  uniform vec2 size;
  uniform float focus, aperture;
  ${DEPTH_GLSL}
  ${SHADED_GLSL}
  float circleOfConfusion(float z) {
    return clamp(aperture * (z - focus) / max(z, .001), -1., 1.);
  }
  void main() {
    vec2 px = 1. / size;
    float nearest = metres(vUv), total = 0.;
    vec3 sum = vec3(0.);
    for (int i = 0; i < 4; i++) {
      vec2 corner = vec2(i & 1, i >> 1) * 2. - 1.;
      nearest = min(nearest, metres(vUv + corner * px * 1.5));
      vec3 tap = min(shaded(vUv + corner * px * .5), vec3(24.));
      float weight = 1. / (1. + max(tap.r, max(tap.g, tap.b)));
      sum += tap * weight;
      total += weight;
    }
    gl_FragColor = vec4(sum / total, circleOfConfusion(nearest));
  }`;

// Un solo recorrido en espiral (Gustafsson): lo cercano desborda sobre lo nítido y lo nítido no
// mancha el fondo.
export const BLUR = /* glsl */ `
  varying vec2 vUv;
  uniform sampler2D half_;
  uniform vec2 size;
  uniform float blurRadius;
  void main() {
    vec4 center = texture2D(half_, vUv);
    float own = abs(center.a) * blurRadius, r = STEP, front = 0., n = 1., angle = 0.;
    vec3 sum = center.rgb;
    vec2 pixel = 2. / size;
    for (int i = 0; i < 160; i++) {
      if (r >= blurRadius) break;
      angle += 2.39996323;
      vec4 tap = texture2D(half_, vUv + vec2(cos(angle), sin(angle)) * pixel * r);
      float reach = abs(tap.a) * blurRadius;
      if (tap.a > center.a) reach = min(reach, own * 2.);
      float m = smoothstep(r - .7, r + .7, reach);
      sum += mix(sum / n, tap.rgb, m);
      front += m * step(tap.a, center.a - .03) * step(tap.a, 0.);
      n += 1.;
      r += STEP / r;
    }
    gl_FragColor = vec4(sum / n, max(smoothstep(.35, 1.5, own), clamp(front / n * 2.4, 0., 1.)));
  }`;

export const SUN_RAYS = /* glsl */ `
  varying vec2 vUv;
  uniform sampler2D blurred, depthMap;
  uniform vec3 sun;
  void main() {
    vec3 color = texture2D(blurred, vUv).rgb, rays = vec3(0.);
    if (sun.z > .001) {
      vec2 stride = (sun.xy - vUv) / 28. * .9;
      vec2 at = vUv + stride * fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453);
      float fade = 1.;
      for (int i = 0; i < 28; i++) {
        float sky = step(.99999, texture2D(depthMap, at).r);
        rays += min(texture2D(blurred, at).rgb, vec3(6.)) * sky * fade;
        fade *= .955;
        at += stride;
      }
      rays *= sun.z / 28.;
      // Puntas de luz: el diafragma del lente abre el sol en rayos mientras no lo tape un cerro.
      vec2 away = (vUv - sun.xy) * vec2(textureSize(blurred, 0)) / float(textureSize(blurred, 0).y);
      float seen = 0., turn = atan(away.y, away.x), reach = length(away);
      for (int i = 0; i < 6; i++) {
        vec2 edge = vec2(cos(float(i) * 1.05), sin(float(i) * 1.05)) * .009;
        seen += step(.99999, texture2D(depthMap, sun.xy + edge).r) / 6.;
      }
      float points = pow(abs(cos(turn * 4.5 + .35)), 22.) * (.65 + .35 * sin(turn * 3. + 1.));
      rays += min(texture2D(blurred, sun.xy).rgb, vec3(3.)) * points * exp(-reach * 8.) * seen * sun.z * .14;
    }
    gl_FragColor = vec4(color + rays * 6., 1.);
  }`;

const RANDOM_GLSL = /* glsl */ `
  uniform float time;
  float random(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233)) + time) * 43758.5453); }`;

// El obturador queda abierto un momento: lo que la cámara recorre en ese tiempo sale barrido.
export const EXPOSE = /* glsl */ `
  varying vec2 vUv;
  uniform sampler2D blurred, depthMap;
  uniform mat4 before;
  uniform vec2 size;
  uniform float aperture, shutter;
  ${SHADED_GLSL}
  ${RANDOM_GLSL}
  vec3 through(vec2 uv) {
    vec3 color = shaded(uv);
    if (aperture <= .0001) return color;
    vec4 soft = texture2D(blurred, uv);
    return mix(color, soft.rgb, soft.a);
  }
  void main() {
    vec3 color = through(vUv);
    if (shutter > 0.) {
      vec4 was = before * vec4(vec3(vUv, texture2D(depthMap, vUv).r) * 2. - 1., 1.);
      vec2 path = (vUv - (was.xy / was.w * .5 + .5)) * shutter;
      float pixels = length(path * size), longest = size.y * .035;
      if (pixels > 1.) {
        path *= min(1., longest / pixels);
        float start = random(vUv) - .5;
        for (int i = 0; i < SWEEP; i++)
          color += through(vUv + path * ((float(i) + .5 + start) / float(SWEEP) - .5));
        color /= float(SWEEP) + 1.;
      }
    }
    gl_FragColor = vec4(color, 1.);
  }`;

export const DEVELOP = /* glsl */ `
  varying vec2 vUv;
  uniform sampler2D film, glow;
  uniform vec2 size;
  uniform vec3 sun;
  uniform float vignette, bloom, exposure, filmic;
  ${RANDOM_GLSL}
  #include <tonemapping_pars_fragment>
  void main() {
    vec2 e = vUv - .5;
    vec3 color = texture2D(film, vUv).rgb;

    // Aberración cromática: solo en las esquinas, como en un lente de verdad.
    float edge = dot(e, e) * .0032;
    color.r = texture2D(film, vUv + e * edge).r;
    color.b = texture2D(film, vUv - e * edge).b;

    // El halo se abre en cinco tamaños; los más anchos salen cálidos, como en la película.
    vec3 halo = vec3(0.);
    float turn = random(vUv) * 6.283;
    for (int i = 0; i < 5; i++) {
      float level = 1.5 + float(i);
      vec2 r = vec2(cos(turn + level * 2.4), sin(turn + level * 2.4)) * exp2(level) * 2. / size;
      vec3 ring = textureLod(glow, vUv + r, level).rgb + textureLod(glow, vUv - r, level).rgb;
      halo += ring * mix(vec3(1.), vec3(1.16, .97, .82), float(i) * .25);
    }
    color = mix(color, halo * .1, bloom + sun.z * .22);

    vec2 q = e * vec2(min(size.x / size.y, 1.7), 1.);
    color *= (1. - vignette * smoothstep(.2, 1.05, length(q))) * exposure;
    color = mix(NeutralToneMapping(color), ACESFilmicToneMapping(color), filmic);
    color = sRGBTransferOETF(vec4(color, 1.)).rgb;
    // Medio paso de ruido, para que los degradados oscuros no salgan por escalones.
    gl_FragColor = vec4(color + (random(vUv) - .5) / 255., 1.);
  }`;

// La copia final: suaviza los bordes ya revelados, porque un brillo intenso los deja en escalera, y
// después pone el grano.
const SMOOTH_EDGES = (FXAAShader.fragmentShader.split("void main()")[0] ?? "").replace(
  "_SubpixelBlending = 1.0",
  "_SubpixelBlending = .45",
);
export const PRINT = /* glsl */ `
  ${SMOOTH_EDGES}
  uniform vec2 size;
  uniform float grain, fade;
  ${RANDOM_GLSL}
  void main() {
    vec3 color = ApplyFXAA(tDiffuse, 1. / size, vUv).rgb;
    float speck = random(vUv * 1.7) + random(vUv * 2.3 + .7) - 1.;
    color += speck * grain * (1. - .6 * dot(color, vec3(.333)));
    gl_FragColor = vec4(mix(color, PAGE, fade), 1.);
  }`;
