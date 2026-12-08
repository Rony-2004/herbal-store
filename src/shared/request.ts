export type SearchParams = Promise<Record<string, string | string[] | undefined>>;

/** A query value can be repeated in the URL. Only single values are used. */
export const single = (value: string | string[] | undefined): string | undefined =>
  typeof value === "string" && value !== "" ? value : undefined;

export function pageNumber(value: string | string[] | undefined): number {
  const page = Number(single(value) ?? 1);
  return Number.isInteger(page) && page >= 1 && page <= 10_000 ? page : 1;
}
