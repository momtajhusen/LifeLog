/** Store money as integer paisa. 1 NPR = 100 paisa. */
export function rupeesToPaisa(rupees: number): number {
  return Math.round(rupees * 100);
}

export function paisaToRupees(paisa: number): number {
  return paisa / 100;
}

export function formatNpr(paisa: number | undefined | null): string {
  if (paisa == null || Number.isNaN(paisa)) return '—';
  const rupees = paisaToRupees(paisa);
  return `रू ${rupees.toLocaleString('en-NP', {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  })}`;
}
