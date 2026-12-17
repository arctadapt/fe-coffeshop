import { ArrowLeft, LockKeyhole, ReceiptText, RefreshCw, ScanLine } from 'lucide-react';
import { useRef, useState } from 'react';
import { useResource } from '../hooks';
import { fetchTableQuote, quoteInput, createCustomerPayment, checkCustomerPayment, type CustomerPayment } from '../table-checkout';
import type { CartLine } from '../types';
import { Price } from '../components/Price';
import { State } from '../components/State';
export function TableCheckout({token,lines,back,complete}:{token:string;lines:CartLine[];back:()=>void;complete:()=>void}) {
  const key = JSON.stringify([token,quoteInput(lines)]);
  const quote = useResource(signal=>fetchTableQuote(token,lines,signal),key);
  const q = quote.data;
  const storage = 'coffee-shop:customer-sandbox:'+token;
  const [attempt,setAttempt]=useState<{id:string;cart:string;total:number}|null>(()=>{try{const raw=JSON.parse(localStorage.getItem(storage)||'null');return raw&&typeof raw.id==='string'&&typeof raw.cart==='string'&&Number.isSafeInteger(raw.total)?raw:null;}catch{return null;}});
  const [payment,setPayment]=useState<CustomerPayment|null>(null),[busy,setBusy]=useState(false),[error,setError]=useState('');
  const lock=useRef(false);
  async function run(mode:'create'|'check'){
    if(lock.current)return;
    lock.current=true;setBusy(true);setError('');
    try{
      if(mode==='check'){if(!attempt)return;setPayment(await checkCustomerPayment(token,attempt.id));return;}
      if(!q?.payment_available||q.total<1)return;
      const current=attempt||{id:crypto.randomUUID(),cart:key,total:q.total};
      if(current.cart!==key||current.total!==q.total)throw new Error('Keranjang berubah. Periksa pembayaran yang sudah dibuat terlebih dahulu.');
      // Persist before sending: a timeout or reload must reuse the same idempotency ID.
      localStorage.setItem(storage,JSON.stringify(current));setAttempt(current);
      setPayment(await createCustomerPayment(token,current.id,lines,current.total));
    }catch(e){setError(e instanceof Error?e.message:'Pembayaran belum dapat diproses.');}
    finally{lock.current=false;setBusy(false);}
  }
  function finish(){if(payment?.status!=='settled')return;localStorage.removeItem(storage);setAttempt(null);if(attempt?.cart===key)complete();else back();}
  function restart(){if(payment?.status!=='failed')return;localStorage.removeItem(storage);setAttempt(null);setPayment(null);setError('');quote.retry();}
  const status=payment?.status;
  const canCreate=!!q?.payment_available&&(!attempt||(!payment&&attempt.cart===key&&attempt.total===q.total));

  return <main className="screen checkout-review">
    <header className="checkout-heading"><button className="icon-button" onClick={back} disabled={busy||!!attempt} aria-label="Kembali ke keranjang"><ArrowLeft/></button><h1>Checkout</h1></header>
    {quote.loading?<State message="Memeriksa pesanan dan harga…"/>:quote.error||!q?<State message={quote.error||'Rincian belum tersedia'} retry={quote.retry}/>:<>
      <section className="checkout-panel enter-item"><div className="checkout-row"><span className="muted">Pesanan di tempat</span><strong>{q.table_label}</strong></div><h2><ReceiptText/> Rincian pesanan</h2>{q.lines.map((line,i)=><div className="checkout-row checkout-item" key={i}><div><strong>{line.qty} × {line.name}</strong>{line.options.length>0&&<p className="muted">{line.options.join(' · ')}</p>}</div><Price value={line.line_total} animate={false}/></div>)}</section>
      <section className="checkout-panel enter-item"><h2>Ringkasan pembayaran</h2><div className="checkout-row"><span>Subtotal</span><Price value={q.subtotal}/></div>{q.taxes.map((tax,i)=><div className="checkout-row" key={i}><span>{tax.name} ({tax.percentage}%)</span><Price value={tax.amount}/></div>)}<div className="checkout-row checkout-total"><strong>Total</strong><Price value={q.total}/></div><p className="muted">Harga dihitung ulang oleh server. Belum menjadi transaksi.</p></section>
      <section className="checkout-panel enter-item"><h2><LockKeyhole/> Metode pembayaran</h2><div className="checkout-row"><strong>QRIS</strong><span className="muted">Satu-satunya metode</span></div><p className="muted">{q.payment_available?'Midtrans Sandbox · hanya pengujian, tidak ada dana nyata.':'Midtrans Sandbox belum diaktifkan untuk kedai ini.'} Pesanan uji tidak dikirim ke kitchen produksi.</p></section>
      <footer className="checkout-review-footer">{!attempt&&<button className="primary" disabled={!canCreate||busy} onClick={()=>void run('create')}>Bayar QRIS <Price value={q.total}/></button>}<button className="secondary" disabled={busy||!!attempt} onClick={back}>Ubah pesanan</button></footer>
    </>}
    {attempt&&<section className="checkout-panel enter-item"><h2><ScanLine/> QRIS Sandbox</h2><p className="muted">Total uji: <Price value={attempt.total} animate={false}/></p>
      {payment?.qr_url&&<img src={payment.qr_url} alt="QRIS Midtrans Sandbox" referrerPolicy="no-referrer" style={{display:'block',width:'min(100%, 260px)',height:'auto',margin:'12px auto',background:'#fff'}}/>}
      <p role="status">{status==='settled'?'Pembayaran sandbox terverifikasi.':status==='failed'?'Pembayaran sandbox gagal atau kedaluwarsa.':status==='review'?'Status perlu diperiksa petugas.':status==='pending'?'Menunggu pembayaran sandbox.':'Pembayaran belum terkonfirmasi. Periksa status sebelum membuat pembayaran lain.'}</p>
      {status==='settled'?<button className="primary" onClick={finish}>Selesai</button>:status==='failed'?<button className="secondary" onClick={restart}>Mulai ulang checkout</button>:<><button className="primary" disabled={busy} onClick={()=>void run('check')}><RefreshCw size={16}/> {busy?'Memeriksa…':'Cek status pembayaran'}</button>{canCreate&&!payment&&<button className="secondary" disabled={busy} onClick={()=>void run('create')}>Pulihkan QR dengan ID yang sama</button>}</>}
    </section>}
    {error&&<p className="error" role="alert">{error}</p>}
  </main>;
}
