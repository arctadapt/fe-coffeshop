import {useEffect,useRef,useState} from 'react';
import {posApi,qrisEnabled,rupiah,type Session,type Shift,type PaymentSummary,type QrisAttempt,type QrisRequest} from './api';
import GatewayEvidencePanel from './GatewayEvidencePanel';
export type PendingQris={orderId:string;request:QrisRequest};
export const qrisKey=(shiftId:string)=>'coffee-shop:pos-qa:qris-pending:'+shiftId;
const labels:Record<QrisAttempt['status'],string>={creating:'Reservasi sedang dibuat',unknown:'Status belum diketahui',pending:'Menunggu konfirmasi sandbox',failed:'Gateway melaporkan kegagalan',review:'Memerlukan review manager',settled:'Settlement terverifikasi',released:'Kegagalan diverifikasi dan dilepas manager'};
const autoStates=['creating','unknown','pending'];
const POLL_MS=30000,MAX_POLLS=6;
export default function QrisSandbox({session,shift,orderId,summary,onSummary,onBack}:{session:Session;shift:Shift;orderId:string;summary:PaymentSummary;onSummary:(s:PaymentSummary)=>void;onBack:()=>void}){
 const key=qrisKey(shift.id);
 const [attempt,setAttempt]=useState<QrisAttempt|null>(null),[saved,setSaved]=useState<PendingQris|null>(null);
 const [ready,setReady]=useState(false),[busy,setBusy]=useState(false),[error,setError]=useState(''),[notice,setNotice]=useState(''),[polls,setPolls]=useState(0);
 const lock=useRef(false);
 async function run(fn:()=>Promise<unknown>){if(lock.current)return;lock.current=true;setBusy(true);setError('');setNotice('');try{await fn();}catch(e){setError(e instanceof Error?e.message:'Status QRIS belum diketahui.');}finally{lock.current=false;setBusy(false);}}
 function clear(){sessionStorage.removeItem(key);setSaved(null);}
 async function accept(a:QrisAttempt){setAttempt(a);if(a.status==='released'){const s=await posApi.paymentSummary(session,orderId);onSummary(s);if(s.gateway_unresolved)throw new Error('Masih ada reservasi yang memerlukan pemeriksaan.');clear();setNotice('Reservasi dilepas setelah persetujuan manager.');return;}if(a.status==='settled'){const s=await posApi.paymentSummary(session,orderId);onSummary(s);if(s.order.status!=='paid'||!s.payments.some(p=>p.id===a.payment_id&&p.mode==='gateway_sandbox'))throw new Error('Settlement belum cocok dengan ledger. Periksa kembali.');clear();setNotice('Settlement terverifikasi dan tercatat di ledger.');}}
 async function load(){setReady(false);if(!qrisEnabled())throw new Error('Gateway sandbox belum diaktifkan untuk QA lokal.');
  const raw=sessionStorage.getItem(key);const local=raw?JSON.parse(raw) as PendingQris:null;
  if(local&&local.orderId!==orderId)throw new Error('Selesaikan pemeriksaan transaksi sandbox sebelumnya.');
  setSaved(local);const rows=await posApi.qrisAttempts(session,orderId);
  const unresolved=rows.find(a=>!['settled','released'].includes(a.status)),match=local?rows.find(a=>a.id===local.request.idempotency_id):undefined;
  const row=unresolved||match||(!local?rows[0]:undefined);if(row)await accept(row);else setAttempt(null);
  setReady(true);return row;
 }
 useEffect(()=>{void run(load);},[]);
 async function create(p:PendingQris){const result=await posApi.createQris(session,p.orderId,p.request);await accept(result);}
 async function start(){if(!ready||attempt&&attempt.status!=='released'||saved||summary.gateway_unresolved||summary.remaining<=0||summary.order.status!=='pending')return;
  const p={orderId,request:{idempotency_id:crypto.randomUUID(),revision:summary.order.revision}};
  sessionStorage.setItem(key,JSON.stringify(p));setSaved(p);await create(p);
 }
 async function reconcile(){if(!attempt){await load();return;}await accept(await posApi.reconcileQris(session,orderId,attempt.id));}
 useEffect(()=>{if(!ready||!attempt||!autoStates.includes(attempt.status)||polls>=MAX_POLLS||busy||error)return;
 const timer=window.setTimeout(()=>{if(document.visibilityState!=='visible')return;setPolls(p=>p+1);void run(reconcile);},POLL_MS);
 return ()=>window.clearTimeout(timer);
 },[ready,attempt,polls,busy,error]);
 const locked=!ready||!!saved||!!attempt&&!['settled','released'].includes(attempt.status)||!!summary.gateway_unresolved;
 return <section className="pos-qris-panel" aria-label="QRIS sandbox"><h3>QRIS sandbox</h3><p className="muted">Lingkungan pengujian lokal. Jangan melakukan pembayaran nyata. Status ditentukan oleh server, bukan oleh gambar QR atau browser.</p>
 {error&&<p className="pos-alert error" role="alert">{error}</p>}{notice&&<p className="pos-alert" role="status">{notice}</p>}
 <div className="pos-metric"><span>Nominal sandbox</span><strong>{rupiah(attempt?.amount??summary.remaining)}</strong><span role="status">{attempt?labels[attempt.status]:saved?'Reservasi belum terkonfirmasi':'Belum ada reservasi'}</span></div>
 {attempt&&<GatewayEvidencePanel evidence={attempt}/>}
 {attempt&&attempt.status==='pending'&&<p className="pos-alert">Reservasi tersedia. Tampilan QR pembayaran sengaja belum diaktifkan; pengujian status dilakukan tanpa memindai atau mengirim dana.</p>}
 {attempt&&['failed','review','unknown'].includes(attempt.status)&&<p className="pos-alert">Jangan membuka pembayaran pengganti. Transaksi memerlukan pemeriksaan sebelum dapat dilanjutkan.</p>}
 {!attempt&&saved&&<button className="secondary" disabled={busy||!ready} onClick={()=>void run(()=>create(saved))}>Pulihkan reservasi dengan ID yang sama</button>}
 {(!attempt||attempt.status==='released')&&!saved&&ready&&summary.remaining>0&&summary.order.status==='pending'&&!summary.gateway_unresolved&&<button className="primary" disabled={busy} onClick={()=>void run(start)}>Buat reservasi sandbox</button>}
 <button className="secondary" disabled={busy} onClick={()=>void run(async()=>{const latest=await load();if(latest&&autoStates.includes(latest.status))await accept(await posApi.reconcileQris(session,orderId,latest.id));})}>Periksa status sandbox</button>
 {attempt?.status==='released'&&<p className="pos-alert">Kembali ke metode pembayaran untuk meninjau ulang tagihan sebelum memulai reservasi baru.</p>}{attempt&&autoStates.includes(attempt.status)&&<p className="muted">Pemeriksaan otomatis setiap 30 detik, maksimal 6 kali per sesi. Jika berhenti, gunakan pemeriksaan manual.</p>}
 <button className="secondary" disabled={busy||locked} onClick={onBack}>Kembali ke metode pembayaran</button></section>;
}
