import { useEffect, useRef, useState } from 'react';
import { reducedMotion } from './view-transition';
// Invert the same cubic Bezier used by the CSS motion tokens.
function ease(x: number) { let lo = 0, hi = 1; for (let i = 0; i < 12; i++) {
    const t = (lo + hi) / 2, u = 1 - t;
    const curve = 3 * u * u * t * .22 + 3 * u * t * t * .36 + t * t * t;
    if (curve < x)
        lo = t;
    else
        hi = t;
} const t = (lo + hi) / 2; return 1 - (1 - t) ** 3; }
export function useAnimatedNumber(value: number) {
    const [shown, setShown] = useState(value);
    const current = useRef(value);
    useEffect(() => { if (reducedMotion()) {
        current.current = value;
        setShown(value);
        return;
    } const start = current.current; let frame = 0; const time = performance.now(); const tick = (now: number) => { const p = Math.min(1, (now - time) / 300); current.current = Math.round(start + (value - start) * ease(p)); setShown(current.current); if (p < 1)
        frame = requestAnimationFrame(tick); }; frame = requestAnimationFrame(tick); return () => cancelAnimationFrame(frame); }, [value]);
    return shown;
}
