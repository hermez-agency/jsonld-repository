import { memoryRepository } from "@/memoryRepository"
import { runRepositoryContract } from "@/testing"

runRepositoryContract(
  (items) => memoryRepository({ path: "/api/articles", items }),
  {
    name: "memoryRepository",
  }
)
