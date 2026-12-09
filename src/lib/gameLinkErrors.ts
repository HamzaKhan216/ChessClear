export const INVALID_LINK_ERROR: [string, string] = [
    "Not a game link",
    "Paste a Chess.com or Lichess game URL."
]

export const GAME_NOT_FOUND_ERROR: [string, string] = [
    "Game not found",
    "That game isn't in this account's public history. Check the username, or try the other player's username."
]

export const USER_NOT_FOUND_ERROR: [string, string] = [
    "Account not found",
    "No Chess.com account with that username."
]

export const NETWORK_ERROR: [string, string] = [
    "Couldn't reach Chess.com",
    "Check your internet connection and try again."
]

export const RATE_LIMITED_ERROR: [string, string] = [
    "Too many requests",
    "Chess.com is rate-limiting us. Wait a moment and try again."
]

export const INVALID_PGN_ERROR: [string, string] = [
    "Couldn't read that game",
    "The game data came back in a format we couldn't parse."
]
