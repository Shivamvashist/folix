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
  /** The colour of each lid, for a blink. The founder's two have none: their eyes are drawn plainer. */
  lids?: readonly [string, string];
  iris: string;
};

export const AVATARS: Record<AvatarId, AvatarData> = {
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
  grillz: {
    width: 797,
    height: 833,
    middle: 0.4893,
    eyes: [
      [0.3282, 0.5305, 0.0942, 0.5306],
      [0.6391, 0.4727, 0.0943, 0.473],
    ],
    lids: ['#150201', '#040101'],
    iris: '#5a3a20',
  },
  turban: {
    width: 690,
    height: 958,
    middle: 0.5,
    eyes: [
      [0.3296, 0.4622, 0.1115, 0.4301],
      [0.6704, 0.4622, 0.1115, 0.4301],
    ],
    lids: ['#d8a886', '#dcab83'],
    iris: '#5a3722',
  },
  beanie: {
    width: 745,
    height: 886,
    middle: 0.4993,
    eyes: [
      [0.3371, 0.5156, 0.1074, 0.5045],
      [0.6615, 0.5156, 0.1074, 0.4853],
    ],
    lids: ['#e4b59b', '#e8b799'],
    iris: '#3a7896',
  },
  bubblegum: {
    width: 771,
    height: 773,
    middle: 0.5175,
    eyes: [
      [0.3534, 0.592, 0.1256, 0.5524],
      [0.6824, 0.5748, 0.1256, 0.5201],
    ],
    lids: ['#86b3ba', '#9db0b4'],
    iris: '#4a2a1c',
  },
  headphones: {
    width: 748,
    height: 700,
    middle: 0.5,
    eyes: [
      [0.3388, 0.5653, 0.1148, 0.55],
      [0.6612, 0.5653, 0.1148, 0.5357],
    ],
    lids: ['#e8c5b3', '#ebc8b6'],
    iris: '#3f9a5c',
  },
  wink: {
    width: 708,
    height: 780,
    middle: 0.5028,
    eyes: [
      [0.3247, 0.5492, 0.1361, 0.5487],
      [0.6808, 0.5836, 0.1367, 0.5064],
    ],
    lids: ['#e0a984', '#e7b490'],
    iris: '#6a3fc4',
  },
  dandy: {
    width: 688,
    height: 744,
    middle: 0.5,
    eyes: [
      [0.3383, 0.5436, 0.1071, 0.5282],
      [0.6617, 0.5436, 0.1071, 0.4866],
    ],
    lids: ['#e7bdab', '#e6b59f'],
    iris: '#4a86bc',
  },
};
