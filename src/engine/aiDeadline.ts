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
    let timedOutFlag = false
    let parentAbortHandler: (() => void) | null = null

    const timer = setTimeout(() => {
        timedOutFlag = true
        controller.abort(new AIRequestError("timeout", "AI request timed out"))
    }, timeoutMs)

    if (parentSignal) {
        if (parentSignal.aborted) {
            controller.abort(new AIRequestError("aborted", "AI request aborted"))
        } else {
            parentAbortHandler = () => {
                controller.abort(new AIRequestError("aborted", "AI request aborted"))
            }
            parentSignal.addEventListener("abort", parentAbortHandler)
        }
    }

    return {
        signal: controller.signal,
        timedOut: () => timedOutFlag,
        dispose: () => {
            clearTimeout(timer)
            if (parentAbortHandler && parentSignal) {
                parentSignal.removeEventListener("abort", parentAbortHandler)
            }
        },
    }
}