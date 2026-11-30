import { beforeEach } from "vitest"
import { setInStorage } from "ssr-safe-storage"
import { localStorageRepository } from "@/localStorageRepository"
import { runRepositoryContract } from "@/testing"

beforeEach(() => localStorage.clear())

runRepositoryContract(
  (items) => {
    setInStorage("/api/articles", {
      "@id": "/api/articles",
      "@type": "Collection",
      member: items,
      totalItems: items.length,
    })
    return localStorageRepository({ path: "/api/articles" })
  },
  { name: "localStorageRepository" }
)
