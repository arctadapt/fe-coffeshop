import { ArrowLeft, ArrowRight, LoaderCircle } from 'lucide-react';
import { useRef, useState } from 'react';
import { useSearchParams } from 'react-router';
import { TableCheckout } from './TableCheckout';
import { api, estimatedTax, mockOrder as demoCheckout } from '../api';
import { totals, unitPrice } from '../cart';
import type { CartLine, Receipt } from '../types';
import { ProductImage } from '../components/ProductImage';
import { Price } from '../components/Price';
import { Stepper } from '../components/Stepper';
import { Sheet } from '../components/Sheet';
import { State } from '../components/State';
import { transition,reducedMotion } from '../motion/view-transition';
export function Cart({lines,quantity,clear,back,tableLabel}:{lines:CartLine[];quantity:(key:string,delta:-1|1)=>void;clear:()=>void;back:()=>void;tableLabel?:string}) {
  const mockOrder = !tableLabel && demoCheckout;
  const [params] = useSearchParams();
  const token = params.get('table') || '';
  const [review,setReview] = useState(()=>{try{return !!token&&!!localStorage.getItem('coffee-shop:customer-sandbox:'+token);}catch{return false;}});
  const [busy,setBusy]=useState(false),[error,setError]=useState(''),[receipt,setReceipt]=useState<Receipt|null>(null); const summary=totals(lines,estimatedTax);const removing=useRef(new Set<string>());
  async function checkout(){if(busy||!mockOrder)return;setBusy(true);setError('');try{const result=await api.createOrder(lines);setReceipt(result);clear();}catch(e){setError(e instanceof Error?e.message:'Checkout tidak tersedia');}finally{setBusy(false);}}
  async function change(line:CartLine,delta:-1|1,eventTarget:HTMLElement){if(busy||removing.current.has(line.key))return;if(line.qty===1&&delta===-1&&!reducedMotion()){removing.current.add(line.key);try{await eventTarget.animate([{opacity:1,transform:'translateX(0)'},{opacity:0,transform:'translateX(8px)'}],{duration:200,easing:'cubic-bezier(0.22, 1, 0.36, 1)',fill:'forwards'}).finished;}catch{/* Item may already be gone. */}transition(()=>{quantity(line.key,delta);removing.current.delete(line.key);});}else quantity(line.key,delta);}
  if(review && tableLabel && token) return <TableCheckout token={token} lines={lines} back={()=>setReview(false)} complete={()=>{clear();setReview(false);back();}}/>;
  return <main className="screen cart-screen"><header className="cart-header"><button className="icon-button" onClick={back} aria-label="Kembali ke menu"><ArrowLeft/></button><h1>Keranjangmu</h1></header>{lines.length?<div className="cart-content"><div className="cart-list">{lines.map(line=><article key={line.key} id={`line-${encodeURIComponent(line.key)}`} className="cart-line enter-item" style={{viewTransitionName:`line-${line.product.id.replace(/[^a-zA-Z0-9_-]/g,'')}-${line.options.map(a=>a.id.replace(/[^a-zA-Z0-9_-]/g,'')).sort().join('-')}`}}><ProductImage src={line.product.image_path} alt={line.product.name}/><div className="line-copy"><h2>{line.product.name}</h2>{line.options.length>0&&<p className="muted">{line.options.map(a=>a.name).join(' · ')}</p>}</div><div className="line-controls"><Price value={unitPrice(line.product,line.options)*line.qty}/><Stepper qty={line.qty} name={line.product.name} change={delta=>{const el=document.getElementById(`line-${encodeURIComponent(line.key)}`);if(el)void change(line,delta,el);}}/></div></article>)}</div><div className="cart-checkout"><div className="cart-summary"><div><span>Subtotal</span><Price value={summary.subtotal}/></div>{estimatedTax!==null?<div><span>Pajak (estimasi {estimatedTax}%)</span><Price value={summary.tax}/></div>:<p className="muted">Pajak belum tersedia. Total hanya estimasi subtotal.</p>}<div className="total"><strong>Total estimasi</strong><Price value={summary.total}/></div></div><footer className="cart-footer">{error&&<p role="alert" className="error">{error}</p>}<p className="muted checkout-note">{mockOrder?'Mode simulasi — tidak mengirim pesanan atau pembayaran.':tableLabel?'Periksa rincian dan harga dari server sebelum pembayaran.':'Pemesanan pelanggan belum dibuka.'}</p><button className="primary" disabled={busy||(!mockOrder&&!(tableLabel&&token))} onClick={()=>tableLabel&&token?setReview(true):void checkout()}>{busy?'Memproses…':tableLabel&&token?'Lanjut checkout':mockOrder?'Checkout simulasi':'Checkout belum tersedia'}{busy?<LoaderCircle className="spinner"/>:<ArrowRight/>}</button></footer></div></div>:<State message="Keranjang masih kosong" retry={undefined}/>} {receipt&&<Sheet receipt={receipt} close={()=>{setReceipt(null);back();}}/>}</main>;
}
