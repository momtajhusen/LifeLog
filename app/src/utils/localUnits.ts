import { BIGHA_SQM, ROPANI_SQM, TOLA_GRAMS } from './units';

/** Gold / silver — stored as grams in the API. */
export type GoldUnit = 'g' | 'tola' | 'ana' | 'lal' | 'ratti' | 'masha';

export const GOLD_UNIT_OPTIONS: { value: GoldUnit; label: string }[] = [
  { value: 'tola', label: 'Tola (तोला)' },
  { value: 'g', label: 'Gram (ग्राम)' },
  { value: 'ana', label: 'Ana (आना)' },
  { value: 'lal', label: 'Lal (लाल)' },
  { value: 'ratti', label: 'Ratti (रत्ती)' },
  { value: 'masha', label: 'Masha (माशा)' },
];

/** 1 tola = 16 ana (jewellery); 1 tola = 100 lal; ratti ≈ 0.1215 g; masha ≈ tola/12 */
const GOLD_ANA_G = TOLA_GRAMS / 16;
const GOLD_LAL_G = TOLA_GRAMS / 100;
const GOLD_RATTI_G = 0.1215;
const GOLD_MASHA_G = TOLA_GRAMS / 12;

export function gramsFromGoldUnit(amount: number, unit: GoldUnit): number {
  switch (unit) {
    case 'g':
      return amount;
    case 'tola':
      return amount * TOLA_GRAMS;
    case 'ana':
      return amount * GOLD_ANA_G;
    case 'lal':
      return amount * GOLD_LAL_G;
    case 'ratti':
      return amount * GOLD_RATTI_G;
    case 'masha':
      return amount * GOLD_MASHA_G;
  }
}

export function goldUnitFromGrams(grams: number, unit: GoldUnit): number {
  switch (unit) {
    case 'g':
      return grams;
    case 'tola':
      return grams / TOLA_GRAMS;
    case 'ana':
      return grams / GOLD_ANA_G;
    case 'lal':
      return grams / GOLD_LAL_G;
    case 'ratti':
      return grams / GOLD_RATTI_G;
    case 'masha':
      return grams / GOLD_MASHA_G;
  }
}

/** Land — stored as m² in the API. */
export type LandUnit =
  | 'sqm'
  | 'ropani'
  | 'aana'
  | 'paisa'
  | 'daam'
  | 'bigha'
  | 'kattha'
  | 'dhur';

export const LAND_UNIT_OPTIONS: { value: LandUnit; label: string }[] = [
  { value: 'ropani', label: 'Ropani (रोपनी)' },
  { value: 'aana', label: 'Aana (आना)' },
  { value: 'paisa', label: 'Paisa (पैसा)' },
  { value: 'daam', label: 'Daam (दाम)' },
  { value: 'bigha', label: 'Bigha (बिघा)' },
  { value: 'kattha', label: 'Kattha (कट्ठा)' },
  { value: 'dhur', label: 'Dhur (धुर)' },
  { value: 'sqm', label: 'm² (वर्ग मीटर)' },
];

const AANA_SQM = ROPANI_SQM / 16;
const PAISA_SQM = AANA_SQM / 4;
const DAAM_SQM = PAISA_SQM / 4;
const KATTHA_SQM = BIGHA_SQM / 20;
const DHUR_SQM = KATTHA_SQM / 20;

export function sqmFromLandUnit(amount: number, unit: LandUnit): number {
  switch (unit) {
    case 'sqm':
      return amount;
    case 'ropani':
      return amount * ROPANI_SQM;
    case 'aana':
      return amount * AANA_SQM;
    case 'paisa':
      return amount * PAISA_SQM;
    case 'daam':
      return amount * DAAM_SQM;
    case 'bigha':
      return amount * BIGHA_SQM;
    case 'kattha':
      return amount * KATTHA_SQM;
    case 'dhur':
      return amount * DHUR_SQM;
  }
}

export function landUnitFromSqm(sqm: number, unit: LandUnit): number {
  switch (unit) {
    case 'sqm':
      return sqm;
    case 'ropani':
      return sqm / ROPANI_SQM;
    case 'aana':
      return sqm / AANA_SQM;
    case 'paisa':
      return sqm / PAISA_SQM;
    case 'daam':
      return sqm / DAAM_SQM;
    case 'bigha':
      return sqm / BIGHA_SQM;
    case 'kattha':
      return sqm / KATTHA_SQM;
    case 'dhur':
      return sqm / DHUR_SQM;
  }
}

export function formatDisplayAmount(n: number): string {
  if (!Number.isFinite(n)) return '';
  const rounded = Math.round(n * 10000) / 10000;
  return String(rounded);
}

export function isGoldTypeKey(key: string): boolean {
  return key === 'gold_silver' || key.includes('gold');
}

export function isLandTypeKey(key: string): boolean {
  return key === 'land_property' || key.includes('land');
}
