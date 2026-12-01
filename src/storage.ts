import { storageKey, product } from './api';
import { MAX_QTY, cartReducer } from './cart';
import type { CartLine } from './types';
export function read<T>(key: string, fallback: T): T { try {
    const value = localStorage.getItem(storageKey(key));
    return value ? JSON.parse(value) as T : fallback;
}
catch {
    return fallback;
} }
export function write(key: string, value: unknown) { try {
    localStorage.setItem(storageKey(key), JSON.stringify(value));
}
catch { /* Storage may be unavailable in private browsing. */ } }
export function loadCart(key = 'cart'): CartLine[] {
    try {
        const raw = read<unknown>(key, []);
        if (!Array.isArray(raw))
            return [];
        let result: CartLine[] = [];
        for (const item of raw.slice(0, 100)) {
            const p = product(item.product);
            if (!Number.isInteger(item.qty) || item.qty < 1 || item.qty > MAX_QTY || !Array.isArray(item.options))
                continue;
            const ids = new Set(item.options.map((option: {
                id: string;
            }) => option.id));
            const options = p.addons.filter(a => ids.has(a.id));
            if (options.length !== ids.size || new Set(options.map(a => a.type)).size !== options.length)
                continue;
            for (let i = 0; i < item.qty; i++)
                result = cartReducer(result, { type: 'add', product: p, options });
        }
        return result;
    }
    catch {
        return [];
    }
}
