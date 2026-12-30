/** Written by tooling/posters/take.mjs together with the pictures in public/images/templates. */
import type { TemplateId } from '@folix/schema';

/** Part of the address of a poster, so a new picture is never mistaken for the old one. */
export const POSTER_VERSIONS: Record<TemplateId, string> = {
  folio: '17567482',
  console: 'e7cb20dc',
  canvas: '16a719a8',
  index: 'fa40ec5a',
  reel: '0e11e8d9',
  deck: 'e6e51607',
  ink: '029d6cc5',
  nova: '15aefa89',
  alcove: 'ce2ad2e3',
  pond: '56df2353',
  loupe: 'ffbeef5b',
  weft: 'f984fa62',
  cameo: '6d862b32',
  unfold: '76b75577',
  chord: '673bb14c',
  kiln: '509ed1df',
  mantle: 'd6c36ab8',
};
