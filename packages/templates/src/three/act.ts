import { Material, Mesh, type Object3D, PerspectiveCamera, Points, Scene, Texture } from 'three';

import { compile, render } from './renderer';

/** What the page tells a scene each time it is drawn. */
export type View = {
  /** How far the page has read past this scene, 0 to 1. */
  progress: number;
  /** Nothing moves by itself: reduced motion, and the editor. A hand can still move things. */
  isCalm: boolean;
  /** One picture and no more: the small previews. */
  isStill: boolean;
};

/** One scene of the studio, with its own camera. It draws only while something in it moves. */
export abstract class Act {
  readonly scene = new Scene();
  readonly camera = new PerspectiveCamera(26, 1, 0.1, 60);
  /** Only slow things move, such as dust and cloth: half as many pictures will do. */
  isResting = false;
  protected exposure = 1;
  protected look: 'true' | 'film' = 'true';
  protected width = 1;
  protected height = 1;

  /** Moves everything on by some seconds. True while there is more to come. */
  abstract step(seconds: number, view: View): boolean;

  resize(width: number, height: number): void {
    this.width = width;
    this.height = height;
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
  }

  /** Before the first picture: has the graphics card build everything while the page goes on. */
  prepare(): Promise<void> {
    return compile(this.scene, this.camera, { exposure: this.exposure, look: this.look });
  }

  /** False without WebGL. */
  draw(canvas: HTMLCanvasElement): boolean {
    return render(this.scene, this.camera, canvas, { exposure: this.exposure, look: this.look });
  }

  dispose(): void {
    this.scene.traverse((thing) => {
      if (!(thing instanceof Mesh || thing instanceof Points)) return;
      thing.geometry.dispose();
      const materials: unknown[] = Array.isArray(thing.material) ? thing.material : [thing.material];
      for (const material of materials) {
        if (!(material instanceof Material)) continue;
        for (const value of Object.values(material)) if (value instanceof Texture) value.dispose();
        material.dispose();
      }
    });
    this.scene.environment = null;
  }
}

/** A number that swings to where it is wanted, like a thing with some weight. */
export class Spring {
  speed = 0;

  constructor(
    public value: number,
    private readonly stiffness = 120,
    private readonly damping = 16,
  ) {}

  /** True while it still moves. */
  step(seconds: number, target: number): boolean {
    this.speed += ((target - this.value) * this.stiffness - this.speed * this.damping) * seconds;
    this.value += this.speed * seconds;
    if (Math.abs(this.speed) > 0.001 || Math.abs(target - this.value) > 0.0005) return true;
    this.value = target;
    this.speed = 0;
    return false;
  }
}

/** 0 before `from`, 1 after `to`, and eased in between. */
export function ease(value: number, from: number, to: number): number {
  const share = Math.min(1, Math.max(0, (value - from) / (to - from)));
  return share * share * (3 - 2 * share);
}

export function castShadows(thing: Object3D): void {
  thing.traverse((part) => {
    part.castShadow = part.receiveShadow = true;
  });
}
