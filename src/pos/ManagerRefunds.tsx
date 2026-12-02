import {useEffect,useRef,useState,type FormEvent} from 'react';
import {posApi,rupiah,money,PosError,type Session,type RefundCandidate,type RefundSummary,type RefundRequest,type Method} from './api';
const names:Record<Method,string>={cash:'Tunai',qris:'QRIS',debit:'Debit',credit:'Kredit',transfer:'Transfer'};
type Pending={orderId:string;body:RefundRequest};
export default function ManagerRefunds({session,managerId,back}:{session:Session;managerId:string;back:()=>void}){
 const key='coffee-shop:pos-qa:refund-pending:'+session.merchant?.id+':'+managerId;
 const [orders,setOrders]=useState<RefundCandidate[]>([]),[page,setPage]=useState(1),[more,setMore]=useState(false);
 const [detail,setDetail]=useState<RefundSummary|null>(null),[pending,setPending]=useState<Pending|null>(null);
 const [kind,setKind]=useState<'refund'|'void'>('refund'),[amounts,setAmounts]=useState<Record<string,string>>({}),[refs,setRefs]=useState<Record<string,string>>({});
 const [reason,setReason]=useState(''),[pin,setPin]=useState(''),[confirmed,setConfirmed]=useState(false);
 const [busy,setBusy]=useState(false),[error,setError]=useState(''),[notice,setNotice]=useState('');
 const lock=useRef(false);
 async function run(fn:()=>Promise<void>){if(lock.current)return;lock.current=true;setBusy(true);setError('');setNotice('');try{await fn();}catch(e){setError(e instanceof Error?e.message:'Operasi gagal.');}finally{lock.current=false;setBusy(false);}}
 async function list(p=1){const r=await posApi.refundCandidates(session,p);setOrders(r.orders);setPage(p);setMore(r.orders.length===r.limit);}
 function clear(){sessionStorage.removeItem(key);setPending(null);setPin('');setConfirmed(false);}
 function fill(d:RefundSummary){setDetail(d);setKind(d.order.status==='pending'?'void':'refund');setAmounts({});setRefs({});setReason('');setPin('');setConfirmed(false);}
 async function check(p:Pending){const d=await posApi.refundDetail(session,p.orderId);fill(d);if(d.refunds.some(r=>r.operation_id===p.body.idempotency_id)){clear();setNotice('Operasi sebelumnya ditemukan di ledger refund.');await list();}else if(d.order.revision!==p.body.revision){clear();setNotice('Operasi tidak tercatat dan revisi berubah. Periksa kembali sebelum membuat permintaan baru.');}else setPending(p);}
 useEffect(()=>{void run(async()=>{const raw=sessionStorage.getItem(key);if(raw){const p=JSON.parse(raw) as Pending;setPending(p);await check(p);}await list();});},[]);
 async function record(p:Pending){try{const d=await posApi.refund(session,p.orderId,p.body,pin);fill(d);clear();setNotice('Operasi refund QA tercatat.');await list();}catch(e){setPin('');setConfirmed(false);if(e instanceof PosError&&[400,422].includes(e.status))clear();throw e;}}
 async function submit(){if(!detail||!confirmed||pin.length!==6)return;if(pending){await record(pending);return;}
 const entries=detail.payments.filter(p=>p.refundable>0).map(p=>({payment_id:p.id,amount:kind==='void'?p.refundable:money(amounts[p.id]||'0'),...(p.method==='cash'?{}:{reference:(refs[p.id]||'').trim()})})).filter(e=>e.amount>0);
 if(!entries.length||!reason.trim()||entries.some(e=>e.amount>(detail.payments.find(p=>p.id===e.payment_id)?.refundable||0)||('reference'in e&&!e.reference)))throw new Error('Periksa nominal, referensi, dan alasan.');
 const body:RefundRequest={idempotency_id:crypto.randomUUID(),kind,revision:detail.order.revision,reason:reason.trim(),mode:'manual_qa',confirmed:true,entries};const p={orderId:detail.order.id,body};sessionStorage.setItem(key,JSON.stringify(p));setPending(p);await record(p);}
 const total=detail?.payments.reduce((s,p)=>s+(kind==='void'?p.refundable:Number(amounts[p.id])||0),0)||0;
 return <section className="pos-panel"><h2>Refund &amp; Void manager</h2><p className="muted">QA lokal · akun manager terpisah · hanya shift asal yang masih aktif. Tidak mengirim dana ke gateway.</p>{error&&<p className="pos-alert error" role="alert">{error}</p>}{notice&&<p className="pos-alert" role="status">{notice}</p>}
 <button className="secondary" disabled={busy} onClick={()=>void run(()=>pending?check(pending):list(page))}>Periksa status</button>
 {!pending&&<><h3>Pesanan kandidat</h3>{orders.map(o=><button key={o.id} className="pos-product" disabled={busy} onClick={()=>void run(async()=>fill(await posApi.refundDetail(session,o.id)))}><span><strong>{o.customer_name}</strong><small>{o.terminal_label} · {o.business_date} · {o.status}</small></span>{rupiah(o.total)}</button>)}{!orders.length&&<p className="muted">Tidak ada pesanan yang memenuhi syarat.</p>}<div className="pos-actions"><button className="secondary" disabled={busy||page===1} onClick={()=>void run(()=>list(page-1))}>Sebelumnya</button><button className="secondary" disabled={busy||!more} onClick={()=>void run(()=>list(page+1))}>Berikutnya</button></div></>}
 {detail&&<><h3>{detail.order.customer_name}</h3><p>Status {detail.order.status} · revisi {detail.order.revision}</p><div className="pos-metric"><span>Dapat dikembalikan</span><strong>{rupiah(detail.refundable)}</strong><span>Awal {rupiah(detail.paid)} · Refund {rupiah(detail.refunded)}</span></div>
 {detail.refunds.map(r=><div key={r.id} className="pos-line"><strong>{r.kind==='void'?'Void':'Refund'} · {names[r.method]} · {rupiah(r.amount)}</strong><small>{r.reason}</small></div>)}
 {(pending||detail.refundable>0&&['pending','paid'].includes(detail.order.status))&&<form onSubmit={(e:FormEvent)=>{e.preventDefault();void run(submit);}}>
 {pending?<div className="pos-alert"><p>Operasi belum terkonfirmasi. Periksa status atau ulangi operasi dengan ID yang sama.</p><p>{pending.body.kind} · {rupiah(pending.body.entries.reduce((s,e)=>s+e.amount,0))}</p></div>:<>
 <label>Jenis tindakan<select value={kind} disabled={busy} onChange={e=>{setKind(e.target.value as 'refund'|'void');setConfirmed(false);}}><option value="refund" disabled={detail.order.status!=='paid'}>Refund penuh / parsial</option><option value="void">Void seluruh sisa pembayaran</option></select></label>
 {detail.payments.filter(p=>p.refundable>0).map(p=><div key={p.id} className="pos-line"><strong>{names[p.method]} · Maksimum {rupiah(p.refundable)}</strong><label>Nominal refund {names[p.method]}<input inputMode="numeric" pattern="[0-9]+" disabled={busy||kind==='void'} value={kind==='void'?String(p.refundable):(amounts[p.id]||'')} onChange={e=>{setAmounts({...amounts,[p.id]:e.target.value});setConfirmed(false);}}/></label>{p.method!=='cash'&&<label>Referensi refund {names[p.method]}<input maxLength={120} disabled={busy} value={refs[p.id]||''} onChange={e=>{setRefs({...refs,[p.id]:e.target.value});setConfirmed(false);}}/></label>}</div>)}
 <label>Alasan tindakan<input required maxLength={500} disabled={busy} value={reason} onChange={e=>{setReason(e.target.value);setConfirmed(false);}}/></label><p>Total pengembalian: <strong>{rupiah(total)}</strong></p></>}
 <label>PIN persetujuan manager<input type="password" inputMode="numeric" autoComplete="off" pattern="[0-9]{6}" maxLength={6} required disabled={busy} value={pin} onChange={e=>setPin(e.target.value.replace(/\D/g,'').slice(0,6))}/></label>
 <label className="pos-check"><input type="checkbox" checked={confirmed} disabled={busy} onChange={e=>setConfirmed(e.target.checked)}/> Saya mengonfirmasi pengembalian simulasi QA.</label><button className="primary" disabled={busy||!confirmed||pin.length!==6}>{pending?'Ulangi operasi yang sama':'Setujui '+kind+' QA'}</button></form>}</>}
 <button className="secondary" disabled={busy||!!pending} onClick={back}>Kembali</button></section>;
}
