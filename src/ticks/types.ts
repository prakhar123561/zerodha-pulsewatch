export type Direction = 'UP' | 'DOWN' | 'FLAT';

export type Quote = {
  symbol: string;
  ltpPaise: number;
  prevClosePaise: number;
  changePaise: number;
  changePct: number; // display value, 2 decimals
  dayHighPaise: number;
  dayLowPaise: number;
  direction: Direction;
};
