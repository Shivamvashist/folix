import {
  type Camera,
  HalfFloatType,
  type Material,
  Mesh,
  OrthographicCamera,
  PlaneGeometry,
  Scene,
  Vector2,
  WebGLRenderTarget,
  ACESFilmicToneMapping,
} from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';

import { compile, getRenderer } from './renderer';

/** A camera for dark rooms: whatever shines spills over its edges, as it does on film. */
export class Film {
  private composer: EffectComposer | null = null;
  private bloom: UnrealBloomPass | null = null;
  private size = '';

  constructor(
    private readonly scene: Scene,
    private readonly camera: Camera,
  ) {}

  private prepare(width: number, height: number): EffectComposer | null {
    const renderer = getRenderer();
    if (!renderer) return null;
    const size = `${width}x${height}`;
    if (this.composer && this.size === size) return this.composer;
    if (!this.composer) {
      const target = new WebGLRenderTarget(width, height, { type: HalfFloatType, samples: 4 });
      this.composer = new EffectComposer(renderer, target);
      this.composer.setPixelRatio(1);
      this.bloom = new UnrealBloomPass(new Vector2(width, height), 0.5, 0.55, 1.5);
      this.composer.addPass(new RenderPass(this.scene, this.camera));
      this.composer.addPass(this.bloom);
      this.composer.addPass(new OutputPass());
    }
    this.composer.setSize(width, height);
    this.size = size;
    return this.composer;
  }

  /** Gets the scene, and everything the film does to it, ready while the page goes on. */
  async compile(): Promise<void> {
    const composer = this.prepare(16, 16);
    if (!composer || !this.bloom) return;
    const { bloom } = this;
    const sheet = new PlaneGeometry();
    const passes = new Scene();
    const materials: Material[] = [
      bloom.materialHighPassFilter,
      ...bloom.separableBlurMaterials,
      bloom.compositeMaterial,
      bloom.blendMaterial,
    ];
    for (const material of materials) passes.add(new Mesh(sheet, material));
    await Promise.all([
      compile(this.scene, this.camera, { target: composer.readBuffer }),
      compile(passes, new OrthographicCamera(), { target: bloom.renderTargetBright }),
    ]);
    sheet.dispose();
  }

  /** Draws one picture and copies it to a canvas. False where that cannot be done. */
  render(canvas: HTMLCanvasElement, exposure: number, strength: number): boolean {
    const renderer = getRenderer();
    const context = canvas.getContext('2d', { alpha: false });
    if (!renderer || !context || renderer.getContext().isContextLost()) return false;
    const { width, height } = canvas;
    if (width === 0 || height === 0) return true;
    const source = renderer.domElement;
    if (source.width < width || source.height < height) {
      renderer.setSize(Math.max(source.width, width), Math.max(source.height, height), false);
    }
    const composer = this.prepare(width, height);
    if (!composer || !this.bloom) return false;
    this.bloom.strength = strength;
    renderer.toneMapping = ACESFilmicToneMapping;
    renderer.toneMappingExposure = exposure;
    renderer.setScissorTest(false);
    renderer.setViewport(0, 0, width, height);
    composer.render();
    context.drawImage(source, 0, source.height - height, width, height, 0, 0, width, height);
    return true;
  }

  dispose(): void {
    for (const pass of this.composer?.passes ?? []) pass.dispose();
    this.composer?.dispose();
    this.composer = null;
  }
}
