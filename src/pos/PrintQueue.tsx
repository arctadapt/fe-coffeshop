import {useEffect,useRef,useState} from 'react';
import {flushSync} from 'react-dom';
import {posApi,rupiah,type Session,type PrintJob,type PrintDetail,type PrintStatus,type PrintDocument,type PrintAttempt} from './api';
const kinds={paid_receipt:'Struk lunas',kitchen_ticket:'Kitchen ticket'};
const states:Record<PrintStatus,string>={started:'Menunggu hasil cetak',confirmed:'Dikonfirmasi kasir',failed:'Gagal',unknown:'Hasil tidak diketahui'};
function Document({job,attempt}:{job:PrintDocument;attempt?:PrintAttempt}){
 const s=job.snapshot,kitchen=job.kind==='kitchen_ticket';
 return <div className="pos-paper"><h2>{s.merchant_name}</h2><strong>{kitchen?'KITCHEN TICKET':'STRUK LUNAS · QA'}</strong><p>{attempt&&attempt.attempt_no>1?'SALINAN · CETAK ULANG '+attempt.attempt_no:'QA LOKAL · BUKAN TRANSAKSI NYATA'}</p><p>Order {s.order_id}</p><p>{s.customer_name} · {s.order_type==='dine_in'?'Dine-in':'Takeaway'}{s.table?' · '+s.table.label:''}</p><p>{new Date(s.paid_at).toLocaleString('id-ID',{timeZone:'Asia/Jakarta'})} WIB · Rev {s.order_revision}</p><hr/>
 {s.products.map((p,i)=><div className="pos-paper-line" key={i}><div className="pos-print-row"><strong>{p.name} × {p.qty}</strong>{!kitchen&&<span>{rupiah(p.subtotal??0)}</span>}</div>{p.addons.map((a,j)=><div className="pos-print-row" key={j}><span>+ {a.name} × {a.qty}</span>{!kitchen&&<span>{rupiah(a.subtotal??0)}</span>}</div>)}</div>)}
 {!kitchen&&<><hr/><div className="pos-print-row"><span>Subtotal</span><span>{rupiah(s.subtotal??0)}</span></div><div className="pos-print-row"><span>Pajak</span><span>{rupiah(s.total_tax??0)}</span></div><div className="pos-print-row"><strong>Total</strong><strong>{rupiah(s.total??0)}</strong></div><hr/>{s.payments?.map((p,i)=><div key={i}><div className="pos-print-row"><span>{p.method.toUpperCase()}</span><span>{rupiah(p.amount)}</span></div>{p.change_amount>0&&<p>Diterima {rupiah(p.tendered)} · Kembali {rupiah(p.change_amount)}</p>}</div>)}{!!s.item_void_refund_total&&<><div className="pos-print-row"><span>Refund tunai QA (void item)</span><span>−{rupiah(s.item_void_refund_total)}</span></div><div className="pos-print-row"><strong>Net diterima</strong><strong>{rupiah((s.payments||[]).reduce((n,p)=>n+p.amount,0)-s.item_void_refund_total)}</strong></div></>}</>}
 <hr/><p>{kitchen?'Dokumen persiapan pesanan · QA':'Pembayaran tercatat pada ledger QA'}</p></div>;
}
export default function PrintQueue({session,back}:{session:Session;back:()=>void}){
 const [rows,setRows]=useState<PrintJob[]>([]),[page,setPage]=useState(1),[more,setMore]=useState(false);
 const [detail,setDetail]=useState<PrintDetail|null>(null),[reason,setReason]=useState(''),[note,setNote]=useState('');
 const [permit,setPermit]=useState<string|null>(null),[printable,setPrintable]=useState(false);
 const [busy,setBusy]=useState(false),[error,setError]=useState(''),[notice,setNotice]=useState('');
 const lock=useRef(false),opened=useRef(new Set<string>());
 async function run(fn:()=>Promise<unknown>){if(lock.current)return;lock.current=true;setBusy(true);setError('');setNotice('');try{await fn();}catch(e){setError(e instanceof Error?e.message:'Operasi cetak belum berhasil.');}finally{lock.current=false;setBusy(false);}}
 async function list(p=1){const r=await posApi.printJobs(session,p);setRows(r.jobs);setPage(p);setMore(r.jobs.length===r.limit);}
 async function load(id:string){const r=await posApi.printDetail(session,id);setDetail(r);return r;}
 useEffect(()=>{void run(()=>list());},[]);
 async function choose(id:string){setPermit(null);setPrintable(false);setReason('');setNote('');await load(id);}
 async function prepare(){if(!detail||!detail.job.printable)return;const id=detail.job.id,latest=detail.attempts[0];if(latest?.status==='started')return;
  if(latest&&!reason.trim())throw new Error('Alasan cetak ulang wajib diisi.');
  const result=await posApi.claimPrint(session,id,{idempotency_id:crypto.randomUUID(),...(latest?{reason:reason.trim()}:{})});
  setPermit(result.created?result.attempt.id:null);setReason('');setNote('');await load(id);await list(page);
 }
 async function print(){if(!detail||!permit||opened.current.has(permit))return;
  const fresh=await load(detail.job.id),latest=fresh.attempts[0];
  if(!fresh.job.printable||latest?.id!==permit||latest.status!=='started')throw new Error('Dokumen atau reservasi berubah. Periksa kembali.');
  opened.current.add(permit);
  flushSync(()=>{setDetail(fresh);setPrintable(true);});
  try{window.print();setNotice('Dialog cetak dibuka. Konfirmasi hasil setelah memeriksa keluaran printer.');}finally{setPrintable(false);setPermit(null);}
 }
 async function finish(status:Exclude<PrintStatus,'started'>){if(!detail)return;const latest=detail.attempts[0];if(latest?.status!=='started')return;
  if(status!=='confirmed'&&!note.trim())throw new Error('Isi catatan hasil cetak.');
  await posApi.finishPrint(session,detail.job.id,latest.id,{status,...(note.trim()?{note:note.trim()}:{})});setPermit(null);setNote('');await load(detail.job.id);await list(page);setNotice('Hasil cetak dicatat berdasarkan konfirmasi kasir.');
 }
 const latest=detail?.attempts[0],started=latest?.status==='started';
 return <section className="pos-panel pos-print-workspace"><div className="pos-order-header"><h2>Antrean cetak</h2><button className="secondary" disabled={busy} onClick={back}>Kembali</button></div><p className="muted">QA lokal · Dialog browser, bukan konfirmasi otomatis dari perangkat printer. Tidak ada dashboard dapur.</p>
 {error&&<p className="pos-alert error" role="alert">{error}</p>}{notice&&<p className="pos-alert" role="status">{notice}</p>}
 <button className="secondary" disabled={busy} onClick={()=>void run(async()=>{await list(page);if(detail)await load(detail.job.id);})}>Muat antrean terbaru</button>
 <div className="pos-print-grid"><div><h3>Dokumen shift ini</h3>{rows.map(j=><button className="pos-product" key={j.id} disabled={busy} onClick={()=>void run(()=>choose(j.id))}><span><strong>{kinds[j.kind]}</strong><small>{j.customer_name} · {!j.printable?'Ditahan':j.last_status?states[j.last_status]:'Siap'}</small></span><small>{j.attempt_no?'#'+j.attempt_no:'Baru'}</small></button>)}{!rows.length&&<p className="muted">Belum ada dokumen lunas.</p>}<div className="pos-actions"><button className="secondary" disabled={busy||page===1} onClick={()=>void run(()=>list(page-1))}>Sebelumnya</button><button className="secondary" disabled={busy||!more} onClick={()=>void run(()=>list(page+1))}>Berikutnya</button></div></div>
 {detail&&<div className="pos-line"><h3>{kinds[detail.job.kind]}</h3>{!detail.job.printable&&<p className="pos-alert">Dokumen historis ditahan karena revisi/status pesanan berubah atau gateway memerlukan review.</p>}<div className="pos-paper-preview"><Document job={detail.job} attempt={latest}/></div>
 {!started&&detail.job.printable&&<>{latest&&<label>Alasan cetak ulang<input maxLength={500} value={reason} disabled={busy} onChange={e=>setReason(e.target.value)}/></label>}<button className="primary" disabled={busy||!!latest&&!reason.trim()} onClick={()=>void run(prepare)}>{latest?'Siapkan cetak ulang':'Siapkan cetak'}</button></>}
 {started&&<><p className="pos-alert">Percobaan #{latest.attempt_no} masih terbuka. Jangan mencetak ulang tanpa memastikan hasil sebelumnya.</p>{permit===latest.id&&!opened.current.has(permit)&&detail.job.printable&&<button className="primary" disabled={busy} onClick={()=>void run(print)}>Buka dialog cetak</button>}<label>Catatan hasil (wajib jika gagal atau tidak diketahui)<input maxLength={500} value={note} disabled={busy} onChange={e=>setNote(e.target.value)}/></label><div className="pos-actions"><button className="secondary" disabled={busy} onClick={()=>void run(()=>finish('confirmed'))}>Cetak berhasil (konfirmasi)</button><button className="secondary" disabled={busy||!note.trim()} onClick={()=>void run(()=>finish('failed'))}>Printer gagal</button><button className="secondary" disabled={busy||!note.trim()} onClick={()=>void run(()=>finish('unknown'))}>Hasil tidak diketahui</button></div></>}
 <h3>Histori cetak</h3>{detail.attempts.map(a=><div key={a.id} className="pos-line"><strong>#{a.attempt_no} · {states[a.status]}</strong>{a.reason&&<small>Alasan: {a.reason}</small>}{a.result_note&&<small>Catatan: {a.result_note}</small>}</div>)}</div>}</div>
 {printable&&detail&&latest&&<div className="pos-final-print"><Document job={detail.job} attempt={latest}/></div>}</section>;
}
