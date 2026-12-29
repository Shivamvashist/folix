import { FRAGMENT_SHADER, VERTEX_SHADER } from './loom-shader';

/** Red, green, blue, 0 to 255. */
export type Rgb = readonly [number, number, number];

/** What a cloth is made of. */
export type Weave = {
  /** Rows of threads: `1` where the warp (lengthwise thread) is on top, `0` where it is under. */
  draft: readonly string[];
  /** Thread colours, repeated across and down. */
  warp: readonly Rgb[];
  weft: readonly Rgb[];
};

/** Where a pointer has pushed the threads. One texel covers many threads. */
export type PressField = { width: number; height: number; texels: Uint8Array };

export type Cloth = {
  weave: Weave;
  /** Pixels per thread. Whole numbers stay crisp. */
  pitch: number;
  /** A shape woven in, one pixel per crossing, in one thread colour. */
  figure?: { canvas: HTMLCanvasElement; ink: Rgb } | undefined;
  /** Rows woven so far. Leave out for finished cloth. */
  fell?: number | undefined;
  /** Rows of bare warp to show below the last woven one. */
  bare?: number | undefined;
  press?: PressField | undefined;
  /** Size of the teeth cut along the edges, in pixels. */
  pinked?: number | undefined;
  drape?: number | undefined;
};

/** How many threads a full push moves the cloth. */
const PRESS_REACH = 5;
const FINISHED = 1e6;
const UNPRESSED: PressField = { width: 1, height: 1, texels: new Uint8Array([128, 128, 128, 128]) };

type Loom = {
  canvas: HTMLCanvasElement;
  draw: (width: number, height: number, cloth: Cloth) => void;
  isLost: () => boolean;
};

let shared: Loom | null = null;
let isUnavailable = false;
let hasWoven = false;

/** The one loom of the page, made when the first cloth needs it. Null without WebGL. */
function getLoom(): Loom | null {
  if (shared?.isLost()) shared = null;
  if (!shared && !isUnavailable) {
    shared = createLoom();
    // One that wove before can be had again later: the browser only took it away for now.
    isUnavailable = shared === null && !hasWoven;
    hasWoven ||= shared !== null;
  }
  return shared;
}

/** Whether this browser can weave. In some, WebGL is switched off. */
export function canWeave(): boolean {
  return getLoom() !== null;
}

/**
 * Weaves a cloth and copies it onto a 2D canvas. Every cloth on the page is woven by one shared
 * WebGL context, because browsers allow only about sixteen and drop the oldest without asking.
 * `width` and `height` are the size to weave at: a smaller target gets a clean, filtered copy.
 * Returns false when WebGL is not available, so the caller can keep its plain fallback.
 */
export function weave(target: HTMLCanvasElement, width: number, height: number, cloth: Cloth): boolean {
  const loom = getLoom();
  const context = target.getContext('2d');
  if (!loom || !context) return false;
  loom.draw(width, height, cloth);
  context.imageSmoothingQuality = 'high';
  context.drawImage(
    loom.canvas,
    0,
    loom.canvas.height - height,
    width,
    height,
    0,
    0,
    target.width,
    target.height,
  );
  return true;
}

function createLoom(): Loom | null {
  const canvas = document.createElement('canvas');
  const gl = canvas.getContext('webgl', { antialias: false, powerPreference: 'low-power' });
  const program = gl?.createProgram();
  if (!gl || !program) return null;

  for (const [type, source] of [
    [gl.VERTEX_SHADER, VERTEX_SHADER],
    [gl.FRAGMENT_SHADER, FRAGMENT_SHADER],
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
  gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);

  const at = (name: string) => gl.getUniformLocation(program, name);
  const uniforms = {
    size: at('uSize'),
    pitch: at('uPitch'),
    grid: at('uGrid'),
    fell: at('uFell'),
    pinked: at('uPinked'),
    drape: at('uDrape'),
    hasFigure: at('uHasFigure'),
    figureInk: at('uFigureInk'),
    pressReach: at('uPressReach'),
    warpCount: at('uWarpCount'),
    weftCount: at('uWeftCount'),
    draftSize: at('uDraftSize'),
  };
  const slot = (unit: number, name: string, filter: number) => {
    const texture = gl.createTexture();
    const select = () => {
      gl.activeTexture(gl.TEXTURE0 + unit);
      gl.bindTexture(gl.TEXTURE_2D, texture);
    };
    select();
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, filter);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, filter);
    gl.uniform1i(at(name), unit);
    return {
      image: (source: HTMLCanvasElement) => {
        select();
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source);
      },
      texels: (width: number, height: number, texels: Uint8Array) => {
        select();
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, width, height, 0, gl.RGBA, gl.UNSIGNED_BYTE, texels);
      },
    };
  };
  const figureSlot = slot(0, 'uFigure', gl.NEAREST);
  const pressSlot = slot(1, 'uPress', gl.LINEAR);
  const warpSlot = slot(2, 'uWarp', gl.NEAREST);
  const weftSlot = slot(3, 'uWeft', gl.NEAREST);
  const draftSlot = slot(4, 'uDraft', gl.NEAREST);

  return {
    canvas,
    isLost: () => gl.isContextLost(),
    draw(width, height, { weave: made, pitch, figure, fell, bare = 0, press = UNPRESSED, pinked, drape }) {
      // The canvas only ever grows: resizing it throws its memory away.
      if (canvas.width < width) canvas.width = width;
      if (canvas.height < height) canvas.height = height;
      gl.viewport(0, 0, width, height);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);

      gl.uniform2f(uniforms.size, width, height);
      gl.uniform1f(uniforms.pitch, pitch);
      gl.uniform2f(uniforms.fell, fell ?? FINISHED, bare);
      gl.uniform1f(uniforms.pinked, pinked ?? 0);
      gl.uniform1f(uniforms.drape, drape ?? 1);
      gl.uniform1f(uniforms.pressReach, PRESS_REACH);
      pressSlot.texels(press.width, press.height, press.texels);

      gl.uniform1f(uniforms.hasFigure, figure ? 1 : 0);
      gl.uniform2f(uniforms.grid, figure?.canvas.width ?? 1, figure?.canvas.height ?? 1);
      if (figure) {
        const [red, green, blue] = figure.ink;
        gl.uniform3f(uniforms.figureInk, red / 255, green / 255, blue / 255);
        figureSlot.image(figure.canvas);
      }

      warpSlot.texels(made.warp.length, 1, toTexels(made.warp));
      weftSlot.texels(made.weft.length, 1, toTexels(made.weft));
      gl.uniform1f(uniforms.warpCount, made.warp.length);
      gl.uniform1f(uniforms.weftCount, made.weft.length);
      const threads = made.draft[0]?.length ?? 1;
      const marks = made.draft.flatMap((row) =>
        [...row].flatMap((mark) => [0, 0, 0, mark === '1' ? 255 : 0]),
      );
      draftSlot.texels(threads, made.draft.length, new Uint8Array(marks));
      gl.uniform2f(uniforms.draftSize, threads, made.draft.length);

      gl.drawArrays(gl.TRIANGLES, 0, 3);
    },
  };
}

function toTexels(colours: readonly Rgb[]): Uint8Array {
  return new Uint8Array(colours.flatMap(([red, green, blue]) => [red, green, blue, 255]));
}
