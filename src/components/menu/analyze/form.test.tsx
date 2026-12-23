import { describe, it, expect, vi, beforeEach } from "vitest"
import { render, screen, fireEvent, waitFor, within } from "@testing-library/react"
import { useState } from "react"
import Form, { FORMATS, isLinkFormat } from "./form"
import { ErrorsContext, type PageErrorProps } from "@/context/errors"
import type { Data } from "@/context/analyze"
import { fetchLichessPgn, resolveChessComGame } from "@/lib/gameLinkFetch"

vi.mock("next/image", () => ({
    default: (props: { alt: string, src: string }) => <span data-testid="img" data-src={props.src} />,
}))

vi.mock("@/lib/gameLinkFetch", () => ({
    fetchLichessPgn: vi.fn(),
    resolveChessComGame: vi.fn(),
}))

const setErrors = vi.fn()
const selectGame = vi.fn()

const ANALYZABLE_PGN = "[Event \"Test\"]\n\n1. e4 e5 2. Nf3 Nc6 3. Bb5 a6 *"

function toastMessages() {
    return setErrors.mock.calls.map(call => {
        const updater = call[0] as (previous: PageErrorProps[]) => PageErrorProps[]
        const next = updater([])
        return { title: next[0].title, description: next[0].description, type: next[0].type }
    })
}

function renderForm(onData: (data: Data) => void = vi.fn()) {
    function Harness() {
        const [selected, select] = useState(0)
        return (
            <ErrorsContext.Provider value={{ errors: [[], setErrors] }}>
                <Form setData={onData} selectGame={selectGame} depth={[15, vi.fn()]} selected={[selected, select]} />
            </ErrorsContext.Provider>
        )
    }
    render(<Harness />)
    return { onData }
}

function selectLinkFormat() {
    fireEvent.click(screen.getByText("Game Link"))
}

function pasteLink(link: string) {
    const textarea = screen.getByPlaceholderText("Paste a game link (Chess.com or Lichess)") as HTMLTextAreaElement
    fireEvent.change(textarea, { target: { value: link } })
    return textarea
}

function submitMain() {
    fireEvent.click(screen.getByRole("button", { name: "Analyze" }))
}

beforeEach(() => {
    localStorage.clear()
    setErrors.mockReset()
    selectGame.mockReset()
    vi.mocked(fetchLichessPgn).mockReset()
    vi.mocked(resolveChessComGame).mockReset()
})

describe("analyze input focus outline", () => {
    it("leaves room above the input so the focus ring is not clipped by the scroll container", () => {
        renderForm()
        const textarea = screen.getByPlaceholderText("Enter your Chess.com user here")
        const form = textarea.closest("form") as HTMLFormElement
        const topPadding = form.className.match(/(?:^|\s)pt-([0-9.]+)(?:\s|$)/)?.[1]
        expect(topPadding).toBeDefined()
        expect(Number(topPadding) * 4).toBeGreaterThanOrEqual(4)
    })
})

describe("FORMATS", () => {
    it("appends Game Link at index 4 so saved format indices do not shift", () => {
        expect(FORMATS.map(f => f[0])).toEqual(["Chess.com", "Lichess.org", "PGN", "FEN", "Game Link"])
    })

    it("marks Game Link as the link kind", () => {
        expect(FORMATS[4][2]).toBe("link")
        expect(isLinkFormat(4)).toBe(true)
        expect(isLinkFormat(2)).toBe(false)
    })
})

describe("Game Link import", () => {
    it("rejects a malformed link with exactly one error", async () => {
        renderForm()
        selectLinkFormat()
        pasteLink("not a link")
        submitMain()

        await waitFor(() => expect(toastMessages()).toHaveLength(1))
        expect(toastMessages()[0].title).toBe("Not a game link")
        expect(toastMessages()[0].type).toBe("error")
    })

    it("loads a Lichess game without a username", async () => {
        vi.mocked(fetchLichessPgn).mockResolvedValue(ANALYZABLE_PGN)
        const { onData } = renderForm()
        selectLinkFormat()
        pasteLink("https://lichess.org/L07dBpjM")
        submitMain()

        await waitFor(() => expect(onData).toHaveBeenCalled())
        expect(vi.mocked(fetchLichessPgn)).toHaveBeenCalledWith("L07dBpjM", expect.anything())
        expect(onData).toHaveBeenCalledWith({ format: "pgn", string: ANALYZABLE_PGN })
        expect(toastMessages()).toHaveLength(0)
    })

    it("loads a Chess.com game when the link names the account", async () => {
        vi.mocked(resolveChessComGame).mockResolvedValue({ ok: true, pgn: ANALYZABLE_PGN })
        const { onData } = renderForm()
        selectLinkFormat()
        pasteLink("https://www.chess.com/game/live/188843389674?username=itz_hamzakhan&move=0")
        submitMain()

        await waitFor(() => expect(onData).toHaveBeenCalled())
        expect(vi.mocked(resolveChessComGame)).toHaveBeenCalledWith(
            "itz_hamzakhan", "188843389674", "live", expect.anything(), expect.any(Function)
        )
        expect(onData).toHaveBeenCalledWith({ format: "pgn", string: ANALYZABLE_PGN, username: "itz_hamzakhan" })
    })

    it("asks for the account when the Chess.com link has no username", async () => {
        renderForm()
        selectLinkFormat()
        pasteLink("https://www.chess.com/game/live/188843389674")
        submitMain()

        expect(await screen.findByPlaceholderText("Which Chess.com account played this game?")).toBeTruthy()
        expect(vi.mocked(resolveChessComGame)).not.toHaveBeenCalled()
    })

    it("resolves with the username typed into the prompt", async () => {
        vi.mocked(resolveChessComGame).mockResolvedValue({ ok: true, pgn: ANALYZABLE_PGN })
        const { onData } = renderForm()
        selectLinkFormat()
        pasteLink("https://www.chess.com/game/live/188843389674")
        submitMain()

        const input = await screen.findByPlaceholderText("Which Chess.com account played this game?")
        fireEvent.change(input, { target: { value: "itz_hamzakhan" } })
        fireEvent.click(within(input.closest("form") as HTMLFormElement).getByRole("button", { name: "Analyze" }))

        await waitFor(() => expect(onData).toHaveBeenCalled())
        expect(vi.mocked(resolveChessComGame)).toHaveBeenCalledWith(
            "itz_hamzakhan", "188843389674", "live", expect.anything(), expect.any(Function)
        )
        expect(onData).toHaveBeenCalledWith({ format: "pgn", string: ANALYZABLE_PGN, username: "itz_hamzakhan" })
    })

    it.each([
        ["not-found", "Game not found", "error"],
        ["user-not-found", "Account not found", "error"],
        ["network", "Couldn't reach Chess.com", "error"],
        ["rate-limited", "Too many requests", "warning"],
    ] as const)("maps the %s reason to one toast", async (reason, title, type) => {
        vi.mocked(resolveChessComGame).mockResolvedValue({ ok: false, reason })
        const { onData } = renderForm()
        selectLinkFormat()
        pasteLink("https://www.chess.com/game/live/188843389674?username=itz_hamzakhan")
        submitMain()

        await waitFor(() => expect(toastMessages()).toHaveLength(1))
        expect(toastMessages()[0].title).toBe(title)
        expect(toastMessages()[0].type).toBe(type)
        expect(onData).not.toHaveBeenCalled()
    })

    it("reports an unparseable PGN and does not load it", async () => {
        vi.mocked(resolveChessComGame).mockResolvedValue({ ok: true, pgn: "this is not a pgn <<<" })
        const { onData } = renderForm()
        selectLinkFormat()
        pasteLink("https://www.chess.com/game/live/188843389674?username=itz_hamzakhan")
        submitMain()

        await waitFor(() => expect(toastMessages()).toHaveLength(1))
        expect(toastMessages()[0].title).toBe("Couldn't read that game")
        expect(onData).not.toHaveBeenCalled()
    })

    it("shows a cancellable status line while resolving", async () => {
        vi.mocked(resolveChessComGame).mockImplementation((_username, _gameId, _gameType, signal) =>
            new Promise((_resolve, reject) => {
                signal?.addEventListener("abort", () => {
                    const error = new Error("aborted")
                    error.name = "AbortError"
                    reject(error)
                })
            })
        )
        const { onData } = renderForm()
        selectLinkFormat()
        const textarea = pasteLink("https://www.chess.com/game/live/188843389674?username=itz_hamzakhan")
        submitMain()

        await screen.findByText("Finding that game…")
        expect(screen.queryByRole("button", { name: "Analyze" })).toBeNull()

        fireEvent.click(screen.getByRole("button", { name: "Cancel" }))

        await waitFor(() => expect(screen.getByRole("button", { name: "Analyze" })).toBeTruthy())
        expect(textarea.value).toBe("https://www.chess.com/game/live/188843389674?username=itz_hamzakhan")
        expect(onData).not.toHaveBeenCalled()
        expect(toastMessages()).toHaveLength(0)
    })
})
