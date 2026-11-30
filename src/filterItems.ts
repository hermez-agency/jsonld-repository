import { isNestedProperty, nestedProperty } from "@/nestedProperty"

const normalize = (v: unknown) =>
  typeof v === "string" ? v.toLowerCase().normalize("NFKD") : v

const matchValue = (candidate: unknown, expected: unknown) => {
  // Strict equality for anything that is not a string
  if (typeof candidate !== "string" || typeof expected !== "string") {
    // gestion array includes
    if (Array.isArray(candidate)) {
      return candidate.includes(expected as any)
    }
    return candidate === expected
  }
  // Strings match on a case-insensitive substring
  return normalize(candidate)
    ?.toString()
    .includes(normalize(expected)?.toString() ?? "")
}

const matchItemByParams = (
  item: any,
  params?: Record<string, unknown>
): boolean => {
  if (!params || Object.keys(params).length === 0) return true

  return Object.entries(params).every(([path, expected]) => {
    // Accepts both a plain key and a nested one, "a.b.c"
    const has = isNestedProperty(item as Record<string, any>, path)
    if (!has) return false
    const value = nestedProperty<any, any>(item, path)
    return matchValue(value, expected)
  })
}

/**
 * Keeps the items matching every filter: `{ "key" or "nested.key": value }`.
 * Shared by the repositories that filter in memory.
 */
export const filterItems = <T>(
  items: T[],
  params?: Record<string, unknown>
): T[] => items.filter((it) => matchItemByParams(it, params))
