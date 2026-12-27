/** Read through server-side row caps using a stable, unique ID cursor. */
export async function readAllLibraryRows<T extends { id: string }>(
  fetchPage: (after: string | undefined) => Promise<T[]>,
): Promise<T[]> {
  const rows: T[] = [];
  let after: string | undefined;
  for (;;) {
    const page = await fetchPage(after);
    if (!page.length) return rows;
    const next = page[page.length - 1].id;
    if (!next || next === after) throw new Error("Library pagination did not advance");
    rows.push(...page);
    after = next;
  }
}

export function newestLibraryRowsFirst<T extends { id: string }>(
  rows: T[], date: (row: T) => string,
): T[] {
  return rows.sort((a, b) => date(b).localeCompare(date(a)) || b.id.localeCompare(a.id));
}
