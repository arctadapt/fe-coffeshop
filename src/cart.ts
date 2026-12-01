import type { Addon, CartLine, Product } from './types.ts';
export const MAX_QTY = 99;
export const money = (value: number) => new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 }).format(value);
export function validMoney(value: unknown): value is number { return typeof value === 'number' && Number.isSafeInteger(value) && value >= 0; }
export function unitPrice(product: Product, options: Addon[]) { return product.price + options.reduce((sum, item) => sum + item.price, 0); }
export function totals(lines: CartLine[], taxPercent: number | null) { const subtotal = lines.reduce((sum, line) => sum + unitPrice(line.product, line.options) * line.qty, 0); const tax = taxPercent === null ? 0 : Math.round(subtotal * taxPercent / 100); return { subtotal, tax, total: subtotal + tax }; }
export function groupOptions(addons: Addon[]) { const groups = new Map<string, Addon[]>(); for (const addon of addons)
    groups.set(addon.type, [...(groups.get(addon.type) || []), addon]); return [...groups.entries()].sort(([a], [b]) => (['size', 'milk', 'sugar'].includes(a) ? ['size', 'milk', 'sugar'].indexOf(a) : 3) - (['size', 'milk', 'sugar'].includes(b) ? ['size', 'milk', 'sugar'].indexOf(b) : 3)); }
export function defaultOptions(product: Product) { return groupOptions(product.addons).map(([, options]) => options[0]); }
export type CartAction = {
    type: 'add';
    product: Product;
    options: Addon[];
} | {
    type: 'quantity';
    key: string;
    delta: -1 | 1;
} | {
    type: 'clear';
};
export function cartReducer(lines: CartLine[], action: CartAction): CartLine[] {
    if (action.type === 'clear')
        return [];
    if (action.type === 'quantity')
        return lines.map(line => line.key === action.key ? { ...line, qty: Math.min(MAX_QTY, line.qty + action.delta) } : line).filter(line => line.qty > 0);
    const key = JSON.stringify([action.product.id, ...action.options.map(item => item.id).sort()]);
    const old = lines.find(line => line.key === key);
    return old ? lines.map(line => line.key === key ? { ...line, product: action.product, options: action.options, qty: Math.min(MAX_QTY, line.qty + 1) } : line) : [...lines, { key, product: action.product, options: action.options, qty: 1 }];
}
