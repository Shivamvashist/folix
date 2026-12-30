/** What the Folix machine says, wherever it stands: on the tour and where a CV is uploaded. */
export const MACHINE_WORDS = {
  slogan: 'CV in. Website out.',
  /** The lamp on the front. */
  says: { waiting: 'hungry', eager: 'ooh', near: 'let go!', fed: 'yum!' },
} as const;

/** What the lamp says when a file is not one it can read. */
export const MACHINE_REFUSES = 'not this';

/** Under the sheet that turns into a page: while a real portfolio is made. */
export const BUILD_WORDS = {
  captions: ['Laying out your details', 'Trying a few looks on', 'This one fits'],
  status: 'Building your portfolio',
} as const;
