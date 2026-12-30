import {
  ACESFilmicToneMapping,
  type Camera,
  NeutralToneMapping,
  NoToneMapping,
  PCFShadowMap,
  type Scene,
  WebGLRenderer,
  type WebGLRenderTarget,
} from 'three';

let shared: WebGLRenderer | null | undefined;

/**
 * One renderer for every scene on the page. A browser allows only a few contexts at a time, and the
 * gallery shows many previews, so each scene is drawn here and copied to a plain canvas of its own.
 */
export function getRenderer(): WebGLRenderer | null {
  if (shared !== undefined) return shared;
  try {
    shared = new WebGLRenderer({ alpha: true, antialias: true });
    shared.setPixelRatio(1);
    shared.shadowMap.enabled = true;
    shared.shadowMap.type = PCFShadowMap;
  } catch {
    shared = null;
  }
  return shared;
}

/** Past this the first picture is drawn anyway, and the page waits for what is missing. */
const COMPILE_MS = 6000;

/**
 * Has the graphics card get everything in a scene ready while the page goes on. Without it the first
 * picture stops the page until every surface is built: seconds, for a large scene. The size of the picture
 * does not matter, but where it is drawn does.
 */
export async function compile(
  scene: Scene,
  camera: Camera,
  { target = null, ...options }: RenderOptions & { target?: WebGLRenderTarget | null } = {},
): Promise<void> {
  const renderer = getRenderer();
  if (!renderer || renderer.getContext().isContextLost()) return;
  setExposure(renderer, options);
  const before = renderer.getRenderTarget();
  renderer.setRenderTarget(target);
  const isReady = renderer.compileAsync(scene, camera);
  renderer.setRenderTarget(before);
  await Promise.race([isReady, new Promise((resolve) => setTimeout(resolve, COMPILE_MS))]);
}

type RenderOptions = {
  /** For scenes lit like a photograph: how long the shutter is open. Without it colours stay as given. */
  exposure?: number;
  /** `film` lets bright things burn out as they do in a dark room. */
  look?: 'true' | 'film';
};

function setExposure(renderer: WebGLRenderer, { exposure, look = 'true' }: RenderOptions) {
  renderer.toneMapping =
    exposure === undefined ? NoToneMapping : look === 'film' ? ACESFilmicToneMapping : NeutralToneMapping;
  renderer.toneMappingExposure = exposure ?? 1;
}

/** False where this cannot be drawn at all. A canvas that is hidden has no size, and nothing to draw. */
export function render(
  scene: Scene,
  camera: Camera,
  canvas: HTMLCanvasElement,
  options: RenderOptions = {},
): boolean {
  const renderer = getRenderer();
  const context = canvas.getContext('2d');
  if (!renderer || !context || renderer.getContext().isContextLost()) return false;
  const { width, height } = canvas;
  if (width === 0 || height === 0) return true;
  const source = renderer.domElement;
  // It only ever grows: scenes of different sizes take turns, and a new size costs a new buffer.
  if (source.width < width || source.height < height) {
    renderer.setSize(Math.max(source.width, width), Math.max(source.height, height), false);
  }
  setExposure(renderer, options);
  renderer.setViewport(0, 0, width, height);
  renderer.setScissor(0, 0, width, height);
  renderer.setScissorTest(true);
  renderer.render(scene, camera);
  context.clearRect(0, 0, width, height);
  context.drawImage(source, 0, source.height - height, width, height, 0, 0, width, height);
  return true;
}
