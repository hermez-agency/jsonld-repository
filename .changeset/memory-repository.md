---
"jsonld-repository": minor
---

Add `memoryRepository`: an in-memory implementation of the repository interface
that accepts writes, seeded from fixtures, to demonstrate create and edit forms
without touching storage. `createItem` mints an `@id` under `path`, and
`removeItem` then `getItem` rejects like a 404. Filtering is shared with
`localStorageRepository`.
