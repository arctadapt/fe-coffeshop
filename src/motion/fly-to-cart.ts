import { reducedMotion } from './view-transition';
export async function flyToCart(source: HTMLElement | null, target: HTMLElement | null) {
    if (!source || !target || reducedMotion())
        return;
    const a = source.getBoundingClientRect(), b = target.getBoundingClientRect();
    const clone = source.cloneNode(true) as HTMLElement;
    clone.removeAttribute('id');
    clone.setAttribute('aria-hidden', 'true');
    Object.assign(clone.style, { position: 'fixed', left: `${a.left}px`, top: `${a.top}px`, width: `${a.width}px`, height: `${a.height}px`, margin: '0', zIndex: '50', pointerEvents: 'none', viewTransitionName: 'none', objectFit: 'cover' });
    document.body.append(clone);
    try {
        await clone.animate([{ transform: 'translate(0,0) scale(1)', opacity: 1 }, { transform: `translate(${b.x + b.width / 2 - a.x - a.width / 2}px,${b.y + b.height / 2 - a.y - a.height / 2}px) scale(.12)`, opacity: 0 }], { duration: 450, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' }).finished;
    }
    catch { /* Navigation may interrupt the animation. */ }
    finally {
        clone.remove();
    }
}
