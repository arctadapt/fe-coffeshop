import { ArrowLeft, LockKeyhole, ReceiptText } from 'lucide-react';
import { useResource } from '../hooks';
import { fetchTableQuote, quoteInput } from '../table-checkout';
import type { CartLine } from '../types';
import { Price } from '../components/Price';
import { State } from '../components/State';
export function TableCheckout({token,lines,back}:{token:string;lines:CartLine[];back:()=>void}) {
  const key = JSON.stringify([token,quoteInput(lines)]);
  const quote = useResource(signal=>fetchTableQuote(token,lines,signal),key);
  const q = quote.data;
  return <main className="screen checkout-review">
    <header className="checkout-heading"><button className="icon-button" onClick={back} aria-label="Kembali ke keranjang"><ArrowLeft/></button><h1>Checkout</h1></header>
    {quote.loading?<State message="Memeriksa pesanan dan harga…"/>:quote.error||!q?<State message={quote.error||'Rincian belum tersedia'} retry={quote.retry}/>:<>
      <section className="checkout-panel enter-item"><div className="checkout-row"><span className="muted">Pesanan di tempat</span><strong>{q.table_label}</strong></div><h2><ReceiptText/> Rincian pesanan</h2>{q.lines.map((line,i)=><div className="checkout-row checkout-item" key={i}><div><strong>{line.qty} × {line.name}</strong>{line.options.length>0&&<p className="muted">{line.options.join(' · ')}</p>}</div><Price value={line.line_total} animate={false}/></div>)}</section>
      <section className="checkout-panel enter-item"><h2>Ringkasan pembayaran</h2><div className="checkout-row"><span>Subtotal</span><Price value={q.subtotal}/></div>{q.taxes.map((tax,i)=><div className="checkout-row" key={i}><span>{tax.name} ({tax.percentage}%)</span><Price value={tax.amount}/></div>)}<div className="checkout-row checkout-total"><strong>Total</strong><Price value={q.total}/></div><p className="muted">Harga dihitung ulang oleh server. Belum menjadi transaksi.</p></section>
      <section className="checkout-panel enter-item"><h2><LockKeyhole/> Metode pembayaran</h2><div className="checkout-row"><strong>QRIS</strong><span className="muted">Satu-satunya metode</span></div><p className="muted">Pembayaran QRIS pelanggan belum diaktifkan. Pesanan belum dikirim ke kitchen dan tidak ada dana yang ditagih.</p></section>
      <footer className="checkout-review-footer"><button className="primary" disabled>Bayar QRIS <Price value={q.total}/></button><button className="secondary" onClick={back}>Ubah pesanan</button></footer>
    </>}
  </main>;
}
