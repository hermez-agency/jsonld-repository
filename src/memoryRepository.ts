import { AsyncRepositoryInterface } from "@/repository"
import { createJsonLd, getIdFromIri, JsonLdCollection } from "jsonld-item"
import getIdFromObject from "@/getIdFromObject"
import { filterItems } from "@/filterItems"

/**
 * In-memory repository that accepts writes, for demos, stories and tests of
 * forms. Seeded from fixtures; nothing is persisted, a reload starts over.
 */
export function memoryRepository<T>({
  path,
  items = [],
}: {
  path: string
  items?: T[]
}): AsyncRepositoryInterface<T> {
  // Copies the seed so writes never reach the caller's fixtures
  let store: T[] = items.map((it) => ({ ...(it as any) }))

  const hasId = (item: any, id: string | undefined) =>
    String(getIdFromObject(item, true)) === getIdFromIri(String(id))

  const notFound = (id: string | undefined) =>
    new Error("Item not found in memory repository with id : " + id)

  return {
    getItem: async (params) => {
      const id = getIdFromObject(params)
      if (!id) {
        throw new Error("Id Not founds")
      }
      const found = store.find((it) => hasId(it, id))
      if (!found) {
        throw notFound(id)
      }
      return { data: found }
    },
    getCollection: async (params) => {
      const filtered = filterItems(store, params)
      const data = {
        "@id": path,
        "@type": "Collection",
        member: filtered,
        totalItems: filtered.length,
      } as unknown as JsonLdCollection<T>
      return { data }
    },
    createItem: async (params) => {
      // Mints an @id under path when the item has none
      const item = createJsonLd({ type: path, object: params }) as T
      store = [...store, item]
      return { data: item }
    },
    updateItem: async (params) => {
      const id = getIdFromObject(params)
      if (!id) {
        throw new Error("updateItem requires an @id or id")
      }
      const idx = store.findIndex((it) => hasId(it, id))
      if (idx === -1) {
        throw notFound(id)
      }
      const updated = { ...(store[idx] as any), ...(params as any) } as T
      store = store.map((it, i) => (i === idx ? updated : it))
      return { data: updated }
    },
    replaceItem: async (params) => {
      const id = getIdFromObject(params)
      if (!id) {
        throw new Error("replaceItem requires an @id or id")
      }
      const idx = store.findIndex((it) => hasId(it, id))
      if (idx === -1) {
        throw notFound(id)
      }
      const replacement = { ...(params as any) }
      if (!getIdFromObject(replacement)) {
        replacement["@id"] = id
      }
      store = store.map((it, i) => (i === idx ? (replacement as T) : it))
      return { data: replacement as T }
    },
    removeItem: async (params) => {
      const id = getIdFromObject(params)
      if (!id) {
        throw new Error("removeItem requires an @id or id")
      }
      if (!store.some((it) => hasId(it, id))) {
        throw notFound(id)
      }
      store = store.filter((it) => !hasId(it, id))
      return { success: true }
    },
  }
}
