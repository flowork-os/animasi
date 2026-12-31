import { buildCharacterCore } from '../buildCharacterCore.ts';

export function buildMvBoyCore(initial: {
  skinColor: string;
  hairColor: string;
  outfitColor: string;
  accentColor: string;
}) {
  return buildCharacterCore('boy', 1.02, initial);
}
