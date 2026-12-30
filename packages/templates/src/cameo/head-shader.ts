export const HEAD_VERTEX = `
attribute vec2 a;
varying vec2 vUv;
void main() {
  vUv = vec2(a.x * 0.5 + 0.5, 0.5 - a.y * 0.5);
  gl_Position = vec4(a, 0.0, 1.0);
}`;

/**
 * A picture of a head, turned by moving near parts further than far ones, with eyes drawn onto
 * the visible white. A blink pulls the skin above the eye down over it.
 */
export const HEAD_FRAGMENT = `
precision highp float;
varying vec2 vUv;
uniform sampler2D uFace;
uniform sampler2D uMap;
uniform vec4 uEyes;    // left x, left y, right x, right y
uniform vec2 uLids;    // where each lid ends when the eye is open
uniform float uRadius; // of an eye, as a share of the width
uniform float uTall;   // height divided by width
uniform vec2 uTurn;
uniform vec2 uGaze;
uniform float uBlink;
uniform vec3 uIris;
uniform vec3 uSkins[2]; // the colour of each lid
uniform bool uIsPlain; // an eye without rays, whose lid takes its colour from the picture

float disc(float far, float radius) {
  return 1.0 - smoothstep(radius - 0.035, radius + 0.035, far);
}

float grain(float x) {
  float i = floor(x);
  float a = fract(sin(i * 127.1) * 43758.5);
  float b = fract(sin((i + 1.0) * 127.1) * 43758.5);
  return mix(a, b, smoothstep(0.0, 1.0, x - i));
}

/** A coloured ring with rays, dark at its rim, lit from below as light falls through it. */
vec3 irisAt(vec2 d, float far) {
  float turn = atan(d.y, d.x) * 9.0;
  float rays = 0.55 * grain(turn + 40.0) + 0.45 * grain(turn * 2.7 + 90.0);
  vec3 tint = uIris * mix(0.9, 1.4, rays * smoothstep(0.62, 0.36, far));
  tint = mix(tint, tint * 1.3 + 0.02, smoothstep(-0.1, 0.55, d.y));
  tint *= mix(0.6, 1.0, smoothstep(-0.6, -0.05, d.y));
  return tint * mix(1.0, 0.28, smoothstep(0.48, 0.62, far));
}

/** The eye with rays in it. "q" is the place on the eye, "at" where it looks. */
vec3 richEye(vec3 eye, vec2 q, vec2 at, float far) {
  eye = mix(eye, irisAt(q - at, far), disc(far, 0.62));
  eye = mix(eye, vec3(0.035, 0.028, 0.024), disc(far, 0.34));
  // What shines on the eye stays where the light is, while the iris moves under it.
  vec2 g = q - at * 0.75;
  eye += vec3(0.16) * smoothstep(0.42, 0.1, length(g * vec2(0.8, 1.6) - vec2(0.05, 0.62))) * disc(far, 0.62);
  eye = mix(eye, vec3(1.0), disc(length((g - vec2(-0.2, -0.23)) * vec2(1.0, 0.88)), 0.13));
  return mix(eye, vec3(1.0), 0.5 * disc(length(g - vec2(0.21, 0.2)), 0.05));
}

/** The eye of the founder's two characters. */
vec3 plainEye(vec3 eye, vec2 q, vec2 at, float far) {
  vec3 iris = mix(uIris * 1.5, uIris * 0.5, smoothstep(0.32, 0.62, far));
  iris *= 0.8 + 0.45 * smoothstep(-0.5, 0.6, q.y - at.y);
  eye *= 0.86 + 0.14 * smoothstep(-0.75, -0.2, q.y);
  eye = mix(eye, iris, disc(far, 0.62));
  eye = mix(eye, vec3(0.035, 0.028, 0.024), disc(far, 0.37));
  eye = mix(eye, vec3(1.0), disc(length(q - at - vec2(-0.2, -0.22)), 0.115));
  return mix(eye, vec3(1.0), 0.45 * disc(length(q - at - vec2(0.2, 0.2)), 0.05));
}

void main() {
  vec2 p = vUv;
  for (int i = 0; i < 4; i++) p = vUv - uTurn * (texture2D(uMap, p).r - 0.62);
  if (p.x < 0.0 || p.y < 0.0 || p.x > 1.0 || p.y > 1.0) { gl_FragColor = vec4(0.0); return; }

  vec4 face = texture2D(uFace, p);
  float white = smoothstep(0.3, 0.7, texture2D(uMap, p).g) * face.a;
  bool isRight = p.x > (uEyes.x + uEyes.z) * 0.5;
  vec2 middle = isRight ? uEyes.zw : uEyes.xy;
  float lid = isRight ? uLids.y : uLids.x;
  vec2 q = vec2(p.x - middle.x, (p.y - middle.y) * uTall) / uRadius;

  vec2 at = uGaze * vec2(0.33, 0.26);
  float far = length(q - at);
  vec3 eye = uIsPlain ? plainEye(face.rgb, q, at, far) : richEye(face.rgb, q, at, far);

  // The edge of the lid on its way down, a little lower in the middle of the eye.
  float open = (lid - middle.y) * uTall / uRadius - 0.12;
  float edge = mix(open, 1.12, uBlink) + 0.2 * uBlink * (1.0 - q.x * q.x) - 0.2 * uBlink;
  float shut = (1.0 - smoothstep(edge - 0.03, edge + 0.03, q.y)) * step(0.001, uBlink);
  vec3 skin = isRight ? uSkins[1] : uSkins[0];
  skin *= 1.06 - 0.3 * q.x * q.x + 0.1 * smoothstep(0.5, -0.6, length(q - vec2(-0.2, 0.0)));
  if (uIsPlain) skin = texture2D(uFace, vec2(p.x, lid - 0.2 * uRadius / uTall)).rgb;
  float lash = smoothstep(0.13, 0.02, abs(q.y - edge)) * step(0.001, uBlink);
  vec3 lidded = mix(eye, skin * (0.96 - 0.1 * smoothstep(-0.4, 1.0, q.y)), shut);
  lidded = mix(lidded, vec3(0.05, 0.035, 0.03), lash * 0.85);

  gl_FragColor = vec4(mix(face.rgb, lidded, white), face.a);
}`;
