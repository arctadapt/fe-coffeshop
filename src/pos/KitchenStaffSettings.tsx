import {useEffect,useRef,useState,type FormEvent} from 'react';
import {posApi,type Session,type KitchenStaff} from './api';
export default function KitchenStaffSettings({session,back}:{session:Session;back:()=>void}){
 const [staff,setStaff]=useState<KitchenStaff[]>([]),[user,setUser]=useState(''),[page,setPage]=useState(1),[more,setMore]=useState(false),[busy,setBusy]=useState(false),[error,setError]=useState(''),[notice,setNotice]=useState('');
 const locked=useRef(false);
 async function load(p=1){const r=await posApi.kitchenStaff(session,p);setStaff(r.staff);setPage(p);setMore(r.staff.length===r.limit);}
 async function run(fn:()=>Promise<void>){if(locked.current)return;locked.current=true;setBusy(true);setError('');setNotice('');try{await fn();}catch(e){setError(e instanceof Error?e.message:'Operasi tidak berhasil.');}finally{locked.current=false;setBusy(false);}}
 async function change(id:string,active:boolean){await posApi.changeKitchenStaff(session,id,active);setUser('');await load(page);setNotice(active?'Akses barista diberikan.':'Akses barista dicabut.');}
 useEffect(()=>{void run(()=>load());},[]);
 return <section className="pos-panel"><h2>Akses barista</h2><p className="muted">QA lokal · Izin kitchen per cabang untuk Store Staff yang mempunyai sesi dan jadwal aktif. Tidak memberikan hak pembayaran atau closing.</p>{error&&<p className="pos-alert error" role="alert">{error}</p>}{notice&&<p className="pos-alert" role="status">{notice}</p>}
 <form onSubmit={(e:FormEvent)=>{e.preventDefault();void run(()=>change(user.trim(),true));}}><label>ID pengguna Store Staff (UUID)<input required value={user} disabled={busy} onChange={e=>setUser(e.target.value)} placeholder="ID akun barista"/></label><button className="primary" disabled={busy||!user.trim()}>Berikan akses kitchen</button></form>
 <h3>Daftar akses</h3>{staff.map(s=><div className="pos-line" key={s.user_id}><div className="pos-line-head"><strong>{s.username}</strong><span>{s.active?'Aktif':'Dicabut'}</span></div><small className="muted">{s.user_id}</small><button className="secondary" disabled={busy} onClick={()=>void run(()=>change(s.user_id,!s.active))}>{s.active?'Cabut akses':'Aktifkan akses'}</button></div>)}{!staff.length&&<p className="muted">Belum ada akses barista.</p>}
 <div className="pos-actions"><button className="secondary" disabled={busy||page===1} onClick={()=>void run(()=>load(page-1))}>Sebelumnya</button><button className="secondary" disabled={busy||!more} onClick={()=>void run(()=>load(page+1))}>Berikutnya</button></div><button className="secondary" disabled={busy} onClick={back}>Kembali</button></section>;
}
