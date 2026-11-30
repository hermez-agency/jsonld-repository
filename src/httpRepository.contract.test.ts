import { beforeEach, vi } from "vitest"
import type { ContractItem } from "@/testing"

// The API client captures `fetch` when it is imported, so the stub is
// installed first and delegates to whichever fake API the test has set up.
const api = vi.hoisted(() => {
  const state = {
    handler: (async () => new Response(null, { status: 404 })) as (
      request: Request
    ) => Promise<Response>,
  }
  globalThis.fetch = ((input: Request | string, init?: RequestInit) =>
    state.handler(
      input instanceof Request ? input : new Request(input, init)
    )) as typeof fetch
  return state
})

import { httpRepository } from "@/httpRepository"
import { runRepositoryContract } from "@/testing"

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/ld+json" },
  })

/** A minimal API Platform: one collection, items addressed by their short id. */
const fakeApi = (path: string, items: ContractItem[]) => {
  let store = items.map((it) => ({ ...it }))
  const shortId = (it: ContractItem) => String(it.id ?? it["@id"]?.split("/").pop())

  return async (request: Request): Promise<Response> => {
    const url = new URL(request.url)
    const body = ["POST", "PUT", "PATCH"].includes(request.method)
      ? await request.json()
      : undefined

    if (url.pathname === path) {
      if (request.method === "POST") {
        const id = String(store.length + 100)
        const item = { ...body, "@id": `${path}/${id}`, id }
        store = [...store, item]
        return json(item, 201)
      }
      const filters = [...url.searchParams.entries()]
      const member = store.filter((it: any) =>
        filters.every(([key, value]) => {
          const actual = key.split(".").reduce((o: any, k) => o?.[k], it)
          return String(actual).toLowerCase().includes(value.toLowerCase())
        })
      )
      return json({
        "@id": path,
        "@type": "Collection",
        member,
        totalItems: member.length,
      })
    }

    const id = url.pathname.slice(path.length + 1)
    const idx = store.findIndex((it) => shortId(it) === id)
    if (idx === -1) return json({ title: "Not Found", status: 404 }, 404)
    if (request.method === "GET") return json(store[idx])
    if (request.method === "DELETE") {
      store = store.filter((_, i) => i !== idx)
      return new Response(null, { status: 204 })
    }
    const next =
      request.method === "PATCH"
        ? { ...store[idx], ...body }
        : { "@id": store[idx]["@id"], id: store[idx].id, ...body }
    store = store.map((it, i) => (i === idx ? next : it))
    return json(next)
  }
}

beforeEach(() => {
  api.handler = async () => new Response(null, { status: 404 })
})

runRepositoryContract(
  (items) => {
    api.handler = fakeApi("/api/articles", items)
    return httpRepository<ContractItem>({ path: "/api/articles" })
  },
  { name: "httpRepository" }
)
