import { describe, it, expect } from "vitest"
import {
  INVALID_LINK_ERROR, GAME_NOT_FOUND_ERROR, USER_NOT_FOUND_ERROR,
  NETWORK_ERROR, RATE_LIMITED_ERROR, INVALID_PGN_ERROR,
} from "./gameLinkErrors"

describe("game link errors", () => {
  it.each([
    [INVALID_LINK_ERROR, "Not a game link", "Paste a Chess.com or Lichess game URL."],
    [USER_NOT_FOUND_ERROR, "Account not found", "No Chess.com account with that username."],
    [NETWORK_ERROR, "Couldn't reach Chess.com", "Check your internet connection and try again."],
    [RATE_LIMITED_ERROR, "Too many requests", "Chess.com is rate-limiting us. Wait a moment and try again."],
    [INVALID_PGN_ERROR, "Couldn't read that game", "The game data came back in a format we couldn't parse."],
  ])("has the expected title and detail", (error, title, detail) => {
    expect(error[0]).toBe(title)
    expect(error[1]).toBe(detail)
  })

  it("scopes the not-found message to the searched account", () => {
    expect(GAME_NOT_FOUND_ERROR[0]).toBe("Game not found")
    expect(GAME_NOT_FOUND_ERROR[1]).toBe("That game isn't in this account's public history. Check the username, or try the other player's username.")
  })
})
