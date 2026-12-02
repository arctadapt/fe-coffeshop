import {useEffect,useRef,useState} from 'react';
import {posApi,rupiah,methods,type Session,type Shift,type HandoverItem,type HandoverPreview,type DailyPreview,type DailyReport,type Method} from './api';
const labels:Record<Method,string>={cash:'Tunai',qris:'QRIS',debit:'Debit',credit:'Kredit',transfer:'Transfer'};
const blockers:Record<string,string>={no_shifts:'Belum ada shift pada tanggal ini',unresolved_shifts:'Shift belum selesai',pending_orders:'Pesanan belum lunas',queued_handovers:'Antrean handover belum diterima',unresolved_gateway:'Status gateway memerlukan review',open_print_attempts:'Percobaan cetak belum selesai',legacy_transactions:'Transaksi lama belum memiliki atribusi shift',unclosed_prior_dates:'Tanggal bisnis sebelumnya belum ditutup'};
export function HandoverReview({session,shift,back}:{session:Session;shift:Shift;back:()=>void}){
 const [mode,setMode]=useState<'queue'|'preview'>('queue'),[page,setPage]=useState(1),[more,setMore]=useState(false);
 const [queue,setQueue]=useState<HandoverItem[]>([]),[preview,setPreview]=useState<HandoverPreview|null>(null);
 const [busy,setBusy]=useState(false),[error,setError]=useState('');
 const seq=useRef(0);
 async function load(target:typeof mode,p:number){
  const token=++seq.current;setBusy(true);setError('');setQueue([]);setPreview(null);setMore(false);
  try{
   if(target==='queue'){
    const r=await posApi.handovers(session,p);if(token!==seq.current)return;setQueue(r.orders);setMore(r.orders.length===r.limit);
   }else{
    const r=await posApi.handoverPreview(session,p);if(token!==seq.current)return;
    if(r.shift_id!==shift.id)throw new Error('Shift telah berubah. Periksa status sesi.');
    setPreview(r);setMore(r.orders.length===r.limit);
   }
   setPage(p);
  }catch(e){if(token===seq.current)setError(e instanceof Error?e.message:'Data handover tidak tersedia.');}
  finally{if(token===seq.current)setBusy(false);}
 }
 useEffect(()=>{void load(mode,1);return()=>{seq.current++;};},[session,shift.id,mode]);
 return <section className="pos-panel"><h2>Serah terima pesanan</h2><p className="muted">QA lokal · Pemeriksaan antrean dan kesiapan closing, tanpa perubahan transaksi.</p>
 <div className="pos-actions"><button className={mode==='queue'?'primary':'secondary'} onClick={()=>{setMode('queue');setPage(1);}}>Antrean masuk</button><button className={mode==='preview'?'primary':'secondary'} onClick={()=>{setMode('preview');setPage(1);}}>Preview closing</button></div>
 {error&&<p role="alert" className="pos-alert error">{error}</p>}{busy&&<p role="status">Memuat data…</p>}
 {mode==='queue'&&!busy&&!error&&(!queue.length?<p className="muted">Tidak ada antrean pada halaman ini.</p>:queue.map(o=><article className="pos-review-item" key={o.id}><strong>{o.customer_name}</strong><span>{o.order_type==='dine_in'?'Dine-in':'Takeaway'} · {o.business_date}</span><small>Shift asal: {o.source_shift_id}</small><span>Tagihan: {rupiah(o.total)} · Tercatat: {rupiah(o.paid)}</span><strong>Sisa: {rupiah(Number(o.total)-Number(o.paid))}</strong></article>))}
 {mode==='preview'&&preview&&<><div className="pos-actions"><div className="pos-metric"><span>Pesanan tertunda</span><strong>{preview.pending_count}</strong></div><div className="pos-metric"><span>Gateway / cetak belum selesai</span><strong>{preview.unresolved_gateway_count+preview.open_print_count}</strong></div></div><p className="pos-alert">{!preview.can_queue?'Ada kendala yang harus ditinjau.':preview.requires_handover?'Serah terima diperlukan sebelum closing.':'Tidak ada pesanan yang memerlukan handover.'}</p>{preview.orders.map(o=><article className="pos-review-item" key={o.id}><strong>{o.customer_name}</strong><span>Tagihan: {rupiah(o.total)} · Tercatat: {rupiah(o.paid)}</span><strong>Sisa: {rupiah(Number(o.total)-Number(o.paid))}</strong>{o.gateway_unresolved&&<span className="error">Gateway memerlukan review</span>}</article>)}</>}
 <div className="pos-actions"><button className="secondary" disabled={busy||page===1} onClick={()=>void load(mode,page-1)}>Sebelumnya</button><button className="secondary" disabled={busy||!more} onClick={()=>void load(mode,page+1)}>Berikutnya</button></div>
 <button className="secondary" disabled={busy} onClick={()=>void load(mode,page)}>Muat ulang</button><button className="secondary" onClick={back}>Kembali</button></section>;
}
function Report({report}:{report:DailyReport}){
 const t=report.total;
 return <><div className="pos-actions"><div className="pos-metric"><span>Penerimaan bersih QA</span><strong>{rupiah(t.net_revenue)}</strong></div><div className="pos-metric"><span>Jumlah shift</span><strong>{t.shift_count}</strong></div></div>
 <p className="muted">Modal awal: {rupiah(t.opening_cash)} · Cash in: {rupiah(t.cash_in)} · Cash out: {rupiah(t.cash_out)}. Modal dan pergerakan kas bukan pendapatan.</p>
 <div className="pos-table-wrap"><table className="pos-table"><thead><tr><th>Metode</th><th>Penerimaan</th><th>Refund</th><th>Bersih</th><th>Selisih absolut</th></tr></thead><tbody>{methods.map(m=><tr key={m}><th>{labels[m]}</th><td>{rupiah(t.received[m])}</td><td>{rupiah(t.refunded[m])}</td><td>{rupiah(t.net[m])}</td><td>{rupiah(t.absolute_differences[m])}</td></tr>)}</tbody></table></div>
 <p>{t.discrepancy_shift_count} shift memiliki selisih.</p><h3>Rincian shift</h3>{report.shifts.map(s=><article className="pos-review-item" key={s.id}><strong>{s.status==='force_closed'?'Ditutup paksa':'Ditutup'} · {s.mode}</strong><small>{s.id} · Revisi {s.revision}</small>{methods.filter(m=>s.differences[m]!==0).map(m=><span key={m}>{labels[m]}: {rupiah(s.differences[m])} · {s.reasons[m]||'Perlu review'}</span>)}</article>)}</>;
}
export function DailyReview({session,defaultDate='',back}:{session:Session;defaultDate?:string;back:()=>void}){
 const [date,setDate]=useState(defaultDate),[data,setData]=useState<DailyPreview|null>(null),[busy,setBusy]=useState(false),[error,setError]=useState('');
 const seq=useRef(0);
 useEffect(()=>()=>{seq.current++;},[]);
 async function load(value:string){
  const token=++seq.current;setData(null);setError('');setBusy(true);
  try{if(!/^\d{4}-\d{2}-\d{2}$/.test(value))throw new Error('Pilih tanggal bisnis yang valid.');
   const r=await posApi.dailyPreview(session,value);
   if(token!==seq.current)return;if(r.business_date!==value)throw new Error('Tanggal respons tidak sesuai.');
   if(r.status==='closed'){
    const final=await posApi.dailySnapshot(session,value);
    if(token!==seq.current)return;if(final.business_date!==value)throw new Error('Tanggal snapshot tidak sesuai.');
    setData({...r,closing:final});
   }else setData(r);
  }catch(e){if(token===seq.current)setError(e instanceof Error?e.message:'Laporan tidak tersedia.');}finally{if(token===seq.current)setBusy(false);}
 }
 return <section className="pos-panel"><h2>Review closing harian</h2><p className="muted">QA lokal · Hanya membaca status dan snapshot; tidak menutup cabang.</p>
 <form onSubmit={e=>{e.preventDefault();void load(date);}}><label>Tanggal bisnis<input type="date" required value={date} disabled={busy} onChange={e=>{setDate(e.target.value);setData(null);setError('');}}/></label><button className="primary" disabled={busy||!date}>Muat laporan harian</button></form>
 {busy&&<p role="status">Memuat laporan…</p>}{error&&<p role="alert" className="pos-alert error">{error}</p>}
 {data&&<><div className="pos-alert">Status: {data.status==='closed'?'Closed':data.status==='closing'?'Closing':'Open'}</div>{data.status==='closed'?<><Report report={data.closing.snapshot}/>{!!data.closing.review_after_closing?.unresolved_gateway_count&&<p role="alert">Ada pengecualian gateway setelah closing. Snapshot awal tetap dipertahankan.</p>}</>:<>{data.blockers.map(k=><p key={k} className="pos-alert">{blockers[k]||'Kondisi penutupan memerlukan review'}{typeof data.counts[k]==='number'?' · '+data.counts[k]:''}</p>)}<p className="muted">{data.can_initiate?'Syarat inisiasi tersedia.':data.can_finalize?'Pemulihan manager tersedia.':'Belum memenuhi syarat penutupan.'}</p>{data.summary&&<Report report={data.summary}/>}</>}</>}
 <button className="secondary" onClick={back}>Kembali</button></section>;
}
