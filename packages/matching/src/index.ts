// Matches typed medicine names on the device, so search suggestions need no server call.
// Keep this package free of network, database and React code: the portal's bulk upload and the
// photo reader will use it too.

export interface MedicineLike {
  id: string;
  name: string;
  strength: string;
  form: string;
}

export interface Match<M extends MedicineLike> {
  medicine: M;
  /** The spelling that matched, such as a brand name. */
  matchedName: string;
  /** False when nothing starts with the typed text and this is only a similar name. Ask, don't assume. */
  exact: boolean;
}

const FUZZY_THRESHOLD = 0.4;
const MIN_TYPED = 2;

// Hermes, the phone's JavaScript engine, has patchy support for \p{...}, so separators are listed instead.
const SEPARATORS = /[\s!-$&-\-/:-@[-`{-~\u2010-\u2015\u00ae\u2122]+/g;

/** Lower case, no accents, single spaces between words. Keeps "0.5" and "1%" intact. */
export function normalise(text: string): string {
  return text
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]+/g, '')
    .toLowerCase()
    .replace(SEPARATORS, ' ')
    .trim();
}

const compact = (text: string) => normalise(text).replaceAll(' ', '');

function trigrams(text: string): Set<string> {
  const found = new Set<string>();
  for (const word of normalise(text).split(' ')) {
    const padded = `  ${word} `;
    for (let i = 0; i < padded.length - 2; i++) found.add(padded.slice(i, i + 3));
  }
  return found;
}

function overlap(a: Set<string>, b: Set<string>): number {
  let shared = 0;
  for (const gram of a) if (b.has(gram)) shared++;
  return shared / (a.size + b.size - shared);
}

/** 0 to 1. The same score as Postgres' pg_trgm. High is not proof: prednisone and prednisolone score 0.71. */
export const similarity = (a: string, b: string): number => overlap(trigrams(a), trigrams(b));

export function createMatcher<M extends MedicineLike>(
  medicines: readonly M[],
  names: readonly { text: string; medicineId: string }[],
) {
  const byId = new Map(medicines.map((medicine) => [medicine.id, medicine]));
  const entries = names.flatMap(({ text, medicineId }) => {
    const medicine = byId.get(medicineId);
    if (!medicine) return [];
    return [
      { medicine, text, normal: normalise(text), compact: compact(text), grams: undefined as Set<string> | undefined },
    ];
  });

  /** Best matches first. "amox 500" finds the 500 mg strengths of amoxicillin. */
  return function match(typed: string): Match<M>[] {
    const { name, rest } = splitTyped(typed);
    if (name.replaceAll(' ', '').length < MIN_TYPED) return [];

    const start = name.replaceAll(' ', '');
    const best = new Map<string, Match<M> & { score: number }>();
    const keep = (entry: (typeof entries)[number], score: number, exact: boolean) => {
      const current = best.get(entry.medicine.id);
      if (!current || score > current.score) {
        best.set(entry.medicine.id, { medicine: entry.medicine, matchedName: entry.text, exact, score });
      }
    };

    for (const entry of entries) {
      if (entry.compact.startsWith(start)) keep(entry, entry.text === entry.medicine.name ? 3 : 2, true);
      else if (entry.normal.includes(` ${name}`)) keep(entry, 1, true);
    }
    if (best.size === 0) {
      const grams = trigrams(name);
      for (const entry of entries) {
        const score = overlap(grams, (entry.grams ??= trigrams(entry.text)));
        if (score >= FUZZY_THRESHOLD) keep(entry, score, false);
      }
    }

    const found = [...best.values()];
    const narrowed = rest ? found.filter(({ medicine: m }) => compact(m.strength + m.form).startsWith(rest)) : found;
    return (narrowed.length > 0 ? narrowed : found)
      .sort(
        (a, b) =>
          b.score - a.score ||
          a.medicine.name.localeCompare(b.medicine.name) ||
          a.medicine.form.localeCompare(b.medicine.form) ||
          parseFloat(a.medicine.strength) - parseFloat(b.medicine.strength),
      )
      .map(({ medicine, matchedName, exact }) => ({ medicine, matchedName, exact }));
  };
}

/** "Amoxicillin 500 mg cap" becomes the name "amoxicillin" and the rest "500mgcap". */
function splitTyped(typed: string): { name: string; rest: string } {
  const words = normalise(typed).split(' ');
  const at = words.findIndex((word) => /^\d/.test(word));
  if (at < 1) return { name: words.join(' '), rest: '' };
  return { name: words.slice(0, at).join(' '), rest: words.slice(at).join('') };
}
