import {useEffect,useRef,useState,type FormEvent} from 'react';
import {posApi,qrisEnabled,rupiah,type Session,type QrisCandidate,type QrisAttempt} from './api';
import GatewayEvidencePanel from './GatewayEvidencePanel';
export default function ManagerGateway({session,back}:{session:Session;back:()=>void}){
 const [rows,setRows]=useState<QrisCandidate[]>([]),[page,setPage]=useState(1),[more,setMore]=useState(false);
 const [selected,setSelected]=useState<QrisCandidate|null>(null),[checked,setChecked]=useState<QrisAttempt|null>(null);
 const [reason,setReason]=useState(''),[pin,setPin]=useState(''),[confirmed,setConfirmed]=useState(false);
 const [busy,setBusy]=useState(false),[error,setError]=useState(''),[notice,setNotice]=useState('');
 const lock=useRef(false);
 async function run(fn:()=>Promise<void>){if(lock.current)return;lock.current=true;setBusy(true);setError('');setNotice('');try{await fn();}catch(e){setError(e instanceof Error?e.message:'Pemeriksaan belum berhasil.');}finally{lock.current=false;setBusy(false);}}
 async function load(p=1){const r=await posApi.gatewayCandidates(session,p);setRows(r.attempts);setPage(p);setMore(r.attempts.length===r.limit);}
 useEffect(()=>{void run(()=>load());},[]);
 function choose(row:QrisCandidate){setSelected(row);setChecked(null);setReason('');setPin('');setConfirmed(false);}
 async function check(){if(!selected)return;setChecked(null);const result=await posApi.gatewayCheck(session,selected.id);setChecked(result);setConfirmed(false);if(result.status==='released'||result.status==='settled')await load(page);}
 const releaseAllowed=!!selected&&selected.shift_status==='active'&&checked?.status==='failed'&&!checked.released_at&&!checked.payment_id;
 const acceptAllowed=!!selected&&selected.shift_status==='active'&&checked?.status==='review'&&checked.late_settlement_eligible===true&&checked.last_remote_status==='settlement'&&!checked.released_at&&!checked.payment_id;
 const allowed=releaseAllowed||acceptAllowed;
 async function resolve(){if(!selected||!allowed||!reason.trim()||pin.length!==6||!confirmed)return;
  try{const r=acceptAllowed?await posApi.gatewayAcceptLate(session,selected.id,reason.trim(),pin):await posApi.gatewayRelease(session,selected.id,reason.trim(),pin);setChecked(r);setNotice(acceptAllowed?'Settlement terlambat terverifikasi dan dicatat satu kali.':'Reservasi dilepas setelah pemeriksaan gateway.');await load(page);}finally{setPin('');setConfirmed(false);}
 }
 return <section className="pos-panel"><h2>Rekonsiliasi gateway</h2><p className="muted">QA lokal · Pemeriksaan oleh manager terpisah. Tidak mengirim dana atau mengubah histori pembayaran.</p>
 {error&&<p role="alert" className="pos-alert error">{error}</p>}{notice&&<p role="status" className="pos-alert">{notice}</p>}
 <button className="secondary" disabled={busy} onClick={()=>void run(()=>load(page))}>Muat daftar terbaru</button>
 {rows.map(row=><button className="pos-product" key={row.id} disabled={busy} onClick={()=>choose(row)}><span><strong>{row.customer_name}</strong><small>{row.status} · Shift {row.shift_status}</small></span>{rupiah(row.amount)}</button>)}{!rows.length&&<p className="muted">Tidak ada kandidat rekonsiliasi.</p>}
 <div className="pos-actions"><button className="secondary" disabled={busy||page===1} onClick={()=>void run(()=>load(page-1))}>Sebelumnya</button><button className="secondary" disabled={busy||!more} onClick={()=>void run(()=>load(page+1))}>Berikutnya</button></div>
 {selected&&<div className="pos-line"><h3>{selected.customer_name}</h3><p>{rupiah(selected.amount)} · {selected.id}</p><p>Status: {checked?.status??selected.status}</p><GatewayEvidencePanel evidence={checked??selected}/>
 <button className="secondary" disabled={busy||!qrisEnabled()} onClick={()=>void run(check)}>Verifikasi status sandbox</button>
 {checked?.status==='review'&&!acceptAllowed&&<p className="pos-alert">Kasus ini memerlukan rekonsiliasi lanjutan. Tidak dapat dilepas atau dikreditkan otomatis.</p>}
 {allowed&&<form onSubmit={(e:FormEvent)=>{e.preventDefault();void run(resolve);}}><p>{acceptAllowed?'Settlement terlambat dapat diterima hanya untuk tagihan asli yang belum berubah. Server memverifikasi ulang sebelum mencatat pembayaran.':'Gateway telah melaporkan kegagalan. Server akan memverifikasi ulang sebelum melepas reservasi.'}</p>
 <label>{acceptAllowed?'Alasan persetujuan settlement':'Alasan pelepasan'}<input required maxLength={500} disabled={busy} value={reason} onChange={e=>{setReason(e.target.value);setConfirmed(false);}}/></label>
 <label>PIN persetujuan manager<input required type="password" inputMode="numeric" autoComplete="off" maxLength={6} pattern="[0-9]{6}" disabled={busy} value={pin} onChange={e=>setPin(e.target.value.replace(/\D/g,'').slice(0,6))}/></label>
 <label className="pos-check"><input type="checkbox" checked={confirmed} disabled={busy} onChange={e=>setConfirmed(e.target.checked)}/> {acceptAllowed?'Saya menyetujui pencatatan settlement sandbox yang terverifikasi pada bill asli.':'Saya menyetujui pelepasan reservasi sandbox yang terbukti gagal.'}</label><button className="primary" disabled={busy||!confirmed||pin.length!==6||!reason.trim()}>{acceptAllowed?'Setujui settlement terlambat':'Setujui pelepasan'}</button></form>}</div>}
 <button className="secondary" disabled={busy} onClick={back}>Kembali</button></section>;
}
