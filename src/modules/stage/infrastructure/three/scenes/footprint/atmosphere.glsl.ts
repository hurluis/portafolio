/** Amanecer con aire húmedo: el cielo ya calculado, las nubes y la neblina pegada al suelo. */
export const ATMOSPHERE_GLSL = /* glsl */ `
  uniform sampler2D skyMap;
  uniform vec3 sun, sunlight;
  uniform float day, haze;

  // El mapa del cielo guarda más detalle cerca del sol y del horizonte.
  vec3 skyBase(vec3 dir) {
    float turn = acos(clamp(dot(normalize(dir.xz + 1e-5), normalize(sun.xz)), -1., 1.)) / 3.14159265;
    return textureLod(skyMap, vec2(sqrt(turn), sqrt(clamp((dir.y + .05) / 1.05, 0., 1.))), 0.).rgb;
  }
  vec3 skyColor(vec3 dir) {
    float toSun = max(dot(dir, sun), 0.);
    return skyBase(dir) + sunlight * (pow(toSun, 60.) * .26 + pow(toSun, 700.) * .9) * mix(.2, 1., day);
  }

  vec3 throughAir(vec3 color, vec3 at) {
    vec3 dir = at - cameraPosition;
    float distance_ = length(dir);
    dir /= distance_;
    float far = max(distance_ - 3., 0.), k = .42, up = abs(dir.y) < .001 ? .001 : dir.y;
    float low = exp(-max(cameraPosition.y, 0.) * k) * (1. - exp(-far * up * k)) / (up * k);
    float fog = 1. - exp(-(far * .0030 + low * .012 * haze));
    // La bruma refleja el cielo de arriba, que es azul, y solo se entibia de cara al sol.
    vec3 air = skyBase(normalize(vec3(dir.x, max(dir.y, .30), dir.z)));
    air += sunlight * pow(max(dot(dir, sun), 0.), 12.) * .10 * day;
    return mix(color, air * vec3(.74, .80, .84), clamp(fog, 0., 1.));
  }

  /** Perspectiva aérea del fiordo: el azul del aire tapa primero lo lejano. */
  vec3 fjordAir(vec3 color, vec3 at, float mist) {
    vec3 dir = at - cameraPosition;
    float distance_ = length(dir);
    dir /= distance_;
    vec3 air = skyBase(normalize(vec3(dir.x, max(dir.y, 0.) + .16, dir.z)));
    air += sunlight * pow(max(dot(dir, sun), 0.), 10.) * .30 * day;
    float far = 1. - exp(-max(distance_ - 45., 0.) * mix(.0066, .0024, smoothstep(.2, .45, sun.y)));
    return mix(color, air, max(far, mist));
  }`;

/** El viento cruza el campo en oleadas. */
export const WIND_GLSL = /* glsl */ `
  vec2 wind(vec2 at, float seed) {
    float gust = noise(at * .38 + vec2(time * .5, time * .24));
    float flutter = noise(at * 1.7 + vec2(time * 1.1, -time * .4));
    return vec2(.8, .34) * ((gust - .36) * 1.05 + (flutter - .5) * .3)
      + sin(time * 2.3 + seed * 40.) * .035;
  }`;
