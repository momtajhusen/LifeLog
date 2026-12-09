/** 1 ropani = 508.72 m²; 1 ropani = 16 aana; 1 aana = 4 paisa; 1 paisa = 4 daam */
export const ROPANI_SQM = 508.72;
export const BIGHA_SQM = 6772.63;
export const TOLA_GRAMS = 11.6638;

export type RopaniParts = { ropani: number; aana: number; paisa: number; daam: number };
export type BighaParts = { bigha: number; kattha: number; dhur: number };

export function sqmToRopani(sqm: number): RopaniParts {
  const totalDaam = (sqm / ROPANI_SQM) * 16 * 4 * 4;
  let remaining = Math.round(totalDaam);
  const ropani = Math.floor(remaining / (16 * 4 * 4));
  remaining %= 16 * 4 * 4;
  const aana = Math.floor(remaining / (4 * 4));
  remaining %= 4 * 4;
  const paisa = Math.floor(remaining / 4);
  const daam = remaining % 4;
  return { ropani, aana, paisa, daam };
}

export function ropaniToSqm(parts: RopaniParts): number {
  const fraction =
    parts.ropani + parts.aana / 16 + parts.paisa / (16 * 4) + parts.daam / (16 * 4 * 4);
  return fraction * ROPANI_SQM;
}

export function sqmToBigha(sqm: number): BighaParts {
  // 1 bigha = 20 kattha; 1 kattha = 20 dhur
  const totalDhur = (sqm / BIGHA_SQM) * 20 * 20;
  let remaining = Math.round(totalDhur);
  const bigha = Math.floor(remaining / 400);
  remaining %= 400;
  const kattha = Math.floor(remaining / 20);
  const dhur = remaining % 20;
  return { bigha, kattha, dhur };
}

export function bighaToSqm(parts: BighaParts): number {
  const fraction = parts.bigha + parts.kattha / 20 + parts.dhur / 400;
  return fraction * BIGHA_SQM;
}

export function gramsToTola(grams: number): { tola: number; lal: number } {
  const totalLal = (grams / TOLA_GRAMS) * 100;
  const tola = Math.floor(totalLal / 100);
  const lal = Math.round(totalLal % 100);
  return { tola, lal };
}

export function tolaToGrams(tola: number, lal = 0): number {
  return ((tola * 100 + lal) / 100) * TOLA_GRAMS;
}

export function formatRopani(sqm: number): string {
  const p = sqmToRopani(sqm);
  return `${p.ropani}-${p.aana}-${p.paisa}-${p.daam} (ropani)`;
}

export function formatBigha(sqm: number): string {
  const p = sqmToBigha(sqm);
  return `${p.bigha}-${p.kattha}-${p.dhur} (bigha)`;
}

export function formatTola(grams: number): string {
  const p = gramsToTola(grams);
  return `${p.tola} tola ${p.lal} lal`;
}
