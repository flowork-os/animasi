export type EngageAction = 'like' | 'subscribe' | 'comment';

export interface GuessChoice {
  action: EngageAction;
  badgeText: string;
  vehicleLabel: string;
  colorHex: string;
  assetId?: string;
}

export interface ShowGuessPrompt {
  title: string;
  subtitle: string;
  choices: GuessChoice[];
}

export interface EndCtaText {
  headline: string;
  subline: string;
}

export interface ContenderSummary {
  label: string;
  colorHex: string;
  assetId?: string;
}

export const SHOW_INTRO_GUESS_SEC = 3.5;

const THREE_CHOICE_ACTIONS: readonly EngageAction[] = ['like', 'subscribe', 'comment'];

function actionLabel(action: EngageAction, lang: 'id' | 'en'): string {
  if (action === 'like') return 'LIKE';
  if (action === 'subscribe') return 'SUBSCRIBE';
  return lang === 'id' ? 'KOMEN' : 'COMMENT';
}

/**
 * Builds the mandatory pre-countdown guess prompt:
 * - 2 contenders: Comment = Left, Like = Right.
 * - 3+ contenders: 3 choices mapped to Like / Subscribe / Comment.
 */
export function buildGuessPrompt(
  items: readonly ContenderSummary[],
  lang: 'id' | 'en',
  kind: 'win' | 'escape' | 'pass' = 'win',
): ShowGuessPrompt {
  const isId = lang === 'id';

  if (items.length === 2) {
    const [left, right] = items;
    return {
      title: isId ? 'COBA TEBAK MANA YANG MENANG?' : 'GUESS WHO WILL WIN?',
      subtitle: isId
        ? 'LIKE jika KANAN • KOMEN jika KIRI'
        : 'LIKE for RIGHT • COMMENT for LEFT',
      choices: [
        {
          action: 'comment',
          badgeText: isId ? 'KOMEN · KIRI' : 'COMMENT · LEFT',
          vehicleLabel: left.label,
          colorHex: left.colorHex,
          assetId: left.assetId,
        },
        {
          action: 'like',
          badgeText: isId ? 'LIKE · KANAN' : 'LIKE · RIGHT',
          vehicleLabel: right.label,
          colorHex: right.colorHex,
          assetId: right.assetId,
        },
      ],
    };
  }

  const picked = items.slice(0, 3);
  const title = isId
    ? kind === 'escape'
      ? 'COBA TEBAK SIAPA YANG SELAMAT?'
      : kind === 'pass'
        ? 'COBA TEBAK MANA YANG BISA LEWAT?'
        : 'COBA TEBAK MANA YANG MENANG?'
    : kind === 'escape'
      ? 'GUESS WHO WILL ESCAPE?'
      : kind === 'pass'
        ? 'GUESS WHICH ONE FITS?'
        : 'GUESS WHO WILL WIN?';

  return {
    title,
    subtitle: isId ? 'Pilih: LIKE • SUBSCRIBE • KOMEN' : 'Pick: LIKE • SUBSCRIBE • COMMENT',
    choices: picked.map((item, idx) => {
      const action = THREE_CHOICE_ACTIONS[idx] ?? 'comment';
      return {
        action,
        badgeText: actionLabel(action, lang),
        vehicleLabel: item.label,
        colorHex: item.colorHex,
        assetId: item.assetId,
      };
    }),
  };
}

export function buildEndCtaText(lang: 'id' | 'en'): EndCtaText {
  if (lang === 'id') {
    return {
      headline: 'HEBAT!',
      subline: 'Jika tebakan kamu benar, ayo SUBSCRIBE / FOLLOW!',
    };
  }
  return {
    headline: 'AWESOME!',
    subline: 'If you guessed right, SUBSCRIBE / FOLLOW!',
  };
}
