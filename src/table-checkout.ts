import { readMenuConfig } from './config';
import type { CartLine } from './types';
const { base, merchant } = readMenuConfig(import.meta.env);
type QuoteLine = {name: string; qty: number; options: string[]; line_total: number};
type QuoteTax = {name: string; percentage: number; amount: number};
export type TableQuote = {table_label: string; currency: 'IDR'; lines: QuoteLine[]; subtotal: number; taxes: QuoteTax[]; total_tax: number; total: number; payment_available: false; quoted_at: string};
const amount = (v: unknown): v is number => typeof v === 'number' && Number.isSafeInteger(v) && v >= 0 && v <= 2147483647;
function object(v: unknown): Record<string, unknown> { if (!v || typeof v !== 'object' || Array.isArray(v)) throw new Error('Rincian checkout tidak valid'); return v as Record<string, unknown>; }
function name(v: unknown): string { if (typeof v !== 'string' || !v.trim()) throw new Error('Rincian checkout tidak valid'); return v; }
function integer(v: unknown): number { if (!amount(v)) throw new Error('Total checkout tidak valid'); return v; }
export function parseQuote(value: unknown): TableQuote {
  const q = object(value);
  if (q.currency !== 'IDR' || q.payment_available !== false || !Array.isArray(q.lines) || !Array.isArray(q.taxes) || !q.lines.length) throw new Error('Rincian checkout tidak valid');
  const lines = q.lines.map(value => { const l = object(value); if (!Array.isArray(l.options)) throw new Error('Opsi tidak valid'); return {name: name(l.name), qty: integer(l.qty), options: l.options.map(name), line_total: integer(l.line_total)}; });
  const taxes = q.taxes.map(value => { const t = object(value); return {name: name(t.name), percentage: integer(t.percentage), amount: integer(t.amount)}; });
  const subtotal = integer(q.subtotal), total_tax = integer(q.total_tax), total = integer(q.total);
  if (lines.some(l => l.qty < 1 || l.qty > 99) || taxes.some(t => t.percentage > 100) || lines.reduce((n,l) => n+l.line_total,0) !== subtotal || taxes.reduce((n,t) => n+t.amount,0) !== total_tax || subtotal+total_tax !== total) throw new Error('Rincian checkout tidak konsisten');
  return {table_label: name(q.table_label), currency: 'IDR', lines, subtotal, taxes, total_tax, total, payment_available: false, quoted_at: name(q.quoted_at)};
}
export function quoteInput(lines: CartLine[]) { return {lines: lines.map(line => ({product_id: line.product.id, qty: line.qty, addon_ids: line.options.map(a=>a.id)}))}; }
export async function fetchTableQuote(token: string, lines: CartLine[], signal: AbortSignal): Promise<TableQuote> {
  if (!merchant || !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(token)) throw new Error('Scan QR meja yang valid terlebih dahulu.');
  const response = await fetch(`${base}/menu/tables/${encodeURIComponent(token)}/quote`, {method:'POST', signal, cache:'no-store', headers:{'x-merchant-id':merchant,'Content-Type':'application/json'}, body:JSON.stringify(quoteInput(lines))});
  if (!response.ok) throw new Error(response.status===404?'Meja tidak aktif. Scan QR kembali.':response.status===422?'Produk atau opsi berubah. Periksa keranjang kembali.':'Rincian pesanan belum dapat dimuat.');
  return parseQuote(object(await response.json()).data);
}
