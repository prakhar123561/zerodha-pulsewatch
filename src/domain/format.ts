import { formatINR, type Paise } from './money';

// Indian digit grouping for plain numbers: 158025 -> "1,58,025"
export function groupIndian(n: number): string {
  const s = String(Math.trunc(Math.abs(n)));
  const last3 = s.slice(-3);
  const rest = s.slice(0, -3);
  const grouped = rest ? rest.replace(/\B(?=(\d{2})+(?!\d))/g, ',') + ',' + last3 : last3;
  return n < 0 ? `-${grouped}` : grouped;
}

// Percent change versus a base price, rounded half-up to 2 decimals.
// Integer arithmetic on paise, rounding only at the end.
export function percentChange(changePaise: Paise, basePaise: number): number {
  if (basePaise === 0) return 0;
  const sign = changePaise < 0 ? -1 : 1;
  return (sign * Math.round((Math.abs(changePaise) * 10000) / basePaise)) / 100;
}

// "+₹540.75", "-₹8.40", "₹0.00"
export function formatSignedPaise(p: Paise): string {
  return p > 0 ? `+${formatINR(p)}` : formatINR(p);
}

// "+0.52%", "-0.64%", "0.00%"
export function formatSignedPct(pct: number): string {
  const body = `${Math.abs(pct).toFixed(2)}%`;
  if (pct > 0) return `+${body}`;
  if (pct < 0) return `-${body}`;
  return body;
}

// Screen-reader text: "1,580 rupees 25 paise"
export function spokenINR(paise: Paise): string {
  const abs = Math.abs(paise);
  const rupees = Math.floor(abs / 100);
  const paisa = abs % 100;
  const base = `${groupIndian(rupees)} rupees`;
  return paisa ? `${base} ${paisa} paise` : base;
}

// "Infosys Ltd, 1,580 rupees 25 paise, up 0.52 percent"
export function spokenQuote(name: string, ltpPaise: Paise, changePct: number): string {
  const direction =
    changePct > 0
      ? `up ${changePct.toFixed(2)} percent`
      : changePct < 0
        ? `down ${Math.abs(changePct).toFixed(2)} percent`
        : 'unchanged';
  return `${name}, ${spokenINR(ltpPaise)}, ${direction}`;
}
