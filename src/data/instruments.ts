import raw from './instruments.json';

export type InstrumentType = 'EQUITY' | 'INDEX';

export type Instrument = {
  symbol: string;
  name: string;
  exchange: string;
  type: InstrumentType;
  prevClosePaise: number;
  tickSizePaise: number;
  volatility: number;
  sector: string;
};

export const INSTRUMENTS: Instrument[] = raw.instruments as Instrument[];

export const DEFAULT_WATCHLIST: string[] = [
  'NIFTY 50',
  'NIFTY BANK',
  'RELIANCE',
  'TCS',
  'INFY',
  'HDFCBANK',
];

export const isIndex = (symbol: string): boolean =>
  INSTRUMENTS.some((i) => i.symbol === symbol && i.type === 'INDEX');
