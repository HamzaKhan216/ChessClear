import { useEffect, useRef } from 'react';
import { resolveGameShortcut } from './gameControlShortcuts';

interface ControlsProps {
    onBack: () => void;
    onForward: () => void;
    onFirst: () => void;
    onLast: () => void;
    onTogglePlay: () => void;
    onFlip?: () => void;
    canControl: boolean;
}

export function useGameControls({
    onBack,
    onForward,
    onFirst,
    onLast,
    onTogglePlay,
    onFlip,
    canControl
}: ControlsProps) {
    const lastPressedRef = useRef<number>(0);

    useEffect(() => {
        function handleKeyDown(e: KeyboardEvent) {
            if (!canControl) return;

            const element = e.target as HTMLElement;

            const shortcut = resolveGameShortcut({
                key: e.key,
                altKey: e.altKey,
                ctrlKey: e.ctrlKey,
                metaKey: e.metaKey,
                shiftKey: e.shiftKey,
                repeat: e.repeat,
                target: {
                    tagName: element.tagName,
                    type: element.getAttribute('type') ?? undefined,
                    role: element.getAttribute('role'),
                    isContentEditable: element.isContentEditable,
                },
            });

            if (!shortcut) return;

            const now = new Date().getTime();
            const minPressInterval = 25;
            if (now - lastPressedRef.current < minPressInterval) return;

            e.preventDefault();

            switch (shortcut) {
                case 'back':
                    onBack();
                    break;
                case 'forward':
                    onForward();
                    break;
                case 'first':
                    onFirst();
                    break;
                case 'last':
                    onLast();
                    break;
                case 'togglePlay':
                    onTogglePlay();
                    break;
                case 'flip':
                    onFlip?.();
                    break;
            }

            lastPressedRef.current = now;
        }

        document.addEventListener('keydown', handleKeyDown);
        return () => document.removeEventListener('keydown', handleKeyDown);
    }, [canControl, onBack, onForward, onFirst, onLast, onTogglePlay, onFlip]);
}
