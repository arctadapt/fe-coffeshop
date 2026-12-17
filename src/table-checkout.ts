import { readMenuConfig } from './config';
import type { CartLine } from './types';
const { base, merchant } = readMenuConfig(import.meta.env);
const menuBase = import.meta.env.VITE_MENU_PROXY === '1' && import.meta.env.VITE_CUSTOMER_SANDBOX_DIRECT_API !== '1' ? '/v1/menu' : base+'/menu';
type QuoteLine = {name: string; qty: number; options: string[]; line_total: number};
type QuoteTax = {name: string; percentage: number; amount: number};
export type TableQuote = {table_label: string; currency: 'IDR'; lines: QuoteLine[]; subtotal: number; taxes: QuoteTax[]; total_tax: number; total: number; payment_available: boolean; quoted_at: string};
const amount = (v: unknown): v is number => typeof v === 'number' && Number.isSafeInteger(v) && v >= 0 && v <= 2147483647;
function object(v: unknown): Record<string, unknown> { if (!v || typeof v !== 'object' || Array.isArray(v)) throw new Error('Rincian checkout tidak valid'); return v as Record<string, unknown>; }
function name(v: unknown): string { if (typeof v !== 'string' || !v.trim()) throw new Error('Rincian checkout tidak valid'); return v; }
function integer(v: unknown): number { if (!amount(v)) throw new Error('Total checkout tidak valid'); return v; }
export function parseQuote(value: unknown): TableQuote {
  const q = object(value);
  if (q.currency !== 'IDR' || typeof q.payment_available !== 'boolean' || !Array.isArray(q.lines) || !Array.isArray(q.taxes) || !q.lines.length) throw new Error('Rincian checkout tidak valid');
  const lines = q.lines.map(value => { const l = object(value); if (!Array.isArray(l.options)) throw new Error('Opsi tidak valid'); return {name: name(l.name), qty: integer(l.qty), options: l.options.map(name), line_total: integer(l.line_total)}; });
  const taxes = q.taxes.map(value => { const t = object(value); return {name: name(t.name), percentage: integer(t.percentage), amount: integer(t.amount)}; });
  const subtotal = integer(q.subtotal), total_tax = integer(q.total_tax), total = integer(q.total);
  if (lines.some(l => l.qty < 1 || l.qty > 99) || taxes.some(t => t.percentage > 100) || lines.reduce((n,l) => n+l.line_total,0) !== subtotal || taxes.reduce((n,t) => n+t.amount,0) !== total_tax || subtotal+total_tax !== total) throw new Error('Rincian checkout tidak konsisten');
  return {table_label: name(q.table_label), currency: 'IDR', lines, subtotal, taxes, total_tax, total, payment_available: q.payment_available, quoted_at: name(q.quoted_at)};
}
export function quoteInput(lines: CartLine[]) { return {lines: lines.map(line => ({product_id: line.product.id, qty: line.qty, addon_ids: line.options.map(a=>a.id)}))}; }
export async function fetchTableQuote(token: string, lines: CartLine[], signal: AbortSignal): Promise<TableQuote> {
  if (!merchant || !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(token)) throw new Error('Scan QR meja yang valid terlebih dahulu.');
  const response = await fetch(`${menuBase}/tables/${encodeURIComponent(token)}/quote`, {method:'POST', signal, cache:'no-store', headers:{'x-merchant-id':merchant,'Content-Type':'application/json'}, body:JSON.stringify(quoteInput(lines))});
  if (!response.ok) throw new Error(response.status===404?'Meja tidak aktif. Scan QR kembali.':response.status===422?'Produk atau opsi berubah. Periksa keranjang kembali.':'Rincian pesanan belum dapat dimuat.');
  return parseQuote(object(await response.json()).data);
}

export type CustomerPayment = {id:string;amount:number;status:'creating'|'unknown'|'pending'|'settled'|'failed'|'review';qr_url:string|null};
export function parseCustomerPayment(value:unknown):CustomerPayment {
 const p=object(value);
 if(p.mode!=='customer_gateway_sandbox'||p.payment_method!=='qris'||typeof p.id!=='string'||!UUID.test(p.id)||!['creating','unknown','pending','settled','failed','review'].includes(String(p.status))||!amount(p.amount)||p.amount===0)throw new Error('Status pembayaran tidak valid.');
 let qr_url:string|null=null;
 if(p.qr_url!==null){
  if(typeof p.qr_url!=='string'||p.status!=='pending')throw new Error('QR tidak valid.');
  const u=new URL(p.qr_url);
  if(u.origin!=='https://api.sandbox.midtrans.com'||u.username||u.password||u.search||u.hash||!/^\/v2\/qris\/[a-zA-Z0-9_-]+\/qr-code$/.test(u.pathname))throw new Error('QR tidak berasal dari Midtrans Sandbox.');
  qr_url=u.href;
 }
 return {id:p.id,amount:p.amount,status:p.status as CustomerPayment['status'],qr_url};
}
const UUID=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
async function paymentRequest(token:string,id:string,body?:unknown):Promise<CustomerPayment>{
 if(!merchant||!UUID.test(token)||!UUID.test(id))throw new Error('QR meja atau pembayaran tidak valid.');
 const response=await fetch(menuBase+'/tables/'+encodeURIComponent(token)+'/qris'+(body?'':'/'+encodeURIComponent(id)),{method:body?'POST':'GET',cache:'no-store',headers:{'x-merchant-id':merchant,'Content-Type':'application/json'},...(body?{body:JSON.stringify(body)}:{})});
 if(!response.ok)throw new Error(response.status===409?'Harga berubah atau pembayaran tidak cocok. Periksa rincian.':response.status===404?'Pembayaran belum ditemukan. Gunakan ulang ID yang sama.':response.status===503?'Midtrans Sandbox belum tersedia.':'Pembayaran belum dapat diperiksa. Coba lagi.');
 const p=parseCustomerPayment(object(await response.json()).data);if(p.id!==id)throw new Error('ID pembayaran tidak cocok.');return p;
}
export const createCustomerPayment=(token:string,id:string,lines:CartLine[],total:number)=>paymentRequest(token,id,{...quoteInput(lines),idempotency_id:id,expected_total:total,payment_method:'qris'});
export const checkCustomerPayment=(token:string,id:string)=>paymentRequest(token,id);
