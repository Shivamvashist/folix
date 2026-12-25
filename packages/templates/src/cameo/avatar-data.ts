/** Written by tooling/avatars/pack.py together with the pictures in apps/web/public/avatars. */
import type { AvatarId } from '@folix/schema';

type Eye = readonly [across: number, down: number, radius: number, lid: number];

export type AvatarData = {
  /** The size of the picture. All were taken from the same distance, so they compare. */
  width: number;
  height: number;
  /** Where the middle of the face is, as a share of the width. */
  middle: number;
  /** Each eye: how far across, how far down, its radius as a share of the width, and where its lid ends. */
  eyes: readonly [Eye, Eye];
  /** Empty for eyes that are only a pupil. */
  iris: string;
};

export const AVATARS: Record<AvatarId, AvatarData> = {
  shades: {
    width: 702,
    height: 959,
    middle: 0.4744,
    eyes: [
      [0.3471, 0.3839, 0.0852, 0.3837],
      [0.6016, 0.3839, 0.0852, 0.3837],
    ],
    iris: '#35211a',
  },
  bucket: {
    width: 798,
    height: 957,
    middle: 0.5,
    eyes: [
      [0.3883, 0.4016, 0.0712, 0.371],
      [0.6117, 0.4016, 0.0712, 0.371],
    ],
    iris: '#35211a',
  },
  quiff: {
    width: 721,
    height: 763,
    middle: 0.4605,
    eyes: [
      [0.3356, 0.6085, 0.1, 0.5596],
      [0.5855, 0.6085, 0.1, 0.5596],
    ],
    iris: '#5b3820',
  },
  curls: {
    width: 761,
    height: 708,
    middle: 0.4954,
    eyes: [
      [0.377, 0.5819, 0.0988, 0.5184],
      [0.614, 0.5819, 0.0988, 0.5184],
    ],
    iris: '#3a2114',
  },
  bun: {
    width: 664,
    height: 734,
    middle: 0.5,
    eyes: [
      [0.366, 0.6002, 0.1063, 0.5422],
      [0.6341, 0.6002, 0.1063, 0.5422],
    ],
    iris: '#3f5a3a',
  },
  beanie: {
    width: 664,
    height: 733,
    middle: 0.5,
    eyes: [
      [0.3631, 0.5354, 0.1064, 0.4939],
      [0.637, 0.5354, 0.1064, 0.4939],
    ],
    iris: '#43301f',
  },
  turban: {
    width: 664,
    height: 822,
    middle: 0.5,
    eyes: [
      [0.3652, 0.4908, 0.1018, 0.4416],
      [0.6349, 0.4908, 0.1018, 0.4416],
    ],
    iris: '#33201a',
  },
  scarf: {
    width: 594,
    height: 725,
    middle: 0.5034,
    eyes: [
      [0.3557, 0.45, 0.1215, 0.3876],
      [0.6514, 0.45, 0.1215, 0.3876],
    ],
    iris: '#4b3017',
  },
  silver: {
    width: 664,
    height: 684,
    middle: 0.5,
    eyes: [
      [0.366, 0.432, 0.1018, 0.3728],
      [0.6341, 0.432, 0.1018, 0.3728],
    ],
    iris: '#4c7396',
  },
  bob: {
    width: 711,
    height: 639,
    middle: 0.5007,
    eyes: [
      [0.3748, 0.5533, 0.1015, 0.4804],
      [0.6267, 0.5533, 0.1015, 0.4804],
    ],
    iris: '#2b1a14',
  },
  robot: {
    width: 674,
    height: 643,
    middle: 0.5,
    eyes: [
      [0.3448, 0.5714, 0.105, 0.4743],
      [0.6552, 0.5714, 0.105, 0.4743],
    ],
    iris: '',
  },
  cat: {
    width: 666,
    height: 613,
    middle: 0.5,
    eyes: [
      [0.351, 0.5546, 0.1221, 0.4551],
      [0.6492, 0.5546, 0.1221, 0.4551],
    ],
    iris: '#7fa04a',
  },
};
