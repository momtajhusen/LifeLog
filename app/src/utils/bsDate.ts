/**
 * Compact Bikram Sambat helpers for display.
 * Uses a reference epoch: BS 2080-01-01 ≈ AD 2023-04-14
 * Accurate enough for vault UI; Phase 5 can swap a full calendar table.
 */

const BS_MONTH_DAYS = [30, 32, 31, 32, 31, 30, 30, 30, 29, 30, 29, 31];
const REF_AD = Date.UTC(2023, 3, 14); // 2023-04-14
const REF_BS = { y: 2080, m: 1, d: 1 };

function daysInBsYear(year: number): number {
  // Approximate: most years 365; leap-ish handled loosely via month table sum
  void year;
  return BS_MONTH_DAYS.reduce((a, b) => a + b, 0);
}

export type BsDate = { year: number; month: number; day: number };

export function adToBs(date: Date): BsDate {
  const utc = Date.UTC(date.getFullYear(), date.getMonth(), date.getDate());
  let remaining = Math.floor((utc - REF_AD) / 86_400_000);
  let y = REF_BS.y;
  let m = REF_BS.m;
  let d = REF_BS.d;

  if (remaining >= 0) {
    while (remaining > 0) {
      const dim = m === 0 ? daysInBsYear(y) : BS_MONTH_DAYS[m - 1];
      const leftInMonth = dim - d + 1;
      if (remaining < leftInMonth) {
        d += remaining;
        remaining = 0;
      } else {
        remaining -= leftInMonth;
        m += 1;
        d = 1;
        if (m > 12) {
          m = 1;
          y += 1;
        }
      }
    }
  } else {
    remaining = -remaining;
    while (remaining > 0) {
      if (d > remaining) {
        d -= remaining;
        remaining = 0;
      } else {
        remaining -= d;
        m -= 1;
        if (m < 1) {
          m = 12;
          y -= 1;
        }
        d = BS_MONTH_DAYS[m - 1];
      }
    }
  }

  return { year: y, month: m, day: d };
}

export function formatAd(iso?: string | null): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

export function formatBs(iso?: string | null): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  const bs = adToBs(d);
  return `${bs.year}-${String(bs.month).padStart(2, '0')}-${String(bs.day).padStart(2, '0')} BS`;
}

export function formatBothCalendars(iso?: string | null): string {
  if (!iso) return '—';
  return `${formatAd(iso)} · ${formatBs(iso)}`;
}
