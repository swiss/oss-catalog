export const PAGE_SIZE = 24;

/** Parses a 1-based page number; undefined unless it is a positive integer. */
export function parsePage(value: string): number | undefined {
  const page = /^\d+$/.test(value.trim()) ? Number(value) : 0;
  return page > 0 && Number.isSafeInteger(page) ? page : undefined;
}

/** Items of the requested page, which is limited to the last existing page. */
export function paginate<T>(items: T[], requestedPage: number) {
  const totalPages = Math.max(1, Math.ceil(items.length / PAGE_SIZE));
  const page = Math.min(requestedPage, totalPages);
  return {
    page,
    totalPages,
    items: items.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE),
  };
}
