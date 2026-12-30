import { BROW_LINE, CREST_LINE, type Line } from './visage';

/** Seams between the pieces, on both sides of the face. */
export const SEAMS: readonly { line: Line; wide: number }[] = [
  { line: BROW_LINE, wide: 0.013 },
  { line: CREST_LINE.slice(1), wide: 0.011 },
  // Around the frame of the eye, where it meets the cheek.
  {
    line: [
      [0.17, 0.02],
      [0.232, -0.052],
      [0.622, 0.022],
      [0.668, 0.13],
    ],
    wide: 0.009,
  },
  // From the corner of the mouth to the hinge of the jaw, and down its side.
  {
    line: [
      [0.4, -0.8],
      [0.465, -0.765],
      [0.6, -0.6],
      [0.68, -0.38],
    ],
    wide: 0.01,
  },
  {
    line: [
      [0.468, -0.77],
      [0.44, -0.9],
      [0.352, -1.12],
    ],
    wide: 0.008,
  },
  {
    line: [
      [0.262, -0.785],
      [0.206, -0.88],
      [0, -0.884],
    ],
    wide: 0.01,
  },
  {
    line: [
      [0.206, -0.88],
      [0.298, -1.2],
    ],
    wide: 0.01,
  },
  {
    line: [
      [0.3, -0.6],
      [0.322, -0.54],
    ],
    wide: 0.007,
  },
];
/** The fold between the brows. */
export const CREASE: Line = [
  [0, 0.355],
  [0, 0.205],
];

/** On both sides: under the eyes, on the brows, in the crest, along the jaw. */
export const RIVETS: Line = [
  [0.108, 0.7],
  [0.196, 0.222],
  [0.3, -0.108],
  [0.44, -0.082],
  [0.572, -0.052],
  [0.43, -0.42],
  [0.535, -0.72],
  [0.4, -0.96],
];

/** Every blow it has taken. These are not the same on both sides: nobody is hit evenly. */
export const SCARS: readonly Line[] = [
  [
    [0.27, 0.62],
    [0.235, 0.545],
    [0.262, 0.52],
    [0.225, 0.45],
  ],
  [
    [0.215, 0.52],
    [0.29, 0.5],
  ],
  [
    [0.47, 0.44],
    [0.405, 0.35],
    [0.425, 0.335],
    [0.37, 0.27],
  ],
  [
    [0.5, 0.37],
    [0.39, 0.345],
  ],
  [
    [-0.2, 0.69],
    [-0.165, 0.6],
    [-0.19, 0.55],
    [-0.17, 0.5],
  ],
  [
    [-0.1, 0.53],
    [-0.035, 0.465],
  ],
  [
    [-0.47, 0.43],
    [-0.42, 0.33],
  ],
  [
    [0.33, -0.17],
    [0.42, -0.255],
    [0.44, -0.3],
    [0.5, -0.36],
  ],
  [
    [0.6, -0.12],
    [0.665, -0.19],
  ],
  [
    [-0.39, -0.23],
    [-0.47, -0.305],
  ],
  [
    [-0.6, -0.09],
    [-0.55, -0.17],
    [-0.565, -0.2],
  ],
  [
    [0.2, -0.47],
    [0.265, -0.58],
  ],
  [
    [0.29, -0.45],
    [0.25, -0.53],
  ],
  [
    [-0.12, -0.92],
    [-0.09, -1.0],
    [-0.13, -1.06],
  ],
  [
    [0.17, -0.98],
    [0.14, -1.08],
  ],
  [
    [0.05, -0.1],
    [0.085, -0.19],
  ],
  [
    [-0.41, -0.86],
    [-0.36, -0.95],
  ],
];
