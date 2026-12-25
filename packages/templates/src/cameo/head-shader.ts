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
uniform float uHasIris;

float disc(float far, float radius) {
  return 1.0 - smoothstep(radius - 0.035, radius + 0.035, far);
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
  vec3 iris = mix(uIris * 1.5, uIris * 0.5, smoothstep(0.32, 0.62, far));
  iris *= 0.8 + 0.45 * smoothstep(-0.5, 0.6, q.y - at.y);
  vec3 eye = face.rgb;
  eye *= 0.86 + 0.14 * smoothstep(-0.75, -0.2, q.y);
  eye = mix(eye, iris, disc(far, 0.62) * uHasIris);
  eye = mix(eye, vec3(0.035, 0.028, 0.024), disc(far, uHasIris > 0.5 ? 0.37 : 0.52));
  eye = mix(eye, vec3(1.0), disc(length(q - at - vec2(-0.2, -0.22)), 0.115));
  eye = mix(eye, vec3(1.0), 0.45 * disc(length(q - at - vec2(0.2, 0.2)), 0.05));

  // The edge of the lid on its way down, a little lower in the middle of the eye.
  float open = (lid - middle.y) * uTall / uRadius - 0.12;
  float edge = mix(open, 1.12, uBlink) + 0.2 * uBlink * (1.0 - q.x * q.x) - 0.2 * uBlink;
  float shut = (1.0 - smoothstep(edge - 0.03, edge + 0.03, q.y)) * step(0.001, uBlink);
  vec4 skin = texture2D(uFace, vec2(p.x, lid - 0.2 * uRadius / uTall));
  float lash = smoothstep(0.13, 0.02, abs(q.y - edge)) * step(0.001, uBlink);
  vec3 lidded = mix(eye, skin.rgb * (0.96 - 0.1 * smoothstep(-0.4, 1.0, q.y)), shut);
  lidded = mix(lidded, vec3(0.05, 0.035, 0.03), lash * 0.85);

  gl_FragColor = vec4(mix(face.rgb, lidded, white), face.a);
}`;
