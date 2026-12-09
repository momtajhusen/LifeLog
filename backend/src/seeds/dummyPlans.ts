import type { PlanCategory, PlanStatus } from '../models/Plan.js';

export type DummyPlanSeed = {
  title: string;
  category: PlanCategory;
  destination?: string;
  targetPaisa: number;
  savedPaisa: number;
  targetDate?: string;
  status: PlanStatus;
  notes?: string;
  contributions: Array<{
    amountPaisa: number;
    note?: string;
    date: Date;
  }>;
};

const npr = (rupees: number) => Math.round(rupees * 100);

export const DUMMY_PLANS: DummyPlanSeed[] = [
  {
    title: 'Family Pokhara & Mustang Trip',
    category: 'trip',
    destination: 'Pokhara',
    targetPaisa: npr(150_000),
    savedPaisa: npr(65_000),
    targetDate: '2027-04-15',
    status: 'active',
    notes: 'Flights, Lakeside hotel, and 5-day family road trip budget.',
    contributions: [
      { amountPaisa: npr(25_000), note: 'Dashain bonus set aside', date: new Date('2026-10-20') },
      { amountPaisa: npr(20_000), note: 'November monthly saving', date: new Date('2026-11-15') },
      { amountPaisa: npr(20_000), note: 'December monthly saving', date: new Date('2026-12-05') },
    ],
  },
  {
    title: 'Family House Renovation — Lalitpur',
    category: 'home',
    targetPaisa: npr(1_500_000),
    savedPaisa: npr(550_000),
    targetDate: '2028-01-15',
    status: 'active',
    notes: 'Top floor extension, waterproofing, and modular kitchen.',
    contributions: [
      { amountPaisa: npr(350_000), note: 'Fixed deposit maturity', date: new Date('2026-08-10') },
      { amountPaisa: npr(200_000), note: 'Annual savings transfer', date: new Date('2026-11-01') },
    ],
  },
  {
    title: 'Children Higher Education Fund',
    category: 'education',
    targetPaisa: npr(1_200_000),
    savedPaisa: npr(420_000),
    targetDate: '2030-08-01',
    status: 'active',
    notes: 'Bachelor degree tuition and hostel reserve.',
    contributions: [
      { amountPaisa: npr(300_000), note: 'Initial education reserve', date: new Date('2026-06-01') },
      { amountPaisa: npr(120_000), note: 'Quarterly SIP transfer', date: new Date('2026-11-28') },
    ],
  },
  {
    title: '6-Month Family Emergency Fund',
    category: 'emergency',
    targetPaisa: npr(600_000),
    savedPaisa: npr(600_000),
    targetDate: '2027-06-01',
    status: 'completed',
    notes: 'Liquid bank savings for medical or household emergencies.',
    contributions: [
      { amountPaisa: npr(400_000), note: 'Core emergency reserve', date: new Date('2026-04-12') },
      { amountPaisa: npr(200_000), note: 'Final top-up to reach 6 months', date: new Date('2026-09-30') },
    ],
  },
  {
    title: "Sister's Wedding Fund",
    category: 'wedding',
    targetPaisa: npr(1_000_000),
    savedPaisa: npr(325_000),
    targetDate: '2027-11-20',
    status: 'active',
    notes: 'Venue, catering, jewelry, and family gifts.',
    contributions: [
      { amountPaisa: npr(200_000), note: 'Family pool contribution', date: new Date('2026-07-18') },
      { amountPaisa: npr(125_000), note: 'Tihar savings addition', date: new Date('2026-11-10') },
    ],
  },
];
