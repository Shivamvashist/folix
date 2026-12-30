import {
  AmbientLight,
  BackSide,
  BoxGeometry,
  Color,
  DirectionalLight,
  Mesh,
  MeshBasicMaterial,
  PlaneGeometry,
  PMREMGenerator,
  Scene,
  ShadowMaterial,
  type Texture,
} from 'three';

import { getRenderer } from '../three/renderer';

let daylight: Texture | null = null;

/**
 * What the glaze mirrors: a studio with one tall window of four panes, a lamp on the other side and a
 * pale ceiling. Made once, from plain boxes of light, and shared by every pot.
 */
export function getDaylight(): Texture | null {
  const renderer = getRenderer();
  if (!renderer) return null;
  if (daylight) return daylight;
  const room = new Scene();
  const box = new BoxGeometry();
  const pane = new PlaneGeometry();
  const light = (strength: number, tint = '#ffffff') =>
    new MeshBasicMaterial({ color: new Color(tint).multiplyScalar(strength) });

  const walls = new Mesh(box, new MeshBasicMaterial({ color: new Color(0.34, 0.345, 0.36), side: BackSide }));
  walls.scale.set(14, 9, 14);
  walls.position.y = 2.6;
  room.add(walls);
  const put = (strength: number, at: [number, number, number], size: [number, number], tint?: string) => {
    const mesh = new Mesh(pane, light(strength, tint));
    mesh.scale.set(size[0], size[1], 1);
    mesh.position.set(...at);
    mesh.lookAt(0, 0.6, 0);
    room.add(mesh);
  };
  for (const x of [-0.86, 0.86]) {
    for (const y of [-1.05, 1.05])
      put(15, [-4.6 + x * 0.72, 3.1 + y, 4.3 + x * 0.7], [1.45, 1.85], '#f6faff');
  }
  put(5.5, [5.8, 2.2, 1.2], [0.9, 4.4], '#fff0dd');
  put(2.6, [0, 6.6, 0], [7, 6]);
  put(1.5, [1.5, 2, -6], [5, 3]);
  put(0.75, [0, -1.6, 0], [12, 12], '#f3efe8');

  const maker = new PMREMGenerator(renderer);
  daylight = maker.fromScene(room, 0.012).texture;
  maker.dispose();
  box.dispose();
  pane.dispose();
  return daylight;
}

/** Daylight from the window, with one soft shadow. `reach` is how far around the middle it falls. */
export function lightRoom(scene: Scene, reach = 2.6): DirectionalLight {
  scene.environment = getDaylight();
  scene.environmentIntensity = 0.56;
  const sun = new DirectionalLight('#fff6ea', 1.9);
  sun.position.set(-3.4, 5.4, 3.6);
  sun.castShadow = true;
  sun.shadow.mapSize.set(512, 512);
  sun.shadow.radius = 7;
  sun.shadow.bias = -0.0006;
  sun.shadow.normalBias = 0.03;
  Object.assign(sun.shadow.camera, {
    left: -reach,
    right: reach,
    top: reach,
    bottom: -reach,
    near: 1,
    far: 14,
  });
  scene.add(sun, sun.target, new AmbientLight('#ffffff', 0.16));
  return sun;
}

/** Nothing to see but the shadow on it, so a pot stands on the page itself. */
export function createGround(strength = 0.2): Mesh {
  const ground = new Mesh(new PlaneGeometry(40, 40), new ShadowMaterial({ opacity: strength }));
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  return ground;
}
