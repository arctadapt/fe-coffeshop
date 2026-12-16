import {useEffect,useRef,useState,type FormEvent} from 'react';
import {posApi,rupiah,PosError,type Session,type VoidCandidate,type VoidDetail,type VoidRequest} from './api';
type Pending={orderId:string;body:VoidRequest};
const stateLabels:Record<string,string>={new:'Belum diproses',preparing:'Diproses',ready:'Siap',delivered:'Diantar',cancelled:'Dibatalkan',unknown:'Tidak diketahui'};
export default function ManagerVoids({session,managerId,back}:{session:Session;managerId:string;back:()=>void}){
 const key='coffee-shop:pos-qa:void-pending:'+session.merchant?.id+':'+managerId;
 const [rows,setRows]=useState<VoidCandidate[]>([]),[page,setPage]=useState(1),[more,setMore]=useState(false),[detail,setDetail]=useState<VoidDetail|null>(null),[pending,setPending]=useState<Pending|null>(null);
 const [kind,setKind]=useState<'line'|'cancel'>('line'),[line,setLine]=useState(''),[reason,setReason]=useState(''),[pin,setPin]=useState(''),[confirmed,setConfirmed]=useState(false),[busy,setBusy]=useState(false),[error,setError]=useState(''),[notice,setNotice]=useState('');
 const lock=useRef(false);
 async function run(fn:()=>Promise<void>){if(lock.current)return;lock.current=true;setBusy(true);setError('');setNotice('');try{await fn();}catch(e){setError(e instanceof Error?e.message:'Operasi belum berhasil.');}finally{lock.current=false;setBusy(false);}}
 async function list(p=1){const data=await posApi.voidCandidates(session,p);setRows(data.orders);setPage(p);setMore(data.orders.length===data.limit);}
 function fill(d:VoidDetail){setDetail(d);setKind('line');setLine('');setReason('');setPin('');setConfirmed(false);}
 function clear(){sessionStorage.removeItem(key);setPending(null);setPin('');setConfirmed(false);}
 async function recover(p:Pending){const d=await posApi.voidDetail(session,p.orderId);fill(d);if(d.history.some(h=>h.id===p.body.idempotency_id)){clear();setNotice('Operasi sebelumnya sudah tercatat.');}else if(d.order.revision!==p.body.revision||d.order.status!=='pending'){clear();setNotice('Bill berubah. Periksa ulang sebelum membuat permintaan baru.');}else setPending(p);}
 useEffect(()=>{void run(async()=>{const raw=sessionStorage.getItem(key);if(raw){const p=JSON.parse(raw) as Pending;setPending(p);await recover(p);}await list();});},[]);
 const available=(detail?.order.products||[]).filter(p=>p.kitchen_status===null||p.kitchen_status==='new');
 const chosen=available.find(p=>String(p.line_index)===line);
 const canCancel=!!detail&&detail.paid===0&&available.length===detail.order.products.length;
 const canLine=!!detail&&detail.order.products.length>1&&!!chosen;
 const enabled=!!detail&&!detail.blocked&&detail.order.status==='pending'&&(kind==='cancel'?canCancel:canLine);
 async function submit(){
  if(!detail||!confirmed||pin.length!==6)return;
  if(!pending&&!enabled)return;
  const p=pending||{orderId:detail.order.id,body:{idempotency_id:crypto.randomUUID(),kind,revision:detail.order.revision,...(kind==='line'?{line_index:Number(line)}:{}),reason:reason.trim(),confirmed:true as const}};
  if(!p.body.reason)return;
  sessionStorage.setItem(key,JSON.stringify(p));setPending(p);
  try{const result=await posApi.recordVoid(session,p.orderId,p.body,pin);clear();fill(await posApi.voidDetail(session,p.orderId));await list(page);setNotice('Koreksi tercatat. Sisa bill '+rupiah(result.remaining)+'.');}
  catch(e){setPin('');setConfirmed(false);if(e instanceof PosError&&[400,422].includes(e.status))clear();throw e;}
 }
 return <section className="pos-panel"><h2>Void item &amp; cancel bill</h2><p className="muted">QA lokal · Manager terpisah. Hapus satu baris item sebelum kitchen mulai memproses, atau batalkan bill tanpa pembayaran. Refund tidak dilakukan dari halaman ini.</p>
 {error&&<p className="pos-alert error" role="alert">{error}</p>}{notice&&<p className="pos-alert" role="status">{notice}</p>}
 <div className="pos-line"><h3>Bill aktif</h3>{rows.map(row=><button key={row.id} className="pos-product" disabled={busy||!!pending} onClick={()=>void run(async()=>fill(await posApi.voidDetail(session,row.id)))}><span><strong>{row.customer_name} · {row.table_info?.label||'Takeaway'}</strong><small>{row.id.slice(0,8)} · Rev {row.revision}</small></span>{rupiah(row.total)}</button>)}{!rows.length&&<p className="muted">Tidak ada bill yang dapat ditinjau.</p>}<div className="pos-actions"><button className="secondary" disabled={busy||page===1} onClick={()=>void run(()=>list(page-1))}>Sebelumnya</button><button className="secondary" disabled={busy||!more} onClick={()=>void run(()=>list(page+1))}>Berikutnya</button></div></div>
 {pending&&<div className="pos-alert"><p>Permintaan sebelumnya perlu dikonfirmasi. Periksa status atau ulangi dengan ID yang sama.</p><button className="secondary" disabled={busy} onClick={()=>void run(()=>recover(pending))}>Periksa operasi sebelumnya</button></div>}
 {detail&&<div className="pos-line"><h3>{detail.order.customer_name}</h3><div className="pos-line-head"><span>Total bill</span><strong>{rupiah(detail.order.total)}</strong></div><div className="pos-line-head"><span>Sudah dibayar</span><strong>{rupiah(detail.paid)}</strong></div>{detail.order.products.map(p=><div className="pos-line-head" key={p.line_index}><span>{p.qty} × {p.name}<small className="muted" style={{display:'block'}}>{p.kitchen_status?stateLabels[p.kitchen_status]||'Perlu diperiksa':'Belum dikirim ke kitchen'}{p.addons.length?' · '+p.addons.map(a=>a.name+' × '+a.qty).join(', '):''}</small></span><strong>{rupiah(p.subtotal+p.addons.reduce((n,a)=>n+a.subtotal,0))}</strong></div>)}
 {detail.blocked&&<p className="pos-alert">Bill memerlukan rekonsiliasi atau pemetaan item lanjutan. Void diblokir.</p>}
 {detail.history.map(h=><div className="pos-line" key={h.id}><strong>{h.kind==='line'?'Void item':'Cancel bill'} · {rupiah(h.result.previous_total-h.result.total)}</strong><small>{h.reason} · Rev {h.result.revision}</small></div>)}
 {(detail.order.status==='pending'&&!detail.blocked||pending)&&<form onSubmit={(e:FormEvent)=>{e.preventDefault();void run(submit);}}>{pending?<p>Permintaan tersimpan: {pending.body.kind==='line'?'Void item':'Cancel bill'} · {pending.body.reason}</p>:<><label>Jenis koreksi<select value={kind} disabled={busy} onChange={e=>{setKind(e.target.value as 'line'|'cancel');setLine('');setConfirmed(false);}}><option value="line">Void satu baris item</option><option value="cancel" disabled={!canCancel}>Batalkan bill tanpa pembayaran</option></select></label>{kind==='line'&&<label>Item yang dibatalkan<select required value={line} disabled={busy} onChange={e=>{setLine(e.target.value);setConfirmed(false);}}><option value="">Pilih item</option>{available.map(p=><option key={p.line_index} value={p.line_index}>{p.qty} × {p.name} (baris {p.line_index+1})</option>)}</select></label>}<p className="muted">Jika total baru lebih rendah dari pembayaran tercatat, operasi akan ditolak dan memerlukan alur refund. Nilai akhir dihitung server.</p><label>Alasan koreksi<input required maxLength={500} value={reason} disabled={busy} onChange={e=>{setReason(e.target.value);setConfirmed(false);}}/></label></>}
 <label>PIN manager<input type="password" inputMode="numeric" autoComplete="off" pattern="[0-9]{6}" maxLength={6} required disabled={busy} value={pin} onChange={e=>setPin(e.target.value.replace(/\D/g,'').slice(0,6))}/></label><label className="pos-check"><input type="checkbox" checked={confirmed} disabled={busy} onChange={e=>setConfirmed(e.target.checked)}/> Saya menyetujui koreksi bill ini.</label><button className="primary" disabled={busy||!confirmed||pin.length!==6||(!pending&&(!enabled||!reason.trim()))}>{pending?'Ulangi operasi tersimpan':'Setujui koreksi'}</button></form>}</div>}
 <button className="secondary" disabled={busy} onClick={back}>Kembali</button></section>;
}
