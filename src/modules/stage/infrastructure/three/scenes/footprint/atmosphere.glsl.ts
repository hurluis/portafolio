/** Amanecer con aire húmedo: color del cielo y neblina pegada al suelo, dorada hacia el sol. */
export const ATMOSPHERE_GLSL = /* glsl */ `
  uniform vec3 sun;
  uniform float day, haze;
  const vec3 SUNLIGHT = vec3(1., .60, .31);

  vec3 skyBase(vec3 dir) {
    float up = max(dir.y, 0.), toSun = max(dot(dir, sun), 0.), near = pow(toSun, 13.);
    vec3 horizon = mix(vec3(.115, .150, .185), vec3(.62, .33, .16), near * .8 + .1 * day);
    vec3 middle = mix(vec3(.060, .100, .160), vec3(.17, .17, .21), near);
    vec3 color = mix(horizon, middle, smoothstep(0., .17, up));
    color = mix(color, vec3(.022, .042, .09), smoothstep(.08, .75, up));
    return color * mix(.38, 1., day);
  }

  vec3 skyColor(vec3 dir) {
    float toSun = max(dot(dir, sun), 0.);
    float glow = pow(toSun, 20.) * .16 + pow(toSun, 220.) * .7;
    return skyBase(dir) + SUNLIGHT * glow * mix(.3, 1., day);
  }

  vec3 throughAir(vec3 color, vec3 at) {
    vec3 dir = at - cameraPosition;
    float distance_ = length(dir);
    dir /= distance_;
    float far = max(distance_ - 3., 0.), k = .42, up = abs(dir.y) < .001 ? .001 : dir.y;
    float low = exp(-max(cameraPosition.y, 0.) * k) * (1. - exp(-far * up * k)) / (up * k);
    float fog = 1. - exp(-(far * .0075 + low * .034 * haze));
    vec3 air = skyBase(normalize(vec3(dir.x, max(dir.y, .03), dir.z)));
    air += SUNLIGHT * pow(max(dot(dir, sun), 0.), 12.) * .07 * day;
    return mix(color, air * vec3(.66, .74, .78), clamp(fog, 0., 1.));
  }`;

/** El viento cruza el campo en oleadas. */
export const WIND_GLSL = /* glsl */ `
  vec2 wind(vec2 at, float seed) {
    float gust = noise(at * .38 + vec2(time * .5, time * .24));
    float flutter = noise(at * 1.7 + vec2(time * 1.1, -time * .4));
    return vec2(.8, .34) * ((gust - .36) * 1.05 + (flutter - .5) * .3)
      + sin(time * 2.3 + seed * 40.) * .035;
  }`;
