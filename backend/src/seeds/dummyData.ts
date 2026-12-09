import type { Types } from 'mongoose';
import type { DocumentCategory } from '../models/Document.js';
import type { FieldDefinition } from '../models/AssetType.js';
import { encryptCustomValues } from '../services/customValues.js';

export const DEMO_TAG = 'demo';

type DummyAssetSeed = {
  typeKey: string;
  name: string;
  status: 'active' | 'sold' | 'gifted' | 'lost' | 'archived';
  costPaisa: number;
  currentValuePaisa: number;
  owners: { name: string; sharePercent: number }[];
  acquiredMethod?: 'purchase' | 'inheritance' | 'gift' | 'transfer' | 'other';
  acquiredDate?: string;
  tags?: string[];
  notes?: string;
  papersLocation?: string;
  customValues: Record<string, unknown>;
};

type DummyDocumentSeed = {
  title: string;
  category: DocumentCategory;
  fileName: string;
  mimeType: string;
  size: number;
  notes?: string;
  tags?: string[];
};

/** Dummy assets — at least one per asset-type category */
export const DUMMY_ASSETS: DummyAssetSeed[] = [
  {
    typeKey: 'land_property',
    name: 'Bhaktapur kitta · Ward 8',
    status: 'active',
    costPaisa: 4_500_000_00,
    currentValuePaisa: 6_200_000_00,
    owners: [
      { name: 'LifeLog', sharePercent: 60 },
      { name: 'Family Trust', sharePercent: 40 },
    ],
    acquiredMethod: 'purchase',
    acquiredDate: '2018-03-12',
    papersLocation: 'Steel locker · shelf A',
    tags: [DEMO_TAG, 'land', 'bhaktapur'],
    notes: 'Demo parcel near Suryabinayak.',
    customValues: {
      lalpurja_no: 'LP-DEMO-44821',
      kitta_no: '112/4',
      map_sheet: 'Sheet 27-B',
      district: 'Bhaktapur',
      municipality: 'Suryabinayak',
      ward: 8,
      area_sqm: 127.5,
      boundaries: 'N: road · E: canal · S: neighbor · W: path',
      land_tax_paid_until: '2026-07-15',
    },
  },
  {
    typeKey: 'land_property',
    name: 'Chitwan farmland · Demo',
    status: 'active',
    costPaisa: 2_100_000_00,
    currentValuePaisa: 2_850_000_00,
    owners: [{ name: 'LifeLog', sharePercent: 100 }],
    acquiredMethod: 'inheritance',
    acquiredDate: '2012-11-02',
    tags: [DEMO_TAG, 'land', 'chitwan'],
    customValues: {
      lalpurja_no: 'LP-DEMO-99102',
      kitta_no: '44',
      map_sheet: 'Sheet 09-A',
      district: 'Chitwan',
      municipality: 'Bharatpur',
      ward: 3,
      area_sqm: 680,
      land_tax_paid_until: '2027-01-01',
    },
  },
  {
    typeKey: 'gold_silver',
    name: '22K wedding necklace',
    status: 'active',
    costPaisa: 285_000_00,
    currentValuePaisa: 412_000_00,
    owners: [{ name: 'LifeLog', sharePercent: 100 }],
    acquiredMethod: 'gift',
    acquiredDate: '2019-05-18',
    tags: [DEMO_TAG, 'gold'],
    customValues: {
      item_type: 'Necklace',
      gross_weight_g: 42.5,
      net_weight_g: 38.2,
      purity: '22K',
      jeweller: 'Bishal Jewelers',
      bill_no: 'BJ-8821',
    },
  },
  {
    typeKey: 'gold_silver',
    name: 'Silver coin set (demo)',
    status: 'active',
    costPaisa: 18_500_00,
    currentValuePaisa: 24_000_00,
    owners: [{ name: 'LifeLog', sharePercent: 100 }],
    acquiredMethod: 'purchase',
    acquiredDate: '2023-01-09',
    tags: [DEMO_TAG, 'silver'],
    customValues: {
      item_type: 'Coin',
      gross_weight_g: 120,
      net_weight_g: 118,
      purity: '999',
      jeweller: 'Nepal Mint',
    },
  },
  {
    typeKey: 'vehicle',
    name: 'Honda Shine · Ba 12 Pa 4455',
    status: 'active',
    costPaisa: 185_000_00,
    currentValuePaisa: 95_000_00,
    owners: [{ name: 'LifeLog', sharePercent: 100 }],
    acquiredMethod: 'purchase',
    acquiredDate: '2021-08-22',
    tags: [DEMO_TAG, 'bike'],
    customValues: {
      registration_no: 'Ba 12 Pa 4455',
      engine_no: 'ENG-DEMO-991',
      chassis_no: 'CHS-DEMO-441',
      tax_expiry: '2027-03-31',
      insurance_expiry: '2026-12-15',
    },
  },
  {
    typeKey: 'vehicle',
    name: 'Maruti Alto · Sold demo',
    status: 'sold',
    costPaisa: 1_200_000_00,
    currentValuePaisa: 0,
    owners: [{ name: 'LifeLog', sharePercent: 100 }],
    acquiredMethod: 'purchase',
    acquiredDate: '2016-04-01',
    tags: [DEMO_TAG, 'car', 'sold'],
    notes: 'Demo sold vehicle for status filter.',
    customValues: {
      registration_no: 'Ba 01 Cha 7788',
      engine_no: 'ENG-DEMO-ALTO',
      chassis_no: 'CHS-DEMO-ALTO',
      tax_expiry: '2024-06-30',
      insurance_expiry: '2024-05-01',
    },
  },
  {
    typeKey: 'investment',
    name: 'Nabil FD · 2 years',
    status: 'active',
    costPaisa: 500_000_00,
    currentValuePaisa: 545_000_00,
    owners: [{ name: 'LifeLog', sharePercent: 100 }],
    acquiredMethod: 'purchase',
    acquiredDate: '2024-06-01',
    tags: [DEMO_TAG, 'fd'],
    customValues: {
      kind: 'Fixed Deposit',
      institution: 'Nabil Bank',
      account_or_boid: 'FD-DEMO-2201',
      interest_rate: 9.5,
      maturity_date: '2026-06-01',
    },
  },
  {
    typeKey: 'investment',
    name: 'NEPSE demo shares · NABIL',
    status: 'active',
    costPaisa: 120_000_00,
    currentValuePaisa: 148_500_00,
    owners: [{ name: 'LifeLog', sharePercent: 100 }],
    acquiredMethod: 'purchase',
    acquiredDate: '2022-09-14',
    tags: [DEMO_TAG, 'shares'],
    customValues: {
      kind: 'Share',
      institution: 'NABIL',
      account_or_boid: 'BOID-DEMO-889900',
      units: 50,
    },
  },
  {
    typeKey: 'insurance',
    name: 'Beema Samiti · Term life',
    status: 'active',
    costPaisa: 0,
    currentValuePaisa: 0,
    owners: [{ name: 'LifeLog', sharePercent: 100 }],
    acquiredMethod: 'purchase',
    acquiredDate: '2020-02-10',
    tags: [DEMO_TAG, 'life'],
    customValues: {
      policy_no: 'POL-DEMO-LIFE-01',
      premium_paisa: 12_500_00,
      due_date: '2027-02-10',
      sum_assured_paisa: 2_500_000_00,
    },
  },
  {
    typeKey: 'insurance',
    name: 'Health cover · Family floater',
    status: 'active',
    costPaisa: 0,
    currentValuePaisa: 0,
    owners: [
      { name: 'LifeLog', sharePercent: 50 },
      { name: 'Spouse', sharePercent: 50 },
    ],
    acquiredMethod: 'purchase',
    acquiredDate: '2023-04-01',
    tags: [DEMO_TAG, 'health'],
    customValues: {
      policy_no: 'POL-DEMO-HEALTH-02',
      premium_paisa: 28_000_00,
      due_date: '2027-04-01',
      sum_assured_paisa: 1_000_000_00,
    },
  },
  {
    typeKey: 'other',
    name: 'Antique thangka · Demo',
    status: 'active',
    costPaisa: 75_000_00,
    currentValuePaisa: 110_000_00,
    owners: [{ name: 'LifeLog', sharePercent: 100 }],
    acquiredMethod: 'inheritance',
    acquiredDate: '2005-12-01',
    tags: [DEMO_TAG, 'art'],
    customValues: {
      category: 'Art / heritage',
      reference: 'THANGKA-DEMO-01',
    },
  },
  {
    typeKey: 'other',
    name: 'Archived electronics box',
    status: 'archived',
    costPaisa: 40_000_00,
    currentValuePaisa: 5_000_00,
    owners: [{ name: 'LifeLog', sharePercent: 100 }],
    acquiredMethod: 'purchase',
    tags: [DEMO_TAG, 'archive'],
    notes: 'Demo archived item.',
    customValues: {
      category: 'Electronics',
      reference: 'BOX-DEMO-07',
    },
  },
];

/** Dummy vault documents — at least one per document category */
export const DUMMY_DOCUMENTS: DummyDocumentSeed[] = [
  {
    title: 'Lalpurja · Bhaktapur kitta',
    category: 'land',
    fileName: 'lalpurja-bhaktapur-demo.pdf',
    mimeType: 'application/pdf',
    size: 842_112,
    notes: 'Scan of original lalpurja (demo).',
    tags: [DEMO_TAG, 'lalpurja'],
  },
  {
    title: 'Malpot receipt 2081',
    category: 'land',
    fileName: 'malpot-2081-demo.jpg',
    mimeType: 'image/jpeg',
    size: 312_400,
    tags: [DEMO_TAG, 'tax'],
  },
  {
    title: 'Citizenship card · front',
    category: 'identity',
    fileName: 'citizenship-front-demo.jpg',
    mimeType: 'image/jpeg',
    size: 198_220,
    tags: [DEMO_TAG, 'id'],
  },
  {
    title: 'Passport bio page',
    category: 'identity',
    fileName: 'passport-bio-demo.pdf',
    mimeType: 'application/pdf',
    size: 455_000,
    tags: [DEMO_TAG],
  },
  {
    title: 'Blue book · Honda Shine',
    category: 'vehicle',
    fileName: 'bluebook-shine-demo.pdf',
    mimeType: 'application/pdf',
    size: 620_880,
    tags: [DEMO_TAG, 'bluebook'],
  },
  {
    title: 'Vehicle tax slip 2082',
    category: 'vehicle',
    fileName: 'vehicle-tax-demo.jpg',
    mimeType: 'image/jpeg',
    size: 144_000,
    tags: [DEMO_TAG],
  },
  {
    title: 'Term life policy schedule',
    category: 'insurance',
    fileName: 'term-life-schedule-demo.pdf',
    mimeType: 'application/pdf',
    size: 510_200,
    tags: [DEMO_TAG, 'policy'],
  },
  {
    title: 'Health floater card',
    category: 'insurance',
    fileName: 'health-card-demo.jpg',
    mimeType: 'image/jpeg',
    size: 88_400,
    tags: [DEMO_TAG],
  },
  {
    title: 'Nabil FD certificate',
    category: 'investment',
    fileName: 'nabil-fd-demo.pdf',
    mimeType: 'application/pdf',
    size: 276_500,
    tags: [DEMO_TAG, 'fd'],
  },
  {
    title: 'Demat holding statement',
    category: 'investment',
    fileName: 'demat-statement-demo.pdf',
    mimeType: 'application/pdf',
    size: 390_100,
    tags: [DEMO_TAG, 'shares'],
  },
  {
    title: 'Jeweller bill · necklace',
    category: 'receipt',
    fileName: 'jeweller-bill-demo.pdf',
    mimeType: 'application/pdf',
    size: 210_050,
    tags: [DEMO_TAG, 'receipt'],
  },
  {
    title: 'Grocery VAT bill · demo',
    category: 'receipt',
    fileName: 'vat-bill-demo.jpg',
    mimeType: 'image/jpeg',
    size: 96_800,
    tags: [DEMO_TAG],
  },
  {
    title: 'Family will draft notes',
    category: 'other',
    fileName: 'will-notes-demo.docx',
    mimeType: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    size: 55_200,
    notes: 'Private draft — demo only.',
    tags: [DEMO_TAG],
  },
  {
    title: 'Warranty card · UPS',
    category: 'other',
    fileName: 'ups-warranty-demo.pdf',
    mimeType: 'application/pdf',
    size: 72_400,
    tags: [DEMO_TAG, 'warranty'],
  },
];

export function prepareAssetCustomValues(
  fields: FieldDefinition[],
  values: Record<string, unknown>,
): Record<string, unknown> {
  return encryptCustomValues(fields, values);
}

export type PreparedAssetInsert = {
  name: string;
  typeId: Types.ObjectId;
  typeKey: string;
  owners: { name: string; sharePercent: number }[];
  acquiredDate?: Date;
  acquiredMethod?: DummyAssetSeed['acquiredMethod'];
  costPaisa: number;
  currentValuePaisa: number;
  status: DummyAssetSeed['status'];
  papersLocation?: string;
  tags: string[];
  notes?: string;
  customValues: Record<string, unknown>;
};

export function buildAssetInsert(
  seed: DummyAssetSeed,
  typeId: Types.ObjectId,
  fields: FieldDefinition[],
): PreparedAssetInsert {
  return {
    name: seed.name,
    typeId,
    typeKey: seed.typeKey,
    owners: seed.owners,
    acquiredDate: seed.acquiredDate ? new Date(seed.acquiredDate) : undefined,
    acquiredMethod: seed.acquiredMethod,
    costPaisa: seed.costPaisa,
    currentValuePaisa: seed.currentValuePaisa,
    status: seed.status,
    papersLocation: seed.papersLocation,
    tags: seed.tags ?? [DEMO_TAG],
    notes: seed.notes,
    customValues: prepareAssetCustomValues(fields, seed.customValues),
  };
}
