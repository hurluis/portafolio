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
  uniform vec2 jitter;
  uniform float focus, occlusion, steady;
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
    // Si la escena junta cuadros, cada uno mira hacia un lado distinto y entre todos completan la vuelta.
    vec2 spot = gl_FragCoord.xy + steady * floor(jitter * 97.);
    float noise = fract(52.9829189 * fract(dot(spot, vec2(.06711056, .00583715))));
    float open = 0.;
    int slices = steady > 0. ? 1 : SLICES;
    for (int s = 0; s < slices; s++) {
      float turn = (float(s) + noise) * 3.14159265 / float(slices);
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
    gl_FragColor.r = mix(1., clamp(open / float(slices), 0., 1.), worth);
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
    vec4 seen = texture2D(sharp, uv);
    vec3 color = clamp(seen.rgb, 0., 400.);
    float bright = smoothstep(.9, 2.6, dot(color, vec3(.2126, .7152, .0722)));
    // El agua (alfa bajo) no tiene rincones: ahí la sombra solo dibujaría la malla de las olas.
    return color * mix(1., texture2D(corners, uv).r, occlusion * (1. - bright) * smoothstep(.3, .9, seen.a));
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
  uniform vec2 size, jitter;
  uniform float blurRadius, steady;
  void main() {
    vec4 center = texture2D(half_, vUv);
    // Si la escena junta cuadros, la espiral gira en cada uno y basta con la mitad de las muestras.
    float step_ = STEP * (1. + steady), turned = steady * (jitter.x * 13. + jitter.y * 29.);
    float own = abs(center.a) * blurRadius, r = step_, front = 0., n = 1., angle = turned;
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
      r += step_ / r;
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
        // Tantas muestras como puntos recorre: en un barrido corto las demás caerían en el mismo sitio.
        int taps = min(SWEEP, int(ceil(pixels)));
        for (int i = 0; i < taps; i++)
          color += through(vUv + path * ((float(i) + .5 + start) / float(taps) - .5));
        color /= float(taps) + 1.;
      }
    }
    gl_FragColor = vec4(color, 1.);
  }`;

export const DEVELOP = /* glsl */ `
  varying vec2 vUv;
  uniform sampler2D film, glow;
  uniform vec2 size;
  uniform vec3 sun;
  uniform float vignette, bloom, exposure, filmic, warmth;
  ${RANDOM_GLSL}
  #include <tonemapping_pars_fragment>
  // Etalonaje cálido: los verdes se tuestan, los azules se apagan, la sombra vira a rojo y la luz a oro.
  vec3 graded(vec3 color) {
    float green = max(color.g - max(color.r, color.b), 0.), blue = max(color.b - max(color.r, color.g), 0.);
    color += green * vec3(.62, -.10, -.05) + blue * vec3(.34, .06, -.34);
    float light = dot(color, vec3(.2126, .7152, .0722));
    vec3 tone = mix(vec3(1.26, .84, .78), vec3(1.10, .985, .80), smoothstep(.02, .55, light));
    color = color * tone + vec3(.010, .0015, .003) * (1. - smoothstep(0., .25, light));
    // Un poco más de contraste, para que la sombra pese.
    return mix(color, smoothstep(0., 1., color), .4);
  }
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
      float level = .5 + float(i);
      vec2 r = vec2(cos(turn + level * 2.4), sin(turn + level * 2.4)) * exp2(level) * 4. / size;
      vec3 ring = textureLod(glow, vUv + r, level).rgb + textureLod(glow, vUv - r, level).rgb;
      halo += ring * mix(vec3(1.), vec3(1.16, .97, .82), float(i) * .25);
    }
    color = mix(color, halo * .1, bloom + sun.z * .22);

    vec2 q = e * vec2(min(size.x / size.y, 1.7), 1.);
    color *= (1. - vignette * smoothstep(.2, 1.05, length(q))) * exposure;
    color = mix(NeutralToneMapping(color), ACESFilmicToneMapping(color), filmic);
    color = mix(color, graded(color), warmth);
    color = sRGBTransferOETF(vec4(color, 1.)).rgb;
    // Medio paso de ruido, para que los degradados oscuros no salgan por escalones.
    gl_FragColor = vec4(color + (random(vUv) - .5) / 255., 1.);
  }`;

// Junta este cuadro con los anteriores. Cada uno se dibujó corrido menos de un píxel, así que entre varios
// muestran detalles que uno solo no alcanza; por eso la salida puede ser más grande que lo dibujado.
export const STEADY = /* glsl */ `
  varying vec2 vUv;
  uniform sampler2D tDiffuse, past, depthMap, sharp;
  uniform mat4 before;
  uniform vec2 size, paper, jitter;
  uniform float fresh;
  // Brillo y tono por aparte: así un borde claro no arrastra el color del vecino.
  vec3 split(vec3 c) { return vec3(dot(c, vec3(.25, .5, .25)), c.r * .5 - c.b * .5, dot(c, vec3(-.25, .5, -.25))); }
  vec3 join(vec3 c) { return vec3(c.x + c.y - c.z, c.x + c.z, c.x - c.y - c.z); }
  // Lee lo anterior con un filtro cúbico, que no lo va emborronando de cuadro en cuadro.
  vec4 recall(vec2 uv) {
    vec2 at = uv * paper, mid = floor(at - .5) + .5, f = at - mid;
    vec2 w0 = f * (-.5 + f * (1. - .5 * f)), w1 = 1. + f * f * (1.5 * f - 2.5);
    vec2 w2 = f * (.5 + f * (2. - 1.5 * f)), w3 = f * f * (.5 * f - .5), w12 = w1 + w2;
    vec2 p0 = (mid - 1.) / paper, p1 = (mid + w2 / w12) / paper, p3 = (mid + 2.) / paper;
    vec4 inner = texture2D(past, p1);
    vec4 sum = vec4(inner.rgb, 1.) * w12.x * w12.y;
    sum += vec4(texture2D(past, vec2(p1.x, p0.y)).rgb, 1.) * w12.x * w0.y;
    sum += vec4(texture2D(past, vec2(p0.x, p1.y)).rgb, 1.) * w0.x * w12.y;
    sum += vec4(texture2D(past, vec2(p3.x, p1.y)).rgb, 1.) * w3.x * w12.y;
    sum += vec4(texture2D(past, vec2(p1.x, p3.y)).rgb, 1.) * w12.x * w3.y;
    return vec4(clamp(sum.rgb / sum.a, 0., 1.), inner.a);
  }
  void main() {
    vec2 at = vUv * size + jitter, mid = floor(at) + .5;
    ivec2 edge = ivec2(size) - 1;
    vec3 sum = vec3(0.), mean = vec3(0.), spread = vec3(0.);
    float total = 0., nearest = 1.;
    vec2 front = mid;
    for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {
      vec2 spot = mid + vec2(x, y), away = spot - at;
      ivec2 texel = clamp(ivec2(spot), ivec2(0), edge);
      vec3 tap = split(texelFetch(tDiffuse, texel, 0).rgb);
      float weight = exp(-2.3 * dot(away, away)), z = texelFetch(depthMap, texel, 0).r;
      sum += tap * weight;
      total += weight;
      mean += tap / 9.;
      spread += tap * tap / 9.;
      if (z < nearest) { nearest = z; front = spot; }
    }
    vec3 now = sum / total;
    // De dónde venía este punto, según lo que se movió la cámara.
    vec2 from = (front - jitter) / size;
    vec4 was = before * vec4(vec3(from, nearest) * 2. - 1., 1.);
    vec2 back = vUv - (from - (was.xy / was.w * .5 + .5));
    vec2 off = (mid - at) * paper / size;
    // Mientras más cerca cayó la muestra de este punto, más vale.
    float worth = max(exp(-1.1 * dot(off, off)), .04);
    if (fresh > .5 || any(lessThan(back, vec2(0.))) || any(greaterThan(back, vec2(1.)))) {
      gl_FragColor = vec4(join(now), worth);
      return;
    }
    vec4 old = recall(back);
    // Lo que ya no se parece a lo de ahora se corrige, para que nada deje rastro.
    spread = sqrt(max(spread - mean * mean, 0.)) * 1.15 + .003;
    vec3 kept = split(old.rgb), apart = abs(kept - mean) / spread;
    float outside = max(apart.x, max(apart.y, apart.z));
    if (outside > 1.) kept = mean + (kept - mean) / outside;
    // Lo que se mueve solo, como el agua, trae su propia medida de cuánto se puede juntar.
    float longest = mix(1.5, 9., texelFetch(sharp, clamp(ivec2(mid), ivec2(0), edge), 0).a);
    // Lo cercano, que pasa rápido, se queda con lo recién dibujado: arrastrarlo lo ablanda.
    longest *= mix(1., .3, smoothstep(2., 14., length((vUv - back) * paper)));
    float had = min(old.a, longest) * mix(1., .45, clamp(outside - 1., 0., 1.));
    gl_FragColor = vec4(join(mix(kept, now, worth / (had + worth))), had + worth);
  }`;

// La copia final: suaviza los bordes ya revelados, porque un brillo intenso los deja en escalera, y
// después pone el grano.
const SMOOTH_EDGES = (FXAAShader.fragmentShader.split("void main()")[0] ?? "").replace(
  "_SubpixelBlending = 1.0",
  "_SubpixelBlending = .45",
);
export const PRINT = /* glsl */ `
  ${SMOOTH_EDGES}
  uniform sampler2D present;
  uniform vec2 size;
  uniform float grain, fade, steady;
  ${RANDOM_GLSL}
  // Realza el detalle según el contraste que ya hay, para no dejar halos en los bordes fuertes.
  vec3 crisp(ivec2 at) {
    vec3 c = texelFetch(present, at, 0).rgb, low = c, top = c, around = vec3(0.);
    for (int i = 0; i < 4; i++) {
      ivec2 side = ivec2(i == 0 ? 1 : i == 1 ? -1 : 0, i == 2 ? 1 : i == 3 ? -1 : 0);
      vec3 tap = texelFetch(present, clamp(at + side, ivec2(0), textureSize(present, 0) - 1), 0).rgb;
      low = min(low, tap);
      top = max(top, tap);
      around += tap;
    }
    vec3 pull = -sqrt(clamp(min(low, 1. - top) / max(top, 1e-3), 0., 1.)) * .19;
    return clamp((c + around * pull) / (1. + 4. * pull), 0., 1.);
  }
  void main() {
    vec3 color = steady > 0. ? crisp(ivec2(gl_FragCoord.xy)) : ApplyFXAA(tDiffuse, 1. / size, vUv).rgb;
    float speck = random(vUv * 1.7) + random(vUv * 2.3 + .7) - 1.;
    color += speck * grain * (1. - .6 * dot(color, vec3(.333)));
    gl_FragColor = vec4(mix(color, PAGE, fade), 1.);
  }`;
