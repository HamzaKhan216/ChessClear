import type { PieceSymbol } from "chess.js"
import type { square } from "./stockfish"
import { parseUciBestMove, parseUciStaticEval } from "./uci"

export type EngineJobErrorCode = "aborted" | "timeout" | "superseded" | "worker-error"

export class EngineJobError extends Error {
    readonly code: EngineJobErrorCode

    constructor(code: EngineJobErrorCode, message: string) {
        super(message)
        this.name = "EngineJobError"
        this.code = code
    }
}

export type EngineJobRequest = {
    positionFen?: string
    goCommand: string
    timeoutMs?: number
}

export type EngineJobResult = {
    bestMove: square[]
    promotion?: PieceSymbol
    staticEval: string[]
}

export interface EngineJobRunner {
    run(request: EngineJobRequest, signal: AbortSignal): Promise<EngineJobResult>
    dispose(): void
}

const DEFAULT_TIMEOUT_MS = 30000
const DRAIN_TIMEOUT_MS = 5000

interface Job {
    id: number
    request: EngineJobRequest
    signal: AbortSignal
    resolve: (result: EngineJobResult) => void
    reject: (error: EngineJobError) => void
    staticEval: string[] | null
    timeoutTimer: ReturnType<typeof setTimeout>
    abortHandler: () => void
}

type RunnerState = "idle" | "searching" | "draining" | "disposed"

class EngineJobRunnerImpl implements EngineJobRunner {
    private worker: Worker
    private state: RunnerState = "idle"
    private active: Job | null = null
    private pending: Job | null = null
    private nextJobId = 1
    private drainTerminalSeen = false
    private drainReadySeen = false
    private drainTimer: ReturnType<typeof setTimeout> | null = null

    constructor(worker: Worker) {
        this.worker = worker
        this.worker.addEventListener("message", this.handleMessage)
        this.worker.addEventListener("error", this.handleWorkerError)
    }

    run(request: EngineJobRequest, signal: AbortSignal): Promise<EngineJobResult> {
        if (this.state === "disposed") {
            return Promise.reject(new EngineJobError("worker-error", "Engine worker is unavailable"))
        }

        if (signal.aborted) {
            return Promise.reject(new EngineJobError("aborted", "Engine job aborted"))
        }

        if (this.state === "searching") {
            this.supersedeActive()
        }

        const { job, promise } = this.createJob(request, signal)

        if (this.state === "draining") {
            if (this.pending) this.settleJob(this.pending, new EngineJobError("superseded", "Engine job superseded"))
            this.pending = job
            this.armDrainTimer()
            this.tryStartPending()
            return promise
        }

        this.startSearch(job)
        return promise
    }

    dispose(): void {
        if (this.state === "disposed") return

        const active = this.active
        const pending = this.pending
        this.active = null
        this.pending = null

        if (active) this.settleJob(active, new EngineJobError("aborted", "Engine job aborted"))
        if (pending) this.settleJob(pending, new EngineJobError("aborted", "Engine job aborted"))

        this.state = "disposed"
        this.clearDrainTimer()
        this.worker.postMessage("stop")
        this.worker.removeEventListener("message", this.handleMessage)
        this.worker.removeEventListener("error", this.handleWorkerError)
    }

    private createJob(request: EngineJobRequest, signal: AbortSignal): { job: Job; promise: Promise<EngineJobResult> } {
        const id = this.nextJobId++

        let resolveJob!: (result: EngineJobResult) => void
        let rejectJob!: (error: EngineJobError) => void

        const promise = new Promise<EngineJobResult>((resolve, reject) => {
            resolveJob = resolve
            rejectJob = reject
        })

        const job: Job = {
            id,
            request,
            signal,
            resolve: resolveJob,
            reject: rejectJob,
            staticEval: null,
            timeoutTimer: setTimeout(() => this.handleJobTimeout(job), request.timeoutMs ?? DEFAULT_TIMEOUT_MS),
            abortHandler: () => this.handleJobAbort(job),
        }

        signal.addEventListener("abort", job.abortHandler)

        return { job, promise }
    }

    private startSearch(job: Job) {
        this.active = job
        this.state = "searching"
        job.staticEval = null

        if (job.request.positionFen) this.worker.postMessage(`position fen ${job.request.positionFen}`)
        this.worker.postMessage(job.request.goCommand)
    }

    private supersedeActive() {
        const active = this.active
        this.active = null

        if (active) {
            this.worker.postMessage("stop")
            this.settleJob(active, new EngineJobError("superseded", "Engine job superseded"))
        }

        this.enterDraining()
    }

    private enterDraining() {
        this.state = "draining"
        this.drainTerminalSeen = false
        this.drainReadySeen = false
        this.worker.postMessage("isready")
    }

    private tryStartPending() {
        if (this.state !== "draining") return

        if (!this.pending) {
            if (this.drainTerminalSeen) {
                this.state = "idle"
                this.clearDrainTimer()
            }
            return
        }

        if (!this.drainTerminalSeen || !this.drainReadySeen) return

        const job = this.pending
        this.pending = null
        this.clearDrainTimer()
        this.startSearch(job)
    }

    private armDrainTimer() {
        this.clearDrainTimer()
        this.drainTimer = setTimeout(() => {
            this.drainTimer = null
            const pending = this.pending
            if (!pending) return
            this.pending = null
            this.settleJob(pending, new EngineJobError("timeout", "Engine job timed out"))
        }, DRAIN_TIMEOUT_MS)
    }

    private clearDrainTimer() {
        if (!this.drainTimer) return
        clearTimeout(this.drainTimer)
        this.drainTimer = null
    }

    private handleJobAbort(job: Job) {
        if (this.active === job) {
            this.active = null
            this.worker.postMessage("stop")
            this.settleJob(job, new EngineJobError("aborted", "Engine job aborted"))
            this.enterDraining()
            return
        }

        if (this.pending === job) {
            this.pending = null
            this.settleJob(job, new EngineJobError("aborted", "Engine job aborted"))
        }
    }

    private handleJobTimeout(job: Job) {
        if (this.active === job) {
            this.active = null
            this.worker.postMessage("stop")
            this.settleJob(job, new EngineJobError("timeout", "Engine job timed out"))
            this.enterDraining()
            return
        }

        if (this.pending === job) {
            this.pending = null
            this.settleJob(job, new EngineJobError("timeout", "Engine job timed out"))
        }
    }

    private settleJob(job: Job, error: EngineJobError) {
        clearTimeout(job.timeoutTimer)
        job.signal.removeEventListener("abort", job.abortHandler)
        job.reject(error)
    }

    private handleMessage = (event: MessageEvent) => {
        if (this.state === "disposed") return

        const line = typeof event.data === "string" ? event.data : ""

        if (line.startsWith("bestmove")) {
            this.handleBestMove(line)
            return
        }

        if (line.trim() === "readyok") {
            this.drainReadySeen = true
            this.tryStartPending()
            return
        }

        if (this.state === "searching" && this.active) {
            const staticEval = parseUciStaticEval(line)
            if (staticEval) this.active.staticEval = staticEval
        }
    }

    private handleBestMove(line: string) {
        if (this.state === "searching" && this.active) {
            const active = this.active
            this.active = null

            const parsed = parseUciBestMove(line)
            const result: EngineJobResult = {
                bestMove: parsed?.movement ?? [],
                ...(parsed?.promotion ? { promotion: parsed.promotion } : {}),
                staticEval: active.staticEval ?? ["cp", "0"],
            }

            this.state = "idle"
            clearTimeout(active.timeoutTimer)
            active.signal.removeEventListener("abort", active.abortHandler)
            active.resolve(result)
            return
        }

        if (this.state === "draining") {
            this.drainTerminalSeen = true
            this.tryStartPending()
        }
    }

    private handleWorkerError = () => {
        if (this.state === "disposed") return

        const active = this.active
        const pending = this.pending
        this.active = null
        this.pending = null

        if (active) this.settleJob(active, new EngineJobError("worker-error", "Engine worker failed"))
        if (pending) this.settleJob(pending, new EngineJobError("worker-error", "Engine worker failed"))

        this.state = "disposed"
        this.clearDrainTimer()
        this.worker.removeEventListener("message", this.handleMessage)
        this.worker.removeEventListener("error", this.handleWorkerError)
    }
}

const runners = new WeakMap<Worker, EngineJobRunner>()

export function getEngineJobRunner(worker: Worker): EngineJobRunner {
    const existing = runners.get(worker)
    if (existing) return existing

    const runner = new EngineJobRunnerImpl(worker)
    runners.set(worker, runner)
    return runner
}
