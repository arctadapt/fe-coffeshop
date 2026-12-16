import {useCallback,useEffect,useRef,useState} from 'react';
import {posApi,type Session} from './api';
import KitchenBoard from './KitchenBoard';
import type {Ticket,KitchenStatus} from './kitchenModel';
export default function KitchenQueue({session,back,backLabel='Kembali ke shift'}:{session:Session;back:()=>void;backLabel?:string}){
 const [tickets,setTickets]=useState<Ticket[]>([]),[error,setError]=useState(''),[busy,setBusy]=useState(false),[overdue,setOverdue]=useState(0),[page,setPage]=useState(1),[more,setMore]=useState(false);
 const locked=useRef(false),alive=useRef(false);
 const load=useCallback(async()=>{if(locked.current)return;locked.current=true;try{const data=await posApi.kitchenTickets(session,page);if(alive.current){setTickets(data.tickets);setOverdue(data.overdue_count);setMore(data.tickets.length===data.limit);setError('');}}catch(e){if(alive.current)setError(e instanceof Error?e.message:'Antrean tidak dapat dimuat.');}finally{locked.current=false;}},[session,page]);
 useEffect(()=>{alive.current=true;void load();const timer=window.setInterval(()=>void load(),5000);return()=>{alive.current=false;window.clearInterval(timer);};},[load]);
 async function advance(ticket:Ticket,status:KitchenStatus){if(locked.current)return;locked.current=true;setBusy(true);try{await posApi.kitchenAdvance(session,ticket.id,ticket.revision,status);}catch(e){setError(e instanceof Error?e.message:'Status gagal diperbarui.');}finally{locked.current=false;setBusy(false);await load();}}
 async function acknowledge(ticket:Ticket){if(locked.current)return;locked.current=true;setBusy(true);try{await posApi.kitchenAcknowledge(session,ticket.id,ticket.revision);}catch(e){setError(e instanceof Error?e.message:'Konfirmasi koreksi gagal.');}finally{locked.current=false;setBusy(false);await load();}}
 return <><button className="secondary" onClick={back}>{backLabel}</button>{error&&<p role="alert" className="pos-alert">{error}</p>}<KitchenBoard tickets={tickets} advance={(t,s)=>void advance(t,s)} busy={busy} refresh={()=>void load()} overdueCount={overdue} acknowledge={t=>void acknowledge(t)}/><div className="pos-actions"><button className="secondary" disabled={page===1||busy} onClick={()=>setPage(p=>p-1)}>Sebelumnya</button><button className="secondary" disabled={!more||busy} onClick={()=>setPage(p=>p+1)}>Berikutnya</button></div><p className="muted">Antrean diperbarui setiap 5 detik. Hanya tersedia pada QA lokal.</p></>;
}
