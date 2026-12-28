export type Paise = number; // integer paise, ₹1 = 100

// Parse user input like "1,000", " 25 " or "1580.25". Returns null if invalid.
export function parseRupees(input: string): Paise | null {
  const cleaned = input.replace(/[₹,\s]/g, '');
  if (!/^\d+(\.\d{1,2})?$/.test(cleaned)) return null;
  const [whole, frac = ''] = cleaned.split('.');
  return Number(whole) * 100 + Number(frac.padEnd(2, '0'));
}

// Indian grouping with 2 decimals: 98679750 -> "₹9,86,797.50"
export function formatINR(paise: Paise): string {
  const sign = paise < 0 ? '-' : '';
  const abs = Math.abs(paise);
  const s = String(Math.floor(abs / 100));
  const frac = String(abs % 100).padStart(2, '0');
  const last3 = s.slice(-3);
  const rest = s.slice(0, -3);
  const grouped = rest
    ? rest.replace(/\B(?=(\d{2})+(?!\d))/g, ',') + ',' + last3
    : last3;
  return `${sign}₹${grouped}.${frac}`;
}
