import {customerQrUrl} from './customerQrUrl';
import {useEffect,useState} from 'react';
import {QrCode} from 'lucide-react';
import {posApi,type Session,type PosTable} from './api';
import {merchant} from '../api';
import TableQrDialog,{type TableQrTarget} from './TableQrDialog';

const tokenPattern=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export default function TableQrManager({session,back}:{session:Session;back:()=>void}){
 const [tables,setTables]=useState<PosTable[]>([]),[page,setPage]=useState(1),[more,setMore]=useState(false),[busy,setBusy]=useState(true),[error,setError]=useState(''),[target,setTarget]=useState<TableQrTarget|null>(null);
 const [retry,setRetry]=useState(0);
 const correctMerchant=!!merchant&&session.merchant?.id===merchant;
 useEffect(()=>{let live=true;setBusy(true);setError('');setTables([]);setMore(false);
  posApi.tables(session,page).then(r=>{if(live){setTables(r.tables);setMore(r.tables.length===r.limit);}}).catch(e=>{if(live)setError(e instanceof Error?e.message:'Meja gagal dimuat.');}).finally(()=>{if(live)setBusy(false);});
  return()=>{live=false;};
 },[session,page,retry]);
 return <section className="pos-panel"><div className="pos-table-picker-heading"><div><h2>Kelola meja · QR menu</h2><p className="muted">QR tetap untuk setiap meja aktif. QRIS pembayaran dibuat terpisah ketika checkout.</p></div><button type="button" className="secondary" onClick={back}>Kembali</button></div>
 {!correctMerchant&&<p className="error">Merchant POS berbeda dari konfigurasi menu pelanggan. QR dinonaktifkan agar tidak membuka menu cabang yang salah.</p>}
 {busy?<p role="status">Memuat meja…</p>:error?<div><p role="alert" className="error">{error}</p><button className="secondary" onClick={()=>setRetry(n=>n+1)}>Coba lagi</button></div>:<>
  {!tables.length&&<p className="muted">Belum ada meja aktif.</p>}
  <div className="hosted-table-grid">{tables.map(t=><article key={t.id} className={'hosted-table-card'+(t.occupied?' occupied':'')}><strong>{t.label}</strong><small className="muted">{t.occupied?'Digunakan':'Tersedia'}</small>
   <button type="button" className="secondary" disabled={!correctMerchant||!tokenPattern.test(t.qr_token||'')} onClick={()=>{if(correctMerchant&&t.qr_token&&tokenPattern.test(t.qr_token))setTarget({label:t.label,url:customerQrUrl('/table/'+encodeURIComponent(t.qr_token))});}}><QrCode size={17}/> Lihat QR</button>
   {!t.qr_token&&<small className="muted">Token QR belum tersedia dari backend.</small>}
  </article>)}</div><div className="pos-actions"><button className="secondary" disabled={page===1} onClick={()=>setPage(p=>p-1)}>Sebelumnya</button><span>Halaman {page}</span><button className="secondary" disabled={!more} onClick={()=>setPage(p=>p+1)}>Berikutnya</button></div></>}
 {target&&<TableQrDialog target={target} close={()=>setTarget(null)}/>}
 </section>;
}
