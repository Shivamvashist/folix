/** Covers the target with one triangle. */
export const VERTEX_SHADER = 'attribute vec2 a; void main() { gl_Position = vec4(a, 0.0, 1.0); }';

/**
 * Draws cloth, thread by thread. Every pixel works out which lengthwise (warp) and crosswise
 * (weft) thread it falls on, asks the draft which of the two is on top, and shades that one as
 * a small twisted cylinder that dips where it goes under its neighbour.
 */
export const FRAGMENT_SHADER = `
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif

uniform vec2 uSize;         // pixels
uniform float uPitch;       // pixels per thread
uniform vec2 uGrid;         // threads across, threads down
uniform vec2 uFell;         // rows woven so far, bare rows below them
uniform float uPinked;      // size of the cut teeth along the edges, 0 for a straight edge
uniform float uDrape;       // how much the cloth rolls in the light
uniform float uHasFigure;
uniform vec3 uFigureInk;
uniform sampler2D uFigure;  // alpha above half: the figure, one texel per crossing
uniform sampler2D uPress;   // rg: threads pushed aside, b: hills, a: brushed nap
uniform float uPressReach;
uniform sampler2D uWarp;
uniform float uWarpCount;
uniform sampler2D uWeft;
uniform float uWeftCount;
uniform sampler2D uDraft;
uniform vec2 uDraftSize;

float hash(float n) { return fract(sin(n * 127.1) * 43758.5453); }
float grain(vec2 p) { return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5453); }

vec3 yarn(sampler2D threads, float index, float count) {
  return texture2D(threads, vec2((mod(index, count) + 0.5) / count, 0.5)).rgb;
}

float figureAt(vec2 cell) {
  if (uHasFigure < 0.5 || cell.x < 0.0 || cell.y < 0.0 || cell.x >= uGrid.x || cell.y >= uGrid.y) return 0.0;
  return step(0.5, texture2D(uFigure, (cell + 0.5) / uGrid).a);
}

/** 1 when the warp is on top. A figure is satin: the weft floats over seven and dips under one. */
float warpOnTop(vec2 cell) {
  if (figureAt(cell) > 0.5) return step(mod(cell.x * 3.0 + cell.y, 8.0), 0.5);
  return step(0.5, texture2D(uDraft, (mod(cell, uDraftSize) + 0.5) / uDraftSize).a);
}

/** Distance from the pinked edge, in pixels: positive inside the cloth. */
float insideEdge(vec2 p) {
  if (uPinked <= 0.0) return 1.0;
  vec2 teeth = abs(mod(p, uPinked) - uPinked * 0.5);
  float sides = min(p.x, uSize.x - p.x) - teeth.y;
  float ends = min(p.y, uSize.y - p.y) - teeth.x;
  return min(sides, ends);
}

void main() {
  vec2 p = vec2(gl_FragCoord.x, uSize.y - gl_FragCoord.y);
  vec2 uv = p / uSize;
  vec4 press = texture2D(uPress, uv) - 0.50196;
  vec2 q = p / uPitch - press.xy * 2.0 * uPressReach;
  // No thread is perfectly straight.
  q.x += 0.07 * sin(q.y * 0.55 + hash(floor(q.x)) * 6.28);
  q.y += 0.05 * sin(q.x * 0.40 + hash(floor(q.y) + 9.0) * 6.28);
  vec2 cell = floor(q);
  vec2 f = fract(q) - 0.5;

  float row = floor(uFell.x);
  float woven = step(cell.y, row - 1.0);
  if (cell.y == row) {
    // The thread being laid right now, from alternate sides.
    float along = mod(row, 2.0) < 0.5 ? uv.x : 1.0 - uv.x;
    woven = step(along, fract(uFell.x));
  }

  float top = warpOnTop(cell);
  float across = top > 0.5 ? f.x : f.y;
  float along = top > 0.5 ? f.y : f.x;
  vec2 onward = top > 0.5 ? vec2(0.0, 1.0) : vec2(1.0, 0.0);
  float dip = abs(warpOnTop(cell + (along < 0.0 ? -onward : onward)) - top);
  float bend = dip * along * 2.0;
  float s = across * 2.0 / 0.95;
  float inside = 1.0 - smoothstep(0.86, 1.02, abs(s));

  if (woven < 0.5) {
    // Not woven yet: bare warp over a dark gap, fading out further down.
    float depth = (q.y - uFell.x) / max(uFell.y, 0.001);
    float bare = 1.0 - smoothstep(0.35, 1.0, depth);
    float w = f.x * 2.0 / 0.6;
    float thread = 1.0 - smoothstep(0.75, 1.0, abs(w));
    vec3 strand = yarn(uWarp, cell.x, uWarpCount);
    vec3 shade = mix(strand * 0.42, strand * (1.08 - 0.45 * abs(w + 0.25)), thread);
    float cut = smoothstep(-0.5, 0.5, insideEdge(p));
    gl_FragColor = vec4(shade * bare * cut, bare * cut);
    return;
  }

  float round = sqrt(max(0.0, 1.0 - s * s));
  vec3 normal = top > 0.5 ? vec3(s, bend * 0.75, round + 0.25) : vec3(bend * 0.75, s, round + 0.25);
  normal.xy += press.z * vec2(1.6, 2.4);
  normal = normalize(normal);
  vec3 toLight = normalize(vec3(-0.45, -0.62, 0.8));
  float diffuse = max(0.0, dot(normal, toLight));
  float shine = pow(max(0.0, dot(normal, normalize(toLight + vec3(0.0, 0.0, 1.0)))), 18.0);

  float figure = figureAt(cell);
  vec3 warpInk = yarn(uWarp, cell.x, uWarpCount);
  vec3 weftInk = yarn(uWeft, cell.y, uWeftCount);
  if (figure > 0.5) {
    weftInk = uFigureInk;
    // Where the figure is tied down, the ground thread sinks into it.
    warpInk = mix(uFigureInk, warpInk, 0.36);
  }
  vec3 ink = top > 0.5 ? warpInk : weftInk;
  vec3 below = top > 0.5 ? weftInk : warpInk;

  // Two plies twisted together, a little fluff, and no two dye lots alike.
  float id = top > 0.5 ? cell.x * 1.7 : cell.y * 2.3 + 50.0;
  float ply = sin((along * 2.2 + across * 1.4 + hash(id)) * 6.2832) * smoothstep(6.0, 12.0, uPitch);
  float roll = sin(uv.x * 7.0 + uv.y * 2.6 + sin(uv.y * 3.1) * 0.8) * 0.035
    + sin(uv.x * 2.3 - uv.y * 4.2 + 1.7) * 0.03;
  float light = 0.63 + 0.56 * diffuse + 0.045 * ply + 0.04 * (grain(floor(p * 0.75)) - 0.5);
  light *= 1.0 - 0.11 * abs(bend);
  light += roll * uDrape + press.z * 0.9 + press.w * 0.32;
  vec3 colour = ink * (0.92 + 0.08 * hash(id)) * light + shine * 0.06;
  colour = mix(below * 0.6, colour, inside);

  float cut = smoothstep(-0.5, 0.5, insideEdge(p));
  gl_FragColor = vec4(colour * cut, cut);
}
`;
