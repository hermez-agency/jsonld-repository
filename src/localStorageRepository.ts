import { AsyncRepositoryInterface } from "@/repository"
import { getInStorage, setInStorage } from "ssr-safe-storage"
import { createJsonLdCollection, JsonLdCollection } from "jsonld-item"
import { createJsonLd } from "jsonld-item"
import getIdFromObject from "@/getIdFromObject"
import { filterItems } from "@/filterItems"
import { getIdFromIri } from "jsonld-item"
import { orderItems, paginateItems, parseCollectionParams } from "@/collectionParams"

export function localStorageRepository<T>({
  path,
}: {
  path: string
}): AsyncRepositoryInterface<T> {
  // Read-only: never persists. With nothing in storage, an empty collection is
  // returned in memory rather than creating a localStorage key.
  const load = (): JsonLdCollection<T> => {
    return (
      getInStorage<JsonLdCollection<T>>(path) ??
      createJsonLdCollection<T>({ type: path })
    )
  }

  // Writing is the only moment the localStorage key is created or updated.
  const save = (data: any) => {
    setInStorage(path, data)
  }

  const getItemsArray = (col: any): T[] => {
    // Forgiving: accepts either "collection" or "member"
    return (col?.collection ?? col?.member ?? []) as T[]
  }

  const setItemsArray = (col: any, items: T[]) => {
    if (Array.isArray(col?.collection)) {
      col.collection = items
    } else if (Array.isArray(col?.member)) {
      col.member = items
    } else {
      // Otherwise follow what createJsonLdCollection produces
      col.collection = items
    }

    col.totalItems = items.length
  }

  // Compares short forms, as getItem does, so an item stored under an IRI @id
  // is found from that @id as well as from its bare id. String() keeps numeric
  // ids working.
  const hasId = (item: any, id: string | undefined) =>
    String(getIdFromObject(item, true)) === getIdFromIri(String(id))

  return {
    getItem: async (params) => {
      const col = load()
      const items = getItemsArray(col)
      const id = getIdFromObject(params)

      if (!id) {
        throw new Error("Id Not founds")
      }

      const found = items.find((it: any) => {
        return getIdFromObject(it, true) === getIdFromIri(id)
      })

      if (!found) {
        throw new Error("Item not found in local storage repository with id : " + id)
      }

      return { data: found as T }
    },
    getCollection: async (params) => {
      // params: filters { "key" or "nested.key": value }, plus the API Platform
      // page, itemsPerPage and order[field]=asc|desc, applied after filtering
      const col = load()
      const items = getItemsArray(col)

      const { filters, order, page, itemsPerPage } = parseCollectionParams(params)
      const filtered = filterItems(items, filters)
      const pageItems = paginateItems(orderItems(filtered, order), {
        page,
        itemsPerPage,
      })

      // Return a fresh JSON-LD collection, filtered, keeping the same shape
      const data = {
        ...col,
      }

      setItemsArray(data, pageItems as T[])
      // The total before pagination, as hydra:totalItems reports it
      data.totalItems = filtered.length

      return { data }
    },
    // ... existing code ...
    removeItem: async (params) => {
      const col = load()
      const items = getItemsArray(col)
      const id = getIdFromObject(params)
      const newItems = items.filter((it: any) => !hasId(it, id))
      setItemsArray(col, newItems as T[])
      save(col)
      return { success: true }
    },
    createItem: async (params) => {
      const col = load()
      const items = getItemsArray(col)

      // Mint an @id when the item has none
      const item = createJsonLd({ type: path, object: params })

      items.push(item as T)
      setItemsArray(col, items as T[])
      save(col)

      return { data: item as T }
    },
    updateItem: async (params) => {
      const col = load()
      const items = getItemsArray(col)
      const id = getIdFromObject(params)
      if (!id) {
        throw new Error("updateItem requires an @id or id")
      }

      const idx = items.findIndex((it: any) => hasId(it, id))
      if (idx === -1) {
        throw new Error("Item not found to update with id :" + id)
      }
      const updated = { ...(items[idx] as any), ...(params as any) }
      items[idx] = updated as T
      setItemsArray(col, items as T[])
      save(col)

      return { data: updated as T }
    },
    replaceItem: async (params) => {
      const col = load()
      const items = getItemsArray(col)
      const id = getIdFromObject(params)
      if (!id) {
        throw new Error("replaceItem requires an @id or id")
      }
      const idx = items.findIndex((it: any) => hasId(it, id))
      if (idx === -1) {
        throw new Error("Item not found to replace")
      }
      const replacement = { ...(params as any) }
      // Garantir la conservation de l'identifiant
      if (!getIdFromObject(replacement)) {
        replacement["@id"] = id
      }
      items[idx] = replacement as T
      setItemsArray(col, items as T[])
      save(col)
      return { data: replacement as T }
    },
  }
}
