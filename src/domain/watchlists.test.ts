import { validateListName } from './watchlists';

describe('watchlist names', () => {
  it('rejects an empty name', () => {
    expect(validateListName('   ', [], 1)).toEqual({ ok: false, error: 'Enter a name for the list' });
  });

  it('trims the name and collapses repeated spaces', () => {
    expect(validateListName('  My   list ', [], 1)).toEqual({ ok: true, name: 'My list' });
  });

  it('rejects a name that is already used, ignoring case', () => {
    const r = validateListName('tech stocks', ['Tech Stocks'], 1);
    expect(r).toEqual({ ok: false, error: 'A list with that name already exists' });
  });

  it('rejects names longer than 24 characters', () => {
    const r = validateListName('a'.repeat(25), [], 1);
    expect(r.ok).toBe(false);
  });

  it('rejects a new list once there are 10', () => {
    expect(validateListName('Banks', [], 10)).toEqual({ ok: false, error: 'You can have up to 10 lists' });
  });
});
