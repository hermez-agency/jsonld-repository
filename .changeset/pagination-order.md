---
"jsonld-repository": minor
---

`localStorageRepository.getCollection` now understands API Platform's `page`,
`itemsPerPage` and `order[field]=asc|desc` (dotted paths included), applied
after filtering, so stories show the same paginated, sorted lists as
production. `totalItems` keeps the total before pagination. Range and partial
filters are still not supported.
