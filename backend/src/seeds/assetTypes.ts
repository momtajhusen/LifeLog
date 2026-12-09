import type { FieldType } from '../models/AssetType.js';

type SeedField = {
  key: string;
  label: string;
  type: FieldType;
  required?: boolean;
  options?: string[];
  encrypted?: boolean;
  unitHint?: string;
};

export type SeedAssetType = {
  key: string;
  name: string;
  description: string;
  icon: string;
  fields: SeedField[];
};

export const SEED_ASSET_TYPES: SeedAssetType[] = [
  {
    key: 'land_property',
    name: 'Land / Property',
    description: 'Land parcels and property with Nepali registry fields',
    icon: 'land',
    fields: [
      { key: 'lalpurja_no', label: 'Lalpurja No.', type: 'text', required: true },
      { key: 'kitta_no', label: 'Kitta No.', type: 'text' },
      { key: 'map_sheet', label: 'Map Sheet', type: 'text' },
      { key: 'district', label: 'District', type: 'text', required: true },
      { key: 'municipality', label: 'Municipality / VDC', type: 'text' },
      { key: 'ward', label: 'Ward', type: 'number' },
      { key: 'area_sqm', label: 'Area', type: 'area', unitHint: 'm²' },
      { key: 'boundaries', label: 'Boundaries', type: 'text' },
      { key: 'gps', label: 'Location (map / GPS)', type: 'text' },
      { key: 'land_tax_paid_until', label: 'Land Tax Paid Until', type: 'date' },
    ],
  },
  {
    key: 'gold_silver',
    name: 'Gold / Silver',
    description: 'Jewellery and bullion',
    icon: 'gold',
    fields: [
      {
        key: 'item_type',
        label: 'Item Type',
        type: 'select',
        required: true,
        options: ['Necklace', 'Ring', 'Bracelet', 'Earring', 'Chain', 'Coin', 'Bar', 'Other'],
      },
      { key: 'gross_weight_g', label: 'Gross Weight', type: 'weight', unitHint: 'g' },
      { key: 'net_weight_g', label: 'Net Weight', type: 'weight', unitHint: 'g', required: true },
      { key: 'purity', label: 'Purity', type: 'text' },
      { key: 'jeweller', label: 'Jeweller', type: 'text' },
      { key: 'bill_no', label: 'Bill No.', type: 'text', encrypted: true },
    ],
  },
  {
    key: 'vehicle',
    name: 'Vehicle',
    description: 'Cars, bikes, and other vehicles',
    icon: 'vehicle',
    fields: [
      { key: 'registration_no', label: 'Registration No.', type: 'text', required: true },
      { key: 'engine_no', label: 'Engine No.', type: 'text', encrypted: true },
      { key: 'chassis_no', label: 'Chassis No.', type: 'text', encrypted: true },
      { key: 'tax_expiry', label: 'Tax Expiry', type: 'date' },
      { key: 'insurance_expiry', label: 'Insurance Expiry', type: 'date' },
    ],
  },
  {
    key: 'investment',
    name: 'Investment',
    description: 'Bank deposits, shares, mutual funds, bonds',
    icon: 'investment',
    fields: [
      {
        key: 'kind',
        label: 'Kind',
        type: 'select',
        required: true,
        options: ['Fixed Deposit', 'Saving', 'Share', 'Mutual Fund', 'Bond', 'Other'],
      },
      { key: 'institution', label: 'Institution', type: 'text', required: true },
      { key: 'account_or_boid', label: 'Account / BOID', type: 'text', encrypted: true },
      { key: 'units', label: 'Units', type: 'number' },
      { key: 'interest_rate', label: 'Interest Rate %', type: 'number' },
      { key: 'maturity_date', label: 'Maturity Date', type: 'date' },
    ],
  },
  {
    key: 'insurance',
    name: 'Insurance',
    description: 'Life, health, and other policies',
    icon: 'insurance',
    fields: [
      { key: 'policy_no', label: 'Policy No.', type: 'text', required: true, encrypted: true },
      { key: 'premium_paisa', label: 'Premium', type: 'money', unitHint: 'paisa' },
      { key: 'due_date', label: 'Due Date', type: 'date' },
      { key: 'sum_assured_paisa', label: 'Sum Assured', type: 'money', unitHint: 'paisa' },
    ],
  },
  {
    key: 'other',
    name: 'Other',
    description: 'Anything that does not fit the other categories',
    icon: 'other',
    fields: [
      { key: 'category', label: 'Category', type: 'text' },
      { key: 'reference', label: 'Reference', type: 'text' },
    ],
  },
];

/** Removed system types — deleted on seed (papers live on each asset as attachments). */
export const REMOVED_ASSET_TYPE_KEYS = ['identity_document'] as const;
