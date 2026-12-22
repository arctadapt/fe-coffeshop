import { ArrowLeft, LockKeyhole, ReceiptText, RefreshCw, ScanLine, CheckCircle2, Copy, ExternalLink } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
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
  const [copyStatus,setCopyStatus]=useState('');
  const [autoStatus,setAutoStatus]=useState('');
  useEffect(()=>{
    if(!attempt||payment?.status==='settled'||payment?.status==='failed'||payment?.status==='review')return;
    let live=true;
    async function poll(){
      if(!live||lock.current)return;
      lock.current=true;
      try{const result=await checkCustomerPayment(token,attempt!.id);if(result.amount!==attempt!.total)throw new Error('Nominal tidak cocok.');if(live){setPayment(result);setAutoStatus('');}}
      catch{if(live)setAutoStatus('Status belum dapat diperiksa otomatis. Gunakan Cek status.');}
      finally{lock.current=false;}
    }
    const timer=window.setInterval(()=>void poll(),10000);
    return()=>{live=false;window.clearInterval(timer);};
  },[attempt?.id,attempt?.total,token,payment?.status]);
  async function copyQr(){
    if(!payment?.qr_url)return;
    try{await navigator.clipboard.writeText(payment.qr_url);setCopyStatus('Tautan QRIS disalin.');}
    catch{setCopyStatus('Salin tautan QRIS dari kolom di bawah.');}
  }
  async function run(mode:'create'|'check'){
    if(lock.current)return;
    lock.current=true;setBusy(true);setError('');
    try{
      if(mode==='check'){if(!attempt)return;const result=await checkCustomerPayment(token,attempt.id);if(result.amount!==attempt.total)throw new Error('Nominal pembayaran tidak cocok.');setPayment(result);return;}
      if(!q?.payment_available||q.total<1)return;
      const current=attempt||{id:crypto.randomUUID(),cart:key,total:q.total};
      if(current.cart!==key||current.total!==q.total)throw new Error('Keranjang berubah. Periksa pembayaran yang sudah dibuat terlebih dahulu.');
      // Persist before sending: a timeout or reload must reuse the same idempotency ID.
      localStorage.setItem(storage,JSON.stringify(current));setAttempt(current);
      const result=await createCustomerPayment(token,current.id,lines,current.total);if(result.amount!==current.total)throw new Error('Nominal pembayaran tidak cocok.');setPayment(result);
    }catch(e){setError(e instanceof Error?e.message:'Pembayaran belum dapat diproses.');}
    finally{lock.current=false;setBusy(false);}
  }
  function finish(){if(payment?.status!=='settled')return;localStorage.removeItem(storage);setAttempt(null);if(attempt?.cart===key)complete();else back();}
  function restart(){if(payment?.status!=='failed')return;localStorage.removeItem(storage);setAttempt(null);setPayment(null);setError('');quote.retry();}
  const status=payment?.status;
  const canCreate=!!q?.payment_available&&(!attempt||(!payment&&attempt.cart===key&&attempt.total===q.total));

  return <main className="screen checkout-review">
    <header className="checkout-heading"><button className="icon-button" onClick={back} disabled={busy||!!attempt} aria-label="Kembali ke keranjang"><ArrowLeft/></button><h1>Checkout</h1></header>
    <div className="customer-checkout-layout">
    <div className="customer-checkout-details">
    {quote.loading?<State message="Memeriksa pesanan dan harga…"/>:quote.error||!q?<State message={quote.error||'Rincian belum tersedia'} retry={quote.retry}/>:<>
      <section className="checkout-panel enter-item"><div className="checkout-row"><span className="muted">Pesanan di tempat</span><strong>{q.table_label}</strong></div><h2><ReceiptText/> Rincian pesanan</h2>{q.lines.map((line,i)=><div className="checkout-row checkout-item" key={i}><div><strong>{line.qty} × {line.name}</strong>{line.options.length>0&&<p className="muted">{line.options.join(' · ')}</p>}</div><Price value={line.line_total} animate={false}/></div>)}</section>
      <section className="checkout-panel enter-item"><h2>Ringkasan pembayaran</h2><div className="checkout-row"><span>Subtotal</span><Price value={q.subtotal}/></div>{q.taxes.map((tax,i)=><div className="checkout-row" key={i}><span>{tax.name} ({tax.percentage}%)</span><Price value={tax.amount}/></div>)}<div className="checkout-row checkout-total"><strong>Total</strong><Price value={q.total}/></div><p className="muted">Harga dihitung ulang oleh server. Belum menjadi transaksi.</p></section>
      <section className="checkout-panel enter-item"><h2><LockKeyhole/> Metode pembayaran</h2><div className="checkout-row"><strong>QRIS</strong><span className="muted">Satu-satunya metode</span></div><p className="muted">{q.payment_available?'Midtrans Sandbox · hanya pengujian, tidak ada dana nyata.':'Midtrans Sandbox belum diaktifkan untuk kedai ini.'} Pesanan uji tidak dikirim ke kitchen produksi.</p></section>
      <footer className="checkout-review-footer">{!attempt&&<button className="primary" disabled={!canCreate||busy} onClick={()=>void run('create')}>Bayar QRIS <Price value={q.total}/></button>}<button className="secondary" disabled={busy||!!attempt} onClick={back}>Ubah pesanan</button></footer>
    </>}
    </div>
    {attempt&&<section className="checkout-panel customer-payment-panel enter-item"><span className="customer-sandbox-tag">MIDTRANS · SANDBOX</span><h2>{status==='settled'?<CheckCircle2/>:<ScanLine/>} {status==='settled'?'Pembayaran berhasil':'Bayar dengan QRIS'}</h2><div className="customer-payment-amount"><span className="muted">Total pengujian</span><Price value={attempt.total} animate={false}/></div>
      {payment?.qr_url&&<><div className="customer-payment-qr"><img src={payment.qr_url} alt="QRIS Midtrans Sandbox" referrerPolicy="no-referrer"/></div><p className="muted">Gunakan simulator Midtrans untuk pembayaran uji, bukan aplikasi pembayaran dengan dana nyata.</p><label className="customer-qr-link">Tautan gambar QRIS<input value={payment.qr_url} readOnly onFocus={e=>e.currentTarget.select()}/></label><div className="customer-qr-actions"><button type="button" className="secondary" onClick={()=>void copyQr()}><Copy size={16}/> Salin QR</button><a className="secondary" href="https://simulator.sandbox.midtrans.com/openapi/qris/index" target="_blank" rel="noopener noreferrer">Simulator <ExternalLink size={16}/></a></div>{copyStatus&&<p role="status" className="muted">{copyStatus}</p>}</>}
      <p className="customer-payment-status" role="status">{status==='settled'?'Pembayaran sandbox terverifikasi.':status==='failed'?'Pembayaran sandbox gagal atau kedaluwarsa.':status==='review'?'Status perlu diperiksa petugas.':status==='pending'?'Menunggu pembayaran sandbox.':'Pembayaran belum terkonfirmasi. Periksa status sebelum membuat pembayaran lain.'}</p>
      {status==='settled'?<button className="primary" onClick={finish}>Selesai</button>:status==='failed'?<button className="secondary" onClick={restart}>Mulai ulang checkout</button>:<><button className="primary" disabled={busy} onClick={()=>void run('check')}><RefreshCw size={16}/> {busy?'Memeriksa…':'Cek status pembayaran'}</button>{canCreate&&!payment&&<button className="secondary" disabled={busy} onClick={()=>void run('create')}>Pulihkan QR dengan ID yang sama</button>}</>}
    </section>}
    </div>
    {autoStatus&&attempt&&<p className="muted" role="status">{autoStatus}</p>}
    {error&&<p className="error" role="alert">{error}</p>}
  </main>;
}
