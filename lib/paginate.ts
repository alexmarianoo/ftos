import type { PostgrestError } from "@supabase/supabase-js";

export const SUPABASE_PAGE_SIZE = 1000;

export function exactCount(withCount: boolean) {
  return withCount ? ({ count: "exact" } as const) : undefined;
}

type PageResult<T> = {
  data: T[] | null;
  error: PostgrestError | null;
  count: number | null;
};

export async function fetchAllRows<T>(
  fetchPage: (
    from: number,
    to: number,
    withCount: boolean,
  ) => PromiseLike<PageResult<T>>,
): Promise<T[]> {
  const first = await fetchPage(0, SUPABASE_PAGE_SIZE - 1, true);
  if (first.error) throw first.error;

  const rows = [...(first.data ?? [])];
  const total = first.count;

  if (total == null) {
    let from = SUPABASE_PAGE_SIZE;
    let lastPageSize = first.data?.length ?? 0;
    while (lastPageSize === SUPABASE_PAGE_SIZE) {
      const page = await fetchPage(from, from + SUPABASE_PAGE_SIZE - 1, false);
      if (page.error) throw page.error;
      const chunk = page.data ?? [];
      rows.push(...chunk);
      lastPageSize = chunk.length;
      from += SUPABASE_PAGE_SIZE;
    }
    return rows;
  }

  if (total <= rows.length) return rows;

  const requests: Array<PromiseLike<PageResult<T>>> = [];
  for (let from = SUPABASE_PAGE_SIZE; from < total; from += SUPABASE_PAGE_SIZE) {
    requests.push(fetchPage(from, from + SUPABASE_PAGE_SIZE - 1, false));
  }

  const pages = await Promise.all(requests);
  for (const page of pages) {
    if (page.error) throw page.error;
    rows.push(...(page.data ?? []));
  }

  if (rows.length !== total) {
    throw new Error(
      `Paginated fetch returned ${rows.length} rows, expected ${total}`,
    );
  }

  return rows;
}
