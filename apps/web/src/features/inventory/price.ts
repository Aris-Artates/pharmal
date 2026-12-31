const PLAIN = /^\d+(\.\d{1,2})?$/;
const WITH_THOUSANDS = /^\d{1,3}(,\d{3})+(\.\d{1,2})?$/;

/** "12.5", "₱1,250" or undefined. Refuses "5,50", which could mean 5.50 or 550. */
export function parsePrice(typed: string): number | undefined {
  const text = typed.replace(/[₱\s]/g, '');
  if (!PLAIN.test(text) && !WITH_THOUSANDS.test(text)) return undefined;
  const price = Number(text.replaceAll(',', ''));
  return price > 0 && price < 10_000_000 ? price : undefined;
}

/** A price that triples or drops to a third is more often a slipped decimal point than a new price. */
export function looksLikeSlip(before: number, after: number): boolean {
  return after >= before * 3 || after <= before / 3;
}
