export type AIRequestErrorCode = "aborted" | "timeout"

export class AIRequestError extends Error {
    readonly code: AIRequestErrorCode

    constructor(code: AIRequestErrorCode, message: string) {
        super(message)
        this.name = "AIRequestError"
        this.code = code
    }
}

export type AIRequestDeadline = {
    signal: AbortSignal
    timedOut(): boolean
    dispose(): void
}

export function createAIRequestDeadline(parentSignal: AbortSignal | undefined, timeoutMs = 30000): AIRequestDeadline {
    const controller = new AbortController()
    let timedOut = false
    let disposed = false

    const timer = setTimeout(() => {
        if (controller.signal.aborted) return
        timedOut = true
        controller.abort(new AIRequestError("timeout", "AI request timed out"))
    }, timeoutMs)

    function handleParentAbort() {
        if (controller.signal.aborted) return
        controller.abort(new AIRequestError("aborted", "AI request aborted"))
    }

    if (parentSignal) {
        if (parentSignal.aborted) {
            controller.abort(new AIRequestError("aborted", "AI request aborted"))
        } else {
            parentSignal.addEventListener("abort", handleParentAbort)
        }
    }

    return {
        signal: controller.signal,
        timedOut: () => timedOut,
        dispose: () => {
            if (disposed) return
            disposed = true
            clearTimeout(timer)
            parentSignal?.removeEventListener("abort", handleParentAbort)
        },
    }
}
