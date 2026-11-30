import { describe, expect, it } from "vitest"
import type { AsyncRepositoryInterface } from "@/repository"

export interface ContractItem {
  "@id"?: string
  id?: string
  title?: string
  author?: { name?: string }
}

/**
 * Builds a repository holding exactly `seed`. Called before every test, so
 * each one starts from a clean state.
 */
export type RepositoryFactory = (
  seed: ContractItem[]
) =>
  | AsyncRepositoryInterface<ContractItem>
  | Promise<AsyncRepositoryInterface<ContractItem>>

export interface RepositoryContractOptions {
  /** Name of the suite, shown in the test report. */
  name?: string
  /**
   * Declares a repository that cannot write. The write behaviours
   * (create, update, replace, remove) are then reported as skipped, by name,
   * instead of silently left out.
   */
  readOnly?: boolean
}

const seed = (): ContractItem[] => [
  { "@id": "/api/articles/1", id: "1", title: "First", author: { name: "Ada" } },
  { "@id": "/api/articles/2", id: "2", title: "Second" },
]

/** The three ways to point at the same item. */
const identities: Array<[string, ContractItem]> = [
  ["its @id (IRI)", { "@id": "/api/articles/1" }],
  ["its id", { id: "1" }],
  ["the full object", { "@id": "/api/articles/1", id: "1", title: "First" }],
]

/**
 * Registers the behaviours every repository must share: reading, identifying
 * an item by @id, by id or by full object, and writing. Call it inside a test
 * file, once per implementation.
 */
export function runRepositoryContract(
  factory: RepositoryFactory,
  { name = "repository", readOnly = false }: RepositoryContractOptions = {}
): void {
  const make = async () => factory(seed())
  const write = readOnly ? it.skip : it
  const label = (text: string) =>
    readOnly ? `${text} [exception: read-only repository]` : text

  describe(`${name} contract`, () => {
    describe("reading", () => {
      it("returns every seeded item", async () => {
        const repo = await make()
        const { data } = await repo.getCollection()
        expect(data.member).toHaveLength(2)
      })

      it("filters on a plain property", async () => {
        const repo = await make()
        const { data } = await repo.getCollection({ title: "Second" })
        expect(data.member).toHaveLength(1)
        expect(data.member[0].title).toBe("Second")
      })

      it("filters on a nested property", async () => {
        const repo = await make()
        const { data } = await repo.getCollection({ "author.name": "Ada" })
        expect(data.member).toHaveLength(1)
      })

      it.each(identities)("finds an item from %s", async (_, identity) => {
        const repo = await make()
        const { data } = await repo.getItem(identity)
        expect(data.title).toBe("First")
      })

      it("rejects an item that does not exist", async () => {
        const repo = await make()
        await expect(repo.getItem({ "@id": "/api/articles/404" })).rejects.toThrow()
        await expect(repo.getItem({ id: "404" })).rejects.toThrow()
      })
    })

    describe("writing", () => {
      write(label("creates an item that is then readable"), async () => {
        const repo = await make()
        const { data } = await repo.createItem({ title: "New" })
        expect(data.title).toBe("New")
        expect((await repo.getCollection()).data.member).toHaveLength(3)
      })

      write.each(identities)(
        label("updates an item from %s"),
        async (_, identity) => {
          const repo = await make()
          const { data } = await repo.updateItem({ ...identity, title: "X" })
          expect(data.title).toBe("X")
          const read = await repo.getItem({ id: "1" })
          expect(read.data.title).toBe("X")
          // A partial update keeps what it does not mention
          expect(read.data.author?.name).toBe("Ada")
          expect((await repo.getItem({ id: "2" })).data.title).toBe("Second")
        }
      )

      write.each(identities)(
        label("replaces an item from %s"),
        async (_, identity) => {
          const repo = await make()
          const { data } = await repo.replaceItem({ ...identity, title: "Y" })
          expect(data.title).toBe("Y")
          expect((await repo.getItem({ id: "1" })).data.title).toBe("Y")
          expect((await repo.getCollection()).data.member).toHaveLength(2)
        }
      )

      write.each(identities)(
        label("removes an item from %s"),
        async (_, identity) => {
          const repo = await make()
          await repo.removeItem(identity)
          const { data } = await repo.getCollection()
          expect(data.member).toHaveLength(1)
          expect(data.member[0].title).toBe("Second")
          await expect(repo.getItem({ id: "1" })).rejects.toThrow()
        }
      )
    })
  })
}
