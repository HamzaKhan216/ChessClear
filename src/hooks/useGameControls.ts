import { RefObject, useEffect, useRef } from 'react';
import { resolveGameShortcut } from './gameControlShortcuts';

interface ControlsProps {
    regionRef: RefObject<HTMLElement | null>;
    onBack: () => void;
    onForward: () => void;
    onFirst: () => void;
    onLast: () => void;
    onTogglePlay: () => void;
    canControl: boolean;
}

export function useGameControls({
    regionRef,
    onBack,
    onForward,
    onFirst,
    onLast,
    onTogglePlay,
    canControl
}: ControlsProps) {
    const lastPressedRef = useRef<number>(0);

    useEffect(() => {
        const region = regionRef.current;
        if (!region) return;

        const regionElement: HTMLElement = region;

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
            }, regionElement.contains(element));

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
            }

            lastPressedRef.current = now;
        }

        regionElement.addEventListener('keydown', handleKeyDown);
        return () => regionElement.removeEventListener('keydown', handleKeyDown);
    }, [regionRef, canControl, onBack, onForward, onFirst, onLast, onTogglePlay]);
}
