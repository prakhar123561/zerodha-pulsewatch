export const MAX_LIST_NAME = 24;
export const MAX_LISTS = 10;

export type ListNameResult = { ok: true; name: string } | { ok: false; error: string };

// Checks a new list name. Spaces are trimmed and repeated spaces collapsed.
// Names are unique, ignoring case.
export function validateListName(raw: string, existing: string[], listCount: number): ListNameResult {
  const name = raw.trim().replace(/\s+/g, ' ');
  if (name === '') return { ok: false, error: 'Enter a name for the list' };
  if (name.length > MAX_LIST_NAME) {
    return { ok: false, error: `Name must be ${MAX_LIST_NAME} characters or fewer` };
  }
  if (listCount >= MAX_LISTS) return { ok: false, error: `You can have up to ${MAX_LISTS} lists` };
  if (existing.some((n) => n.toLowerCase() === name.toLowerCase())) {
    return { ok: false, error: 'A list with that name already exists' };
  }
  return { ok: true, name };
}
