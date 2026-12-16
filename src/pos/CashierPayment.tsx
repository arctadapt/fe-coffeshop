import {useEffect,useRef,useState,type FormEvent} from 'react';
import QrisSandbox,{qrisKey} from './QrisSandbox';
import {posApi,qrisEnabled,methods,money,rupiah,PosError,type Session,type Shift,type Method,type PaymentSummary,type PaymentRequest} from './api';
export type PendingPayment={orderId:string;request:PaymentRequest};
export const paymentKey=(shiftId:string)=>'coffee-shop:pos-qa:payment-pending:'+shiftId;
const labels:Record<Method,string>={cash:'Tunai',qris:'QRIS',debit:'Debit',credit:'Kredit',transfer:'Transfer'};
export default function CashierPayment({session,shift,orderId,onBack}:{session:Session;shift:Shift;orderId:string;onBack:(summary:PaymentSummary|null)=>void}){
 const [summary,setSummary]=useState<PaymentSummary|null>(null);
 const [method,setMethod]=useState<Method>('cash'),[tendered,setTendered]=useState(''),[reference,setReference]=useState(''),[confirmed,setConfirmed]=useState(false);
 const [pending,setPending]=useState<PendingPayment|null>(null),[busy,setBusy]=useState(false),[error,setError]=useState(''),[notice,setNotice]=useState('');
 const [showQris,setShowQris]=useState(()=>!!sessionStorage.getItem(qrisKey(shift.id)));
 const lock=useRef(false),key=paymentKey(shift.id);
 async function run(fn:()=>Promise<void>){if(lock.current)return;lock.current=true;setBusy(true);setError('');setNotice('');try{await fn();}catch(e){setError(e instanceof Error?e.message:'Operasi gagal.');}finally{lock.current=false;setBusy(false);}}
 function clear(){sessionStorage.removeItem(key);setPending(null);setConfirmed(false);setTendered('');setReference('');}
 async function check(){const latest=await posApi.paymentSummary(session,orderId);setSummary(latest);if(latest.gateway_unresolved)setShowQris(true);const raw=sessionStorage.getItem(key);if(!raw)return;
  const p=JSON.parse(raw) as PendingPayment;if(p.orderId!==orderId)throw new Error('Selesaikan pembayaran pending pada pesanan sebelumnya.');
  if(latest.payments.some(x=>x.id===p.request.idempotency_id)){clear();setNotice('Pembayaran sebelumnya ditemukan di ledger.');}
  else if(latest.order.revision!==p.request.revision){clear();setNotice('Permintaan sebelumnya tidak tercatat dan revisi sudah berubah. Periksa rincian terbaru sebelum konfirmasi baru.');}
  else setPending(p);
 }
 useEffect(()=>{void run(check);},[]);
 async function record(p:PendingPayment){try{const result=await posApi.recordPayment(session,p.orderId,p.request);setSummary(result);clear();setNotice('Pembayaran QA tercatat.');}catch(e){if(e instanceof PosError&&[400,422].includes(e.status)){clear();}throw e;}}
 async function submit(){if(!summary||!confirmed||pending||summary.gateway_unresolved||sessionStorage.getItem(qrisKey(shift.id)))return;const amount=money(tendered);if(!amount||summary.remaining<=0||(method!=='cash'&&amount>summary.remaining))throw new Error('Nominal tidak sesuai sisa tagihan.');if(method!=='cash'&&!reference.trim())throw new Error('Referensi konfirmasi wajib diisi.');
 const request:PaymentRequest={idempotency_id:crypto.randomUUID(),revision:summary.order.revision,method,tendered:amount,confirmed:true,mode:'manual_qa',...(method==='cash'?{}:{reference:reference.trim()})};
 const p={orderId,request};sessionStorage.setItem(key,JSON.stringify(p));setPending(p);await record(p);}
 const amount=Number(tendered)||0;
 const gatewayLocked=!!summary?.gateway_unresolved||!!sessionStorage.getItem(qrisKey(shift.id));
 if(showQris&&summary&&!pending&&qrisEnabled())return <section className="pos-panel"><h2>Pembayaran pesanan</h2><QrisSandbox session={session} shift={shift} orderId={orderId} summary={summary} onSummary={setSummary} onBack={()=>{setShowQris(false);void run(check);}}/></section>;
 return <section className="pos-panel"><h2>Pembayaran pesanan</h2><p className="muted">QA lokal · Konfirmasi manual simulasi, bukan transaksi nyata atau verifikasi gateway.</p>
 {error&&<p role="alert" className="pos-alert error">{error}</p>}{notice&&<p role="status" className="pos-alert">{notice}</p>}
 <button className="secondary" disabled={busy} onClick={()=>void run(check)}>Periksa status pembayaran</button>
 {summary&&<><p>{summary.order.customer_name} · {summary.order.order_type==='dine_in'?'Dine-in':'Takeaway'}{summary.order.snapshot.table?' · '+summary.order.snapshot.table.label:''}</p><div className="pos-metric"><span>Sisa tagihan</span><strong>{rupiah(summary.remaining)}</strong><span>Total {rupiah(summary.total)} · Tercatat {rupiah(summary.paid)}</span></div>
 {!!summary.refunded&&<p className="pos-alert">Refund {rupiah(summary.refunded)} · Net diterima {rupiah(summary.net_paid??0)}</p>}{gatewayLocked&&<p className="pos-alert">Ada transaksi gateway yang belum terkonfirmasi. Pembayaran manual diblokir sampai status selesai diperiksa.</p>}<h3>Riwayat pembayaran</h3>{summary.payments.map(p=><div className="pos-line" key={p.id}><div className="pos-line-head"><strong>{labels[p.method]}{p.mode==='gateway_sandbox'?' · Sandbox':''}</strong><strong>{rupiah(p.amount)}</strong></div><small>Nominal diterima {rupiah(p.tendered)} · Kembalian {rupiah(p.change_amount)}</small>{p.reference&&<small>Referensi: {p.reference}</small>}</div>)}
 {pending?<div className="pos-alert"><p>Respons pembayaran belum terkonfirmasi. Periksa status; jika belum tercatat, ulangi permintaan yang sama.</p><p>{labels[pending.request.method]} · {rupiah(pending.request.tendered)}</p><button className="secondary" disabled={busy} onClick={()=>void run(()=>record(pending))}>Ulangi pembayaran pending</button></div>:summary.remaining>0&&summary.order.status==='pending'&&!gatewayLocked?<form onSubmit={(e:FormEvent)=>{e.preventDefault();void run(submit);}}>
 <label>Metode pembayaran<select disabled={busy} value={method} onChange={e=>{setMethod(e.target.value as Method);setConfirmed(false);setReference('');}}>{methods.map(m=><option value={m} key={m}>{labels[m]}</option>)}</select></label>
 <label>Nominal diterima (Rp)<input required inputMode="numeric" pattern="[0-9]+" disabled={busy} value={tendered} onChange={e=>{setTendered(e.target.value);setConfirmed(false);}}/></label>
 {method==='cash'?<p>Kembalian: {rupiah(Math.max(0,amount-summary.remaining))}</p>:<label>Referensi konfirmasi manual<input required maxLength={120} disabled={busy} value={reference} onChange={e=>{setReference(e.target.value);setConfirmed(false);}}/></label>}
 <label className="pos-check"><input type="checkbox" checked={confirmed} disabled={busy} onChange={e=>setConfirmed(e.target.checked)}/> Saya mengonfirmasi pembayaran simulasi telah diterima.</label><button className="primary" disabled={busy||!confirmed}>Catat pembayaran QA</button>
 </form>:summary.order.status==='paid'?<p role="status"><strong>{summary.refunded===summary.paid?'Dikembalikan penuh · QA':'Lunas · pembayaran QA'}</strong></p>:<p>{summary.order.status==='voided'?'Pesanan void · QA':'Pesanan tidak dapat dibayar.'}</p>}</>}
 {summary&&qrisEnabled()&&!pending&&(gatewayLocked||summary.order.status==='pending'&&summary.remaining>0)&&<button className="secondary" disabled={busy} onClick={()=>setShowQris(true)}>QRIS sandbox</button>}
 <button className="secondary" disabled={busy||!!pending||gatewayLocked||!!sessionStorage.getItem(key)} onClick={()=>onBack(summary)}>Kembali ke pesanan</button></section>;
}
