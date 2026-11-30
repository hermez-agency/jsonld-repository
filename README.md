# jsonld-repository

[![CI](https://github.com/hermez-agency/jsonld-repository/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/hermez-agency/jsonld-repository/actions/workflows/ci.yml)

CRUD repositories over a JSON-LD API, behind one interface — so the code that
consumes data doesn't care whether it comes from the network or from
`localStorage`.

```ts
import { httpRepository, localStorageRepository } from "jsonld-repository"

const articles = httpRepository<Article>({ path: "/api/articles" })

await articles.getCollection({ published: true })
await articles.getItem({ "@id": "/api/articles/42" })
await articles.createItem({ title: "Draft" })
await articles.updateItem({ "@id": "/api/articles/42", title: "Final" })
await articles.removeItem({ "@id": "/api/articles/42" })
```

Swapping the backing store changes one line:

```ts
const articles = localStorageRepository<Article>({ path: "/api/articles" })
```

## Installation

```bash
pnpm add jsonld-repository
```

It builds on [`jsonld-api-client`](https://github.com/hermez-agency/jsonld-api-client) for HTTP and [`ssr-safe-storage`](https://github.com/hermez-agency/ssr-safe-storage) for the local variant; both come along as dependencies.

## The interface

Every repository satisfies `AsyncRepositoryInterface<T>`:

| Method | Purpose |
| --- | --- |
| `getCollection(params?)` | The collection, optionally filtered |
| `getItem(params)` | One item, by IRI or by id |
| `createItem(body)` | POST |
| `updateItem(body)` | PATCH — a partial update |
| `replaceItem(body)` | PUT — a full replacement |
| `removeItem(params)` | DELETE |

Identifying an item is deliberately forgiving: `{ "@id": "/api/articles/42" }`,
`{ id: "42" }` or the whole JSON-LD object all work. When the value is already
an API IRI it is used as the URL directly, which is what lets you pass an item
straight back to the repository it came from.

## `httpRepository`

Talks to the API through `jsonld-api-client`, so it inherits its authentication
and headers — configure the client once and the repositories follow.

Errors surface as `ApiError`, carrying the `application/problem+json` body:

```ts
try {
  await articles.createItem({})
} catch (error) {
  if (error instanceof ApiError) {
    error.response.data.violations?.forEach((v) =>
      console.log(v.propertyPath, v.message)
    )
  }
}
```

A `204 No Content` on delete resolves with `data: undefined` rather than
throwing on an empty body.

## `localStorageRepository`

Reads a collection stored under `path` and filters it in memory. Filters accept
dotted paths, so `{ "author.name": "Ada" }` reaches into nested objects.

After filtering it also reads API Platform's `page`, `itemsPerPage` (30 when
only `page` is given) and `order[field]=asc|desc` (dotted paths allowed, e.g.
`"order[author.name]": "asc"`). `totalItems` is the total before pagination.
Range and partial filters are not supported.

It is **read-only**: it never writes back, and reading a collection that isn't
there returns an empty one without creating the key. It exists to feed views
from fixtures — a demo, a story, a test — with the same calls the HTTP one
serves in production.

## `memoryRepository`

Same interface, but held in memory and **writable**: `createItem`, `updateItem`,
`replaceItem` and `removeItem` all work. Seed it with fixtures and a create or
edit form can be demonstrated without touching storage. It filters like
`localStorageRepository`.

```ts
const articles = memoryRepository<Article>({
  path: "/api/articles",
  items: [{ "@id": "/api/articles/1", title: "First" }],
})

const { data } = await articles.createItem({ title: "Draft" })
data["@id"] // "/api/articles/<generated>" — always under `path`

await articles.removeItem({ "@id": "/api/articles/1" })
await articles.getItem({ "@id": "/api/articles/1" }) // rejects, like a 404
```

Nothing is persisted: a reload starts again from the fixtures, and calls resolve
immediately, with no simulated network latency. The seed array is copied, so
writes never reach your fixtures.

## Contract tests

`jsonld-repository/testing` exports a vitest suite that any
`AsyncRepositoryInterface` must pass: reading, filtering, and identifying an item
by `@id`, by `id` or by full object, then create, update, replace and remove.

```ts
import { runRepositoryContract } from "jsonld-repository/testing"

runRepositoryContract(
  (items) => memoryRepository({ path: "/api/articles", items }),
  { name: "memoryRepository" }
)
```

The factory receives the items to seed and returns a fresh repository. For a
repository that cannot write, pass `{ readOnly: true }`: the write checks are
then reported as skipped exceptions instead of being left out silently.

## Development

```bash
pnpm install
pnpm test
pnpm typecheck
pnpm lint
pnpm build
```

## Author

A Hermez product — [hermez.dev](https://hermez.dev).

## License

MIT
