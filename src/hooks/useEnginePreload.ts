'use client';

import { useEffect, useRef, useState } from 'react';
import { wasmThreadsSupported } from '@/engine/wasmChecks';

const BASE = process.env.NEXT_PUBLIC_BASE_PATH || '';

function getEngineFiles(): string[] {
    if (wasmThreadsSupported()) {
        return [`${BASE}/engine/stockfish-18-lite.js`, `${BASE}/engine/stockfish-18-lite.wasm`];
    }
    return [`${BASE}/engine/stockfish-18-lite-single.js`, `${BASE}/engine/stockfish-18-lite-single.wasm`];
}

async function fetchWithProgress(
    url: string,
    onProgress: (loaded: number) => void,
    signal?: AbortSignal
): Promise<Response> {
    const res = await fetch(url, { signal });
    if (!res.ok) throw new Error(`Failed to fetch ${url}`);

    const contentLength = Number(res.headers.get('content-length')) || 0;
    if (!contentLength || !res.body) {
        onProgress(1);
        return res;
    }

    const reader = res.body.getReader();
    const chunks: Uint8Array[] = [];
    let received = 0;

    while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        chunks.push(value);
        received += value.length;
        onProgress(received / contentLength);
    }

    const allChunks = new Uint8Array(chunks.reduce((a, c) => a + c.length, 0));
    let offset = 0;
    for (const chunk of chunks) {
        allChunks.set(chunk, offset);
        offset += chunk.length;
    }

    return new Response(allChunks, {
        status: res.status,
        statusText: res.statusText,
        headers: res.headers,
    });
}

export function useEnginePreload() {
    const [progress, setProgress] = useState(0);
    const [loading, setLoading] = useState(false);
    const [done, setDone] = useState(false);
    const abortRef = useRef<AbortController | null>(null);

    useEffect(() => {
        if (typeof window === 'undefined') return;

        const alreadyCached = sessionStorage.getItem('engine_preloaded');
        if (alreadyCached) {
            setDone(true);
            return;
        }

        const controller = new AbortController();
        abortRef.current = controller;
        setLoading(true);

        const files = getEngineFiles();
        let completed = 0;

        const trackProgress = () => {
            setProgress(Math.min(99, Math.round((completed / files.length) * 100)));
        };

        Promise.all(
            files.map((url) =>
                fetchWithProgress(
                    url,
                    (fileProgress) => {
                        setProgress(Math.min(99, Math.round(((completed + fileProgress) / files.length) * 100)));
                    },
                    controller.signal
                ).then(() => {
                    completed++;
                    trackProgress();
                })
            )
        )
            .then(() => {
                setProgress(100);
                sessionStorage.setItem('engine_preloaded', '1');
                setTimeout(() => {
                    setDone(true);
                    setLoading(false);
                }, 400);
            })
            .catch((err) => {
                if (err.name !== 'AbortError') {
                    console.warn('[EnginePreload] Failed:', err);
                    setLoading(false);
                }
            });

        return () => {
            controller.abort();
        };
    }, []);

    return { progress, loading, done };
}
