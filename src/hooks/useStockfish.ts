import { useEffect, useRef, useState, useCallback } from 'react';

import { prepareStockfish as prepareEngine } from '@/engine/stockfish';
import { getAproxMemory as getMem, wasmSupported as wasmOk, wasmThreadsSupported as threadsOk } from '@/engine/wasmChecks';

export type EngineStatus = "loading" | "ready" | "error";

export function useStockfish(setErrors: (title: string, message: string) => void) {
    const engineWorkerRef = useRef<Worker | null>(null);
    const [status, setStatus] = useState<EngineStatus>("loading");
    const [attempt, setAttempt] = useState(0);

    useEffect(() => {
        if (typeof window === 'undefined') return;

        if (!wasmOk()) {
            setErrors('WebAssembly not supported', 'The app may run very slow. Try updating your browser for better performance.');
        }

        let workerUrl = `${process.env.NEXT_PUBLIC_BASE_PATH || ""}/engine/stockfish-18-lite-single.js`;
        let threads = 1;

        if (threadsOk()) {
            workerUrl = `${process.env.NEXT_PUBLIC_BASE_PATH || ""}/engine/stockfish-18-lite.js`;
            threads = typeof navigator !== 'undefined' && navigator.hardwareConcurrency ? Math.max(1, navigator.hardwareConcurrency - 1) : 2;
        }

        let stockfish: Worker

        try {
            stockfish = new window.Worker(workerUrl);
        } catch (error) {
            console.error("Stockfish worker creation failed:", error);
            setStatus("error");
            setErrors('Engine Error', "Failed to prepare the chess engine. Please try reloading the page or restarting your browser.");
            return;
        }

        if (!stockfish) {
            setStatus("error");
            setErrors('Engine Error', "Failed to prepare the chess engine. Please try reloading the page or restarting your browser.");
            return;
        }

        engineWorkerRef.current = stockfish;

        const controller = new AbortController();
        const hash = Math.floor(getMem() / 4);
        let cancelled = false;

        stockfish.onerror = (e) => {
            console.error("Stockfish worker error:", e);
            if (cancelled) return;
            setStatus("error");
            setErrors('Engine Error', "There was an error initializing the Stockfish engine. Make sure your browser supports WebAssembly and you have a stable network to download the engine files.");
        };

        const errorTimeout = setTimeout(() =>
            setErrors('Engine Timeout', "The browser is taking longer than expected to download the Chess Engine. If your connection is slow, it may take a moment (approx. 7 MB). Try waiting a bit longer or restarting your browser."),
        30000);

        prepareEngine(stockfish, threads, hash, controller.signal)
            .then(() => {
                clearTimeout(errorTimeout);
                if (cancelled) return;
                setStatus("ready");
            })
            .catch((err) => {
                console.error("Stockfish initialization rejected:", err);
                clearTimeout(errorTimeout);
                if (cancelled) return;
                setStatus("error");
                setErrors('Engine Error', "Failed to prepare the chess engine. Please try reloading the page or restarting your browser.");
            });

        return () => {
            cancelled = true;
            clearTimeout(errorTimeout);
            controller.abort();
            stockfish.terminate();
            if (engineWorkerRef.current === stockfish) engineWorkerRef.current = null;
        };
    }, [attempt]);

    const postMessage = useCallback((message: string) => {
        engineWorkerRef.current?.postMessage(message);
    }, []);

    const retry = useCallback(() => {
        const current = engineWorkerRef.current;
        if (current) {
            current.terminate();
            engineWorkerRef.current = null;
        }
        setStatus("loading");
        setAttempt(previous => previous + 1);
    }, []);

    return {
        status,
        workerRef: engineWorkerRef,
        postMessage,
        retry
    };
}
