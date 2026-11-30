---
"jsonld-repository": minor
---

Add the `jsonld-repository/testing` entry point with `runRepositoryContract(factory)`:
a reusable test suite that checks any repository against the shared behaviour
(reading, filtering, and identifying an item by `@id`, by `id` or by full object,
then create, update, replace and remove). `httpRepository`, `localStorageRepository`
and `memoryRepository` all run it. A read-only repository passes `{ readOnly: true }`
and its write checks show up as explicit skipped exceptions.
