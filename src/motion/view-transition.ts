import { flushSync } from 'react-dom';
export function reducedMotion() { return window.matchMedia('(prefers-reduced-motion: reduce)').matches; }
export function transition(change: () => void) {
    if (reducedMotion() || !document.startViewTransition) {
        change();
        return;
    }
    document.startViewTransition(() => flushSync(change));
}
