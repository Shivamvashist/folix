import type { AvatarId } from '@folix/schema';

import { AVATARS } from './avatar-data';
import { getAvatarUrl } from './avatars';
import { HEAD_FRAGMENT, HEAD_VERTEX } from './head-shader';

/** How a head is held: each from -1 to 1, except `blink`, from 0 (open) to 1 (shut). */
export type Pose = { turnX: number; turnY: number; gazeX: number; gazeY: number; blink: number };

/** How far the nearest part of a head moves against the furthest, as a share of the width. */
const REACH = 0.095;

type Painter = {
  /** Loads what a character needs. False when a picture is missing. */
  prepare: (id: AvatarId) => Promise<boolean>;
  /** Draws a head onto a 2D canvas, over the whole of it. False when it was not prepared here. */
  paint: (target: HTMLCanvasElement, id: AvatarId, pose: Pose) => boolean;
};

let shared: Painter | null = null;
let isUnavailable = false;

/**
 * The one painter of the page, made when the first head needs it: browsers allow only about
 * sixteen WebGL contexts. Null without WebGL, and then the plain pictures stay.
 */
export function getPainter(): Painter | null {
  if (!shared && !isUnavailable) {
    shared = createPainter();
    isUnavailable = shared === null;
  }
  return shared;
}

async function loadImage(url: string): Promise<HTMLImageElement> {
  const image = new Image();
  image.src = url;
  await image.decode();
  return image;
}

function toRgb(hex: string): [number, number, number] {
  const value = Number.parseInt(hex.slice(1), 16);
  return [((value >> 16) & 255) / 255, ((value >> 8) & 255) / 255, (value & 255) / 255];
}

function createPainter(): Painter | null {
  const canvas = document.createElement('canvas');
  const gl = canvas.getContext('webgl', { antialias: false, premultipliedAlpha: true });
  const program = gl?.createProgram();
  if (!gl || !program) return null;
  for (const [type, source] of [
    [gl.VERTEX_SHADER, HEAD_VERTEX],
    [gl.FRAGMENT_SHADER, HEAD_FRAGMENT],
  ] as const) {
    const shader = gl.createShader(type);
    if (!shader) return null;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null;
  gl.useProgram(program);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const corner = gl.getAttribLocation(program, 'a');
  gl.enableVertexAttribArray(corner);
  gl.vertexAttribPointer(corner, 2, gl.FLOAT, false, 0, 0);

  // Lost for good, as after a long sleep: the next head makes a new painter.
  canvas.addEventListener('webglcontextlost', () => {
    shared = null;
  });

  const uniforms = new Map<string, WebGLUniformLocation | null>();
  const at = (name: string) => {
    if (!uniforms.has(name)) uniforms.set(name, gl.getUniformLocation(program, name));
    return uniforms.get(name) ?? null;
  };
  gl.uniform1i(at('uFace'), 0);
  gl.uniform1i(at('uMap'), 1);

  function upload(image: HTMLImageElement, isPremultiplied: boolean): WebGLTexture | null {
    if (!gl) return null;
    const texture = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, isPremultiplied);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image);
    for (const side of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T])
      gl.texParameteri(gl.TEXTURE_2D, side, gl.CLAMP_TO_EDGE);
    for (const size of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER])
      gl.texParameteri(gl.TEXTURE_2D, size, gl.LINEAR);
    return texture;
  }

  type Textures = { face: WebGLTexture | null; map: WebGLTexture | null };
  const loading = new Map<AvatarId, Promise<boolean>>();
  const ready = new Map<AvatarId, Textures>();

  return {
    prepare(id) {
      const known = loading.get(id);
      if (known) return known;
      const work = Promise.all([loadImage(getAvatarUrl(id, 'blank')), loadImage(getAvatarUrl(id, 'map'))])
        .then(([face, map]) => {
          ready.set(id, { face: upload(face, true), map: upload(map, false) });
          return true;
        })
        .catch(() => {
          loading.delete(id);
          return false;
        });
      loading.set(id, work);
      return work;
    },
    paint(target, id, pose) {
      const textures = ready.get(id);
      const context = target.getContext('2d');
      const { width, height } = target;
      if (!textures) return false;
      if (!context || width === 0 || height === 0) return true;
      // The canvas only ever grows: resizing it throws its memory away.
      if (canvas.width < width) canvas.width = width;
      if (canvas.height < height) canvas.height = height;
      gl.viewport(0, 0, width, height);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, textures.face);
      gl.activeTexture(gl.TEXTURE1);
      gl.bindTexture(gl.TEXTURE_2D, textures.map);
      gl.activeTexture(gl.TEXTURE0);

      const { eyes, iris, lids, width: wide, height: tall } = AVATARS[id];
      const [left, right] = eyes;
      gl.uniform4f(at('uEyes'), left[0], left[1], right[0], right[1]);
      gl.uniform2f(at('uLids'), left[3], right[3]);
      gl.uniform1f(at('uRadius'), left[2]);
      gl.uniform1f(at('uTall'), tall / wide);
      gl.uniform2f(at('uTurn'), pose.turnX * REACH, (pose.turnY * REACH * wide) / tall);
      gl.uniform2f(at('uGaze'), pose.gazeX, pose.gazeY);
      gl.uniform1f(at('uBlink'), pose.blink);
      gl.uniform3f(at('uIris'), ...toRgb(iris));
      gl.uniform1i(at('uIsPlain'), lids ? 0 : 1);
      if (lids) gl.uniform3fv(at('uSkins'), lids.flatMap(toRgb));
      gl.drawArrays(gl.TRIANGLES, 0, 3);

      context.clearRect(0, 0, width, height);
      context.drawImage(canvas, 0, canvas.height - height, width, height, 0, 0, width, height);
      return true;
    },
  };
}
