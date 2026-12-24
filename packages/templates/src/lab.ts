/**
 * The small interactive pieces of Alcove and Pond, for the app's /lab page only. They live in
 * their template's folder and may change with it: nothing else should import from here.
 */
export { Diorama } from './alcove/diorama';
export { Pip } from './alcove/pip';
export { PushButton } from './alcove/push-button';
export { Notch } from './alcove/rooms';
export { KeyCap } from './alcove/sections';
export { INK as ALCOVE_INK } from './alcove/style';
export { SunArc, Sunlight } from './alcove/sunlight';
export { DriftWords } from './pond/drift-words';
export { DropALine } from './pond/drop-a-line';
export { FloatingName } from './pond/floating-name';
export { Leaf } from './pond/pads';
export { Stone } from './pond/stones';
export { INK as POND_INK, SERIF as POND_SERIF, WATER } from './pond/style';
export { FeedButton, Water } from './pond/water';
export { getThemeStyle } from './theme-style';
