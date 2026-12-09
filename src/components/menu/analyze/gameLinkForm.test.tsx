import { describe, it, expect, vi } from "vitest"
import { render, screen, fireEvent } from "@testing-library/react"
import { GameLinkUsernamePrompt, GameLinkStatus } from "./gameLinkForm"

describe("GameLinkUsernamePrompt", () => {
  it("submits the trimmed username", () => {
    const onSubmit = vi.fn()
    render(<GameLinkUsernamePrompt onSubmit={onSubmit} />)
    fireEvent.change(screen.getByPlaceholderText("Which Chess.com account played this game?"), { target: { value: "  itz_hamzakhan  " } })
    fireEvent.click(screen.getByRole("button", { name: "Analyze" }))
    expect(onSubmit).toHaveBeenCalledWith("itz_hamzakhan")
  })

  it("submits on Enter", () => {
    const onSubmit = vi.fn()
    render(<GameLinkUsernamePrompt onSubmit={onSubmit} />)
    const input = screen.getByPlaceholderText("Which Chess.com account played this game?")
    fireEvent.change(input, { target: { value: "itz_hamzakhan" } })
    fireEvent.submit(input.closest("form") as HTMLFormElement)
    expect(onSubmit).toHaveBeenCalledWith("itz_hamzakhan")
  })

  it("does not submit an empty username", () => {
    const onSubmit = vi.fn()
    render(<GameLinkUsernamePrompt onSubmit={onSubmit} />)
    fireEvent.change(screen.getByPlaceholderText("Which Chess.com account played this game?"), { target: { value: "   " } })
    fireEvent.click(screen.getByRole("button", { name: "Analyze" }))
    expect(onSubmit).not.toHaveBeenCalled()
  })
})

describe("GameLinkStatus", () => {
  it("shows the message and cancels", () => {
    const onCancel = vi.fn()
    render(<GameLinkStatus message="Scanning month 34 of 156…" onCancel={onCancel} />)
    expect(screen.getByText("Scanning month 34 of 156…")).toBeTruthy()
    fireEvent.click(screen.getByRole("button", { name: "Cancel" }))
    expect(onCancel).toHaveBeenCalled()
  })
})
