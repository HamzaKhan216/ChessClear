import { describe, it, expect } from "vitest"
import { FAQ } from "./faq"

describe("analyze page FAQ", () => {
  it("tells the player they can paste a game link", () => {
    const importEntry = FAQ.find(entry => entry.q.includes("import"))
    expect(importEntry?.a).toMatch(/game link/i)
  })

  it("still promises that no data is sent to a server", () => {
    const engineEntry = FAQ.find(entry => entry.q.includes("analysis work"))
    expect(engineEntry?.a).toMatch(/No data is sent to any server/)
  })
})
