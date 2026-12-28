import type { Instrument } from '../data/instruments';

// Symbol-prefix matches come first, then name-contains matches (AC-1.2).
// Case-insensitive. An empty query returns nothing.
export function searchInstruments(all: Instrument[], rawQuery: string): Instrument[] {
  const q = rawQuery.trim().toLowerCase();
  if (q === '') return [];

  const bySymbol: Instrument[] = [];
  const byName: Instrument[] = [];
  for (const ins of all) {
    if (ins.symbol.toLowerCase().startsWith(q)) bySymbol.push(ins);
    else if (ins.name.toLowerCase().includes(q)) byName.push(ins);
  }
  return [...bySymbol, ...byName];
}

// AC-1.6
export function noResultsMessage(query: string): string {
  return `No instruments found for ‘${query.trim()}’`;
}
