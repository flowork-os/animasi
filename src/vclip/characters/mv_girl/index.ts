import { buildCharacterCore } from '../buildCharacterCore.ts';

export function buildMvGirlCore(initial: {
  skinColor: string;
  hairColor: string;
  outfitColor: string;
  accentColor: string;
}) {
  return buildCharacterCore('girl', 0.96, initial);
}
