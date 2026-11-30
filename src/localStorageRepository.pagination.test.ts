import { beforeEach, describe, expect, it } from "vitest"
import { localStorageRepository } from "@/localStorageRepository"
import { setInStorage } from "ssr-safe-storage"

interface Article {
  "@id": string
  title: string
  rank?: number
  author?: { name?: string }
}

const members: Article[] = [
  {
    "@id": "/api/articles/1",
    title: "Charlie",
    rank: 10,
    author: { name: "Grace" },
  },
  { "@id": "/api/articles/2", title: "alpha", rank: 2, author: { name: "Ada" } },
  { "@id": "/api/articles/3", title: "Bravo", author: { name: "Ada" } },
  { "@id": "/api/articles/4", title: "Delta", rank: 5, author: { name: "Linus" } },
  { "@id": "/api/articles/5", title: "Echo", rank: 7, author: { name: "Grace" } },
]

const repo = () => localStorageRepository<Article>({ path: "/api/articles" })
const titles = (data: { member: Article[] }) => data.member.map((m) => m.title)

describe("localStorageRepository, pagination and order", () => {
  beforeEach(() => {
    localStorage.clear()
    setInStorage("/api/articles", {
      "@id": "/api/articles",
      "@type": "Collection",
      member: members,
      totalItems: members.length,
    })
  })

  it("slices with page and itemsPerPage", async () => {
    const { data } = await repo().getCollection({ page: 2, itemsPerPage: 2 })
    expect(titles(data)).toEqual(["Bravo", "Delta"])
  })

  it("accepts string values, as they come from a query string", async () => {
    const { data } = await repo().getCollection({ page: "3", itemsPerPage: "2" })
    expect(titles(data)).toEqual(["Echo"])
  })

  it("returns an empty page past the end", async () => {
    const { data } = await repo().getCollection({ page: 9, itemsPerPage: 2 })
    expect(data.member).toEqual([])
  })

  it("starts at page 1 when only itemsPerPage is given", async () => {
    const { data } = await repo().getCollection({ itemsPerPage: 2 })
    expect(titles(data)).toEqual(["Charlie", "alpha"])
  })

  it("returns everything without pagination params", async () => {
    const { data } = await repo().getCollection()
    expect(data.member).toHaveLength(5)
  })

  it("keeps totalItems at the total before pagination", async () => {
    const { data } = await repo().getCollection({ page: 1, itemsPerPage: 2 })
    expect(data.member).toHaveLength(2)
    expect(data.totalItems).toBe(5)
  })

  it("counts the filtered total, not the stored one", async () => {
    const { data } = await repo().getCollection({
      "author.name": "Ada",
      itemsPerPage: 1,
    })
    expect(data.member).toHaveLength(1)
    expect(data.totalItems).toBe(2)
  })

  it("sorts ascending and descending with order[field]", async () => {
    const asc = await repo().getCollection({ "order[title]": "asc" })
    expect(titles(asc.data)).toEqual(["alpha", "Bravo", "Charlie", "Delta", "Echo"])

    const desc = await repo().getCollection({ "order[title]": "desc" })
    expect(titles(desc.data)).toEqual(["Echo", "Delta", "Charlie", "Bravo", "alpha"])
  })

  it("sorts numbers numerically and puts missing values last", async () => {
    const asc = await repo().getCollection({ "order[rank]": "asc" })
    expect(titles(asc.data)).toEqual(["alpha", "Delta", "Echo", "Charlie", "Bravo"])

    const desc = await repo().getCollection({ "order[rank]": "desc" })
    expect(titles(desc.data)).toEqual(["Charlie", "Echo", "Delta", "alpha", "Bravo"])
  })

  it("sorts on a dotted path, and accepts a nested order object", async () => {
    const flat = await repo().getCollection({
      "order[author.name]": "asc",
      "order[title]": "desc",
    })
    expect(titles(flat.data)).toEqual(["Bravo", "alpha", "Echo", "Charlie", "Delta"])

    const nested = await repo().getCollection({ order: { "author.name": "desc" } })
    expect(nested.data.member[0].author?.name).toBe("Linus")
  })

  it("does not treat order and pagination params as filters", async () => {
    const { data } = await repo().getCollection({
      page: 1,
      "order[title]": "asc",
      title: "o",
    })
    expect(titles(data)).toEqual(["Bravo", "Echo"])
  })

  it("filters, then sorts, then paginates", async () => {
    const { data } = await repo().getCollection({
      "author.name": "Grace",
      "order[rank]": "asc",
      page: 1,
      itemsPerPage: 1,
    })
    expect(titles(data)).toEqual(["Echo"])
    expect(data.totalItems).toBe(2)
  })

  it("does not write anything back to storage", async () => {
    const before = localStorage.getItem("/api/articles")
    await repo().getCollection({ "order[title]": "desc", itemsPerPage: 2 })
    expect(localStorage.getItem("/api/articles")).toBe(before)
  })
})
