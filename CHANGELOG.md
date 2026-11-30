# jsonld-repository

## 0.3.0

### Minor Changes

- 1bab181: Add `memoryRepository`: an in-memory implementation of the repository interface
  that accepts writes, seeded from fixtures, to demonstrate create and edit forms
  without touching storage. `createItem` mints an `@id` under `path`, and
  `removeItem` then `getItem` rejects like a 404. Filtering is shared with
  `localStorageRepository`.
- c631456: `localStorageRepository.getCollection` now understands API Platform's `page`,
  `itemsPerPage` and `order[field]=asc|desc` (dotted paths included), applied
  after filtering, so stories show the same paginated, sorted lists as
  production. `totalItems` keeps the total before pagination. Range and partial
  filters are still not supported.
- 18ddee2: Add the `jsonld-repository/testing` entry point with `runRepositoryContract(factory)`:
  a reusable test suite that checks any repository against the shared behaviour
  (reading, filtering, and identifying an item by `@id`, by `id` or by full object,
  then create, update, replace and remove). `httpRepository`, `localStorageRepository`
  and `memoryRepository` all run it. A read-only repository passes `{ readOnly: true }`
  and its write checks show up as explicit skipped exceptions.

## 0.2.0

### Minor Changes

- 2baaeab: Initial release: CRUD repositories over a JSON-LD API — one HTTP-backed, one
  reading fixtures from localStorage — behind a single interface, so the code
  consuming data doesn't care which one it holds.

  Covered by 5 tests, where the module had none.

### Patch Changes

- dea865d: Package metadata now point to Hermez: author `Hermez (https://hermez.dev)`, and
  repository, bugs and homepage to `github.com/hermez-agency/jsonld-repository`,
  where the repository now lives.
- 3f582c7: localStorageRepository: `updateItem`, `replaceItem` and `removeItem` now find an
  item stored under an IRI `@id` from its bare `id` too, comparing short forms as
  `getItem` already does. `{ id: "12" }` used to miss `{ "@id": "/things/12" }`:
  update and replace threw "Item not found", remove silently did nothing.
