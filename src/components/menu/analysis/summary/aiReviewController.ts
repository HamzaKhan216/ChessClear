export type AIReviewStatus = "idle" | "loading" | "success" | "error" | "canceled"

export type AIReviewState = { status: AIReviewStatus; error?: string }

interface ActiveRequest {
    id: number
    controller: AbortController
}

export type AIReviewRequest = { id: number; signal: AbortSignal }

export function createAIReviewController(notify: (state: AIReviewState) => void) {
    let disposed = false
    let activeRequest: ActiveRequest | null = null
    let nextId = 1
    let tabSwitchTimer: ReturnType<typeof setTimeout> | null = null

    function clearTabSwitchTimer() {
        if (tabSwitchTimer !== null) {
            clearTimeout(tabSwitchTimer)
            tabSwitchTimer = null
        }
    }

    function start(): AIReviewRequest {
        if (disposed) throw new Error("AI review controller is disposed")

        clearTabSwitchTimer()

        if (activeRequest) {
            activeRequest.controller.abort()
        }

        const controller = new AbortController()
        const id = nextId++
        activeRequest = { id, controller }
        notify({ status: "loading" })
        return { id, signal: controller.signal }
    }

    function succeed(id: number): void {
        if (disposed) return
        if (!activeRequest || activeRequest.id !== id) return
        clearTabSwitchTimer()
        activeRequest = null
        notify({ status: "success" })
    }

    function fail(id: number, error: unknown): void {
        if (disposed) return
        if (!activeRequest || activeRequest.id !== id) return
        clearTabSwitchTimer()
        activeRequest = null
        const message = error instanceof Error ? error.message : "AI insights failed"
        notify({ status: "error", error: message })
    }

    function cancel(id: number): void {
        if (disposed) return
        if (!activeRequest || activeRequest.id !== id) return
        clearTabSwitchTimer()
        activeRequest.controller.abort()
        activeRequest = null
        notify({ status: "canceled" })
    }

    function scheduleTabSwitch(callback: () => void, delayMs: number): void {
        clearTabSwitchTimer()
        tabSwitchTimer = setTimeout(() => {
            if (!disposed) {
                tabSwitchTimer = null
                callback()
            }
        }, delayMs)
    }

    function dispose(): void {
        if (disposed) return
        disposed = true
        if (activeRequest) {
            activeRequest.controller.abort()
            activeRequest = null
        }
        clearTabSwitchTimer()
    }

    return { start, succeed, fail, cancel, scheduleTabSwitch, dispose }
}