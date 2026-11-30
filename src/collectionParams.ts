import { nestedProperty } from "@/nestedProperty"

// API Platform's default page size
const DEFAULT_ITEMS_PER_PAGE = 30

type Direction = "asc" | "desc"

export interface CollectionParams {
  /** What is left for the filters once pagination and order are taken out */
  filters: Record<string, unknown>
  order: [path: string, direction: Direction][]
  page?: number
  itemsPerPage?: number
}

const toPositiveInt = (value: unknown): number | undefined => {
  const n = Number(value)
  return Number.isInteger(n) && n > 0 ? n : undefined
}

const toDirection = (value: unknown): Direction | undefined => {
  const d = String(value).toLowerCase()
  return d === "asc" || d === "desc" ? d : undefined
}

/**
 * Splits the query params the way API Platform reads them: `page`,
 * `itemsPerPage` and `order[field]=asc|desc` (flat key or nested `order`
 * object, dotted paths allowed) are not filters.
 */
export const parseCollectionParams = (
  params?: Record<string, unknown>
): CollectionParams => {
  const result: CollectionParams = { filters: {}, order: [] }

  for (const [key, value] of Object.entries(params ?? {})) {
    const flatOrder = /^order\[(.+)\]$/.exec(key)

    if (key === "page") {
      result.page = toPositiveInt(value)
    } else if (key === "itemsPerPage") {
      result.itemsPerPage = toPositiveInt(value)
    } else if (flatOrder) {
      const direction = toDirection(value)
      if (direction) result.order.push([flatOrder[1], direction])
    } else if (key === "order" && value && typeof value === "object") {
      for (const [path, dir] of Object.entries(value)) {
        const direction = toDirection(dir)
        if (direction) result.order.push([path, direction])
      }
    } else {
      result.filters[key] = value
    }
  }

  return result
}

const compare = (a: unknown, b: unknown): number => {
  if (typeof a === "number" && typeof b === "number") return a - b
  if (typeof a === "string" && typeof b === "string") {
    return a.localeCompare(b, undefined, { numeric: true, sensitivity: "base" })
  }
  return String(a).localeCompare(String(b))
}

/** Stable sort on each order clause in turn; missing values go last. */
export const orderItems = <T>(items: T[], order: CollectionParams["order"]): T[] => {
  if (order.length === 0) return items

  return [...items].sort((x, y) => {
    for (const [path, direction] of order) {
      const a = nestedProperty<T, unknown>(x, path)
      const b = nestedProperty<T, unknown>(y, path)
      const aMissing = a === undefined || a === null
      const bMissing = b === undefined || b === null
      if (aMissing || bMissing) {
        if (aMissing && bMissing) continue
        return aMissing ? 1 : -1
      }
      const result = compare(a, b)
      if (result !== 0) return direction === "asc" ? result : -result
    }
    return 0
  })
}

/** Slices one page; with neither `page` nor `itemsPerPage`, returns all. */
export const paginateItems = <T>(
  items: T[],
  { page, itemsPerPage }: Pick<CollectionParams, "page" | "itemsPerPage">
): T[] => {
  if (page === undefined && itemsPerPage === undefined) return items
  const size = itemsPerPage ?? DEFAULT_ITEMS_PER_PAGE
  const start = ((page ?? 1) - 1) * size
  return items.slice(start, start + size)
}
