import { describe, expect, it } from "vitest"
import { memoryRepository } from "@/memoryRepository"

interface Article {
  "@id"?: string
  id?: string
  title?: string
  author?: { name?: string }
}

const seed = (): Article[] => [
  { "@id": "/api/articles/1", title: "First", author: { name: "Ada" } },
  { "@id": "/api/articles/2", title: "Second" },
]

const make = () =>
  memoryRepository<Article>({ path: "/api/articles", items: seed() })

describe("memoryRepository", () => {
  it("reads and filters the seeded collection", async () => {
    const repo = make()
    expect((await repo.getCollection()).data.member).toHaveLength(2)
    const { data } = await repo.getCollection({ "author.name": "ada" })
    expect(data.member).toHaveLength(1)
    expect(data.totalItems).toBe(1)
  })

  it("finds an item by IRI or bare id", async () => {
    const repo = make()
    expect((await repo.getItem({ "@id": "/api/articles/2" })).data.title).toBe(
      "Second"
    )
    expect((await repo.getItem({ id: "1" })).data.title).toBe("First")
  })

  it("mints an @id under path on create, and the item is then readable", async () => {
    const repo = make()
    const { data } = await repo.createItem({ title: "New" })
    expect(data["@id"]).toMatch(/^\/api\/articles\/.+/)
    expect((await repo.getItem({ "@id": data["@id"]! })).data.title).toBe("New")
    expect((await repo.getCollection()).data.member).toHaveLength(3)
  })

  it("updates partially and replaces fully", async () => {
    const repo = make()
    const updated = await repo.updateItem({ "@id": "/api/articles/1", title: "X" })
    expect(updated.data.author?.name).toBe("Ada")
    const replaced = await repo.replaceItem({ "@id": "/api/articles/1", title: "Y" })
    expect(replaced.data.author).toBeUndefined()
    expect((await repo.getItem({ id: "1" })).data.title).toBe("Y")
  })

  it("rejects getItem after removeItem, like a 404", async () => {
    const repo = make()
    await repo.removeItem({ "@id": "/api/articles/1" })
    await expect(repo.getItem({ "@id": "/api/articles/1" })).rejects.toThrow()
    await expect(repo.removeItem({ id: "1" })).rejects.toThrow()
  })

  it("does not alter the seed fixtures", async () => {
    const items = seed()
    const repo = memoryRepository<Article>({ path: "/api/articles", items })
    await repo.updateItem({ id: "1", title: "Changed" })
    expect(items[0].title).toBe("First")
  })
})
