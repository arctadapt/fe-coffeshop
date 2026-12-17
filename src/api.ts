import type { Addon, Category, Product, CartLine, Receipt } from './types';
import { totals, validMoney } from './cart';
import { readMenuConfig } from './config';
import { demoPhoto } from './demo-photos';
const { base, merchant, shopName, mockOrder, estimatedTax } = readMenuConfig(import.meta.env);
export { merchant, shopName, mockOrder, estimatedTax };
export const storageKey = (key: string) => `coffee-shop:${merchant || 'unconfigured'}:${key}:v1`;
function record(value: unknown): Record<string, unknown> { if (!value || typeof value !== 'object' || Array.isArray(value))
    throw new Error('Format data menu tidak valid'); return value as Record<string, unknown>; }
function str(value: unknown) { if (typeof value !== 'string' || !value.trim())
    throw new Error('Data menu tidak lengkap'); return value; }
function price(value: unknown) { const numeric = typeof value === 'string' && /^\d+$/.test(value) ? Number(value) : value; if (!validMoney(numeric))
    throw new Error('Harga menu tidak valid'); return numeric; }
function image(value: unknown) { if (typeof value !== 'string' || !value)
    return null; try {
    const url = new URL(value, new URL(base).origin);
    return ['https:', 'http:'].includes(url.protocol) ? url.href : null;
}
catch {
    return null;
} }
function category(value: unknown): Category { const r = record(value); return { id: str(r.id), name: str(r.name), image_path: image(r.image_path) }; }
function addon(value: unknown): Addon { const r = record(value); return { id: str(r.id), name: str(r.name), type: str(r.type), price: price(r.price) }; }
export function product(value: unknown): Product { const r = record(value); return { id: str(r.id), name: str(r.name), price: price(r.price), desc: typeof r.desc === 'string' ? r.desc : null, image_path: image(r.image_path) || demoPhoto(merchant, str(r.name)), category_id: str(r.category_id), category: r.category ? category(r.category) : undefined, addons: Array.isArray(r.addons) ? r.addons.map(addon) : [] }; }
async function request(path: string, signal?: AbortSignal): Promise<unknown> {
    if (!merchant)
        throw new Error('Menu belum dikonfigurasi. Isi VITE_MERCHANT_ID terlebih dahulu.');
    let response: Response;
    try {
        const menuBase = import.meta.env.VITE_MENU_PROXY === '1' && import.meta.env.VITE_CUSTOMER_SANDBOX_DIRECT_API !== '1' ? '/v1/menu' : `${base}/menu`;
        response = await fetch(`${menuBase}${path}`, { headers: { 'x-merchant-id': merchant }, signal, cache: 'no-store' });
    }
    catch (error) {
        if (signal?.aborted)
            throw error;
        throw new Error('Koneksi menu tidak tersedia. Coba lagi');
    }
    if (!response.ok)
        throw new Error(response.status === 404 ? 'Menu kedai belum tersedia' : 'Menu tidak dapat dimuat. Coba lagi.');
    const envelope = record(await response.json());
    return envelope.data;
}
function list<T>(value: unknown, parse: (row: unknown) => T) { if (!Array.isArray(value))
    throw new Error('Daftar menu tidak valid'); return value.map(parse); }
export type VerifiedTable = { label: string; orderingEnabled: boolean };
export const api = {
    async table(token: string, signal?: AbortSignal): Promise<VerifiedTable> {
        const row = record(await request('/tables/' + encodeURIComponent(token), signal));
        return { label: str(row.label), orderingEnabled: row.ordering_enabled === true };
    },
    async bestSellers(signal?: AbortSignal) { return list(await request('/best-sellers', signal), product); },
    async categories(signal?: AbortSignal) { return list(await request('/categories', signal), category); },
    async products(page = 1, signal?: AbortSignal) { return list(await request(`/products?page=${page}&limit=50`, signal), product); },
    async detail(id: string, signal?: AbortSignal) { return product(await request(`/products/${encodeURIComponent(id)}`, signal)); },
    async createOrder(lines: CartLine[]): Promise<Receipt> {
        if (!mockOrder)
            throw new Error('Pemesanan pelanggan belum dibuka');
        if (!lines.length)
            throw new Error('Keranjang kosong');
        // Explicit simulation only. Does not create an order, debit money, or call the cashier API.
        await new Promise(resolve => setTimeout(resolve, 400));
        return { order_id: `DEMO-${crypto.randomUUID().slice(0, 8).toUpperCase()}`, total: totals(lines, estimatedTax).total, mock: true };
    },
};
