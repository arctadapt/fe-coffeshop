import {useEffect,useRef,useState,type FormEvent,type ReactNode} from 'react';
import {Coffee,LogOut,Monitor,Wallet,LockKeyhole,RefreshCw,ShieldCheck,ArrowDownToLine,ArrowUpFromLine,CheckCircle2} from 'lucide-react';
import {posApi,posEnabled,loadSession,saveSession,PosError,methods,money,actualAmounts,rupiah,type Session,type Profile,type Shift,type Comparison,type ClosedShift,type Method,type Reasons,type RecoveryCandidate} from './api';
import './pos.css';
import CashierOrders from './CashierOrders';
import KitchenQueue from './KitchenQueue';
import {PaymentChannelSettings,ClosedChannelReport} from './PaymentChannels';
import HostedPosDemo from './HostedPosDemo';
import ManagerRefunds from './ManagerRefunds';
import ManagerGateway from './ManagerGateway';
import PrintQueue from './PrintQueue';
import {HandoverReview,DailyReview} from './ClosingReview';

const methodLabels:Record<Method,string>={cash:'Tunai',qris:'QRIS',debit:'Debit',credit:'Kredit',transfer:'Transfer'};
type Draft=Record<Method,string>;
const empty=():Draft=>({cash:'',qris:'',debit:'',credit:'',transfer:''});
const toDraft=(c:Comparison):Draft=>Object.fromEntries(methods.map(m=>[m,String(c.actual[m])])) as Draft;
function Pin({value,change,disabled=false,label='PIN pribadi 6 digit'}:{value:string;change:(v:string)=>void;disabled?:boolean;label?:string}){
  return <div className="pos-pin"><label>{label}<input type="password" inputMode="numeric" autoComplete="off" pattern="[0-9]{6}" maxLength={6} required value={value} disabled={disabled} onChange={e=>change(e.target.value.replace(/\D/g,'').slice(0,6))}/></label><div className="pos-pad">{['1','2','3','4','5','6','7','8','9','Hapus','0','⌫'].map(k=><button type="button" key={k} className="secondary" disabled={disabled} onClick={()=>change(k==='Hapus'?'':k==='⌫'?value.slice(0,-1):(value+k).slice(0,6))} aria-label={k==='⌫'?'Hapus digit terakhir':k}>{k}</button>)}</div></div>;
}
function ActualFields({draft,change,disabled}:{draft:Draft;change:(d:Draft)=>void;disabled:boolean}){
  return <div className="pos-fields">{methods.map(m=><label key={m}>{methodLabels[m]} · aktual (Rp)<input required inputMode={m==='cash'?'numeric':'text'} pattern={m==='cash'?'[0-9]+':'-?[0-9]+'} value={draft[m]} disabled={disabled} onChange={e=>change({...draft,[m]:e.target.value})} placeholder="Isi nominal, termasuk 0"/></label>)}</div>;
}
function Panel({title,description,children}:{title:string;description?:string;children?:ReactNode}){return <section className="pos-panel"><h2>{title}</h2>{description&&<p className="muted">{description}</p>}{children}</section>}
function Summary({comparison}:{comparison:Comparison}){return <div className="pos-table-wrap"><table className="pos-table"><thead><tr><th>Metode</th><th>Expected</th><th>Aktual</th><th>Selisih</th></tr></thead><tbody>{methods.map(m=><tr key={m}><th>{methodLabels[m]}</th><td>{rupiah(comparison.expected[m])}</td><td>{rupiah(comparison.actual[m])}</td><td className={comparison.differences[m]!==0?'error':''}>{rupiah(comparison.differences[m])}</td></tr>)}</tbody></table></div>}

export default function PosWorkspace(){
  if(!posEnabled())return <HostedPosDemo/>;
  return <LocalPos/>;
}
function LocalPos(){
  const [session,setSession]=useState<Session|null>(loadSession);
  const [profile,setProfile]=useState<Profile|null>(null);
  const [shift,setShift]=useState<Shift|null>(null);
  const [checked,setChecked]=useState(false);
  const [branchVerified,setBranchVerified]=useState(false),[expired,setExpired]=useState(false),[confirmReset,setConfirmReset]=useState(false);
  const [uncertainClose,setUncertainClose]=useState(false);
  const [candidates,setCandidates]=useState<RecoveryCandidate[]>([]);
  const [comparison,setComparison]=useState<Comparison|null>(null);
  const [closed,setClosed]=useState<ClosedShift|null>(null);
  const [busy,setBusy]=useState(false),[error,setError]=useState(''),[notice,setNotice]=useState('');
  const [user,setUser]=useState(''),[password,setPassword]=useState(''),[label,setLabel]=useState('');
  const [pin,setPin]=useState(''),[opening,setOpening]=useState('');
  const [screen,setScreen]=useState<'home'|'refunds'|'gateway'|'handover-review'|'daily-review'|'printing'|'kitchen'|'orders'|'movement'|'declare'|'compare'|'revise'|'recover'|'setup'|'payment-channels'>('home');
  const [direction,setDirection]=useState<'in'|'out'>('in'),[amount,setAmount]=useState(''),[reason,setReason]=useState('');
  const [draft,setDraft]=useState<Draft>(empty),[reasons,setReasons]=useState<Reasons>({});
  const [recoveryId,setRecoveryId]=useState(''),[recoveryActual,setRecoveryActual]=useState(false),[staffId,setStaffId]=useState('');
  const lock=useRef(false);
  const movement=useRef<{shiftId:string;idempotency_id:string;direction:'in'|'out';amount:number;reason:string}|null>(null);
  function persist(next:Session|null){saveSession(next);setSession(next);}
  async function run(fn:()=>Promise<void>){if(lock.current)return;lock.current=true;setBusy(true);setError('');setNotice('');try{await fn();}catch(e){setError(e instanceof Error?e.message:'Operasi gagal.');}finally{lock.current=false;setBusy(false);}}
  function submit(fn:()=>Promise<void>){return (e:FormEvent)=>{e.preventDefault();void run(fn);};}
  function changeScreen(next:typeof screen){setScreen(next);setPin('');setReason('');setReasons({});setError('');setNotice('');}
  function showComparison(c:Comparison){setComparison(c);setDraft(toDraft(c));setReasons({});setPin('');setScreen('compare');}
  const closeKey=(s:Session)=>'coffee-shop:pos-qa:closing:'+s.merchant?.id+':'+s.terminal?.id;
  async function sync(s:Session){
    setChecked(false);setBranchVerified(false);setExpired(false);setProfile(null);
    let p:Profile;
    try{p=await posApi.profile(s);}catch(e){if(e instanceof PosError&&e.status===401)setExpired(true);throw e;}
    if(!['Owner','Head Manager','Store Manager'].includes(p.role)||!p.merchant?.length)throw new Error('Akun ini tidak memiliki akses operator kedai QA.');
    setProfile(p);
    if(!s.merchant)return;
    if(!p.merchant.some(m=>m.id===s.merchant?.id))throw new Error('Akses cabang sudah tidak tersedia.');
    const terminals=await posApi.terminals(s);
    if(!s.terminal){setBranchVerified(true);return;}
    if(!terminals.some(t=>t.id===s.terminal?.id&&t.active))throw new Error('Terminal tidak aktif. Hubungi manager.');
    const pendingClose=sessionStorage.getItem(closeKey(s));
    setUncertainClose(!!pendingClose);
    let current:Shift;
    try{current=await posApi.current(s);}catch(e){if(e instanceof PosError&&e.status===404){setShift(null);setComparison(null);setScreen('home');setBranchVerified(true);if(pendingClose){const final=await posApi.snapshot(s,pendingClose);setClosed(final);sessionStorage.removeItem(closeKey(s));setUncertainClose(false);setNotice('Snapshot closing berhasil dipulihkan.');}setChecked(true);return;}throw e;}
    if(pendingClose&&current.id!==pendingClose)throw new Error('Ada closing sebelumnya yang belum terkonfirmasi. Hubungi manager.');
    if(pendingClose&&current.status==='closing')sessionStorage.removeItem(closeKey(s));
    setShift(current);
    if(current.status==='closing')showComparison(await posApi.detail(s));
    else if(current.status==='active')setScreen('home');
    setBranchVerified(true);setChecked(true);setUncertainClose(current.status==='needs_review'&&!!pendingClose);
  }
  useEffect(()=>{if(session)void run(()=>sync(session));},[]); // Restore the existing tab session; never silently re-login.
  async function login(){
    try{const result=await posApi.login(user.trim(),password);const next={token:result.token};await sync(next);persist(next);setScreen('home');}finally{setPassword('');}
  }
  async function selectMerchant(id:string){const merchant=profile?.merchant.find(m=>m.id===id);if(!session||!merchant)return;const next={token:session.token,merchant};await sync(next);persist(next);}
  async function register(){if(!session)return;const terminal=await posApi.register(session,label.trim());const next={...session,terminal};persist(next);setLabel('');await sync(next);}
  async function mutation<T>(fn:()=>Promise<T>,closing=false){try{return await fn();}catch(e){if(!(e instanceof PosError)||e.status>=500||e.status===409){setChecked(false);if(closing)setUncertainClose(true);throw new Error('Status operasi belum terkonfirmasi. Pilih Periksa status sebelum mengulangi tindakan.');}throw e;}}
  function clearExpired(){if(!expired||!confirmReset)return;persist(null);setProfile(null);setShift(null);setComparison(null);setClosed(null);setChecked(false);setBranchVerified(false);setExpired(false);setConfirmReset(false);setUncertainClose(false);setScreen('home');setPin('');setNotice('Sesi lokal dilepas. Shift yang mungkin masih terbuka harus ditangani manager; tidak ada shift yang ditutup otomatis.');}
  async function open(){if(!session)return;try{const current=await mutation(()=>posApi.open(session,pin,money(opening)));setShift(current);setChecked(true);setClosed(null);setScreen('home');setOpening('');}finally{setPin('');}}
  const pendingKey=(id:string)=>'coffee-shop:pos-qa:movement:'+id;
  async function recordMovement(){
    if(!session||!shift)return;
    const values={direction,amount:money(amount),reason:reason.trim()};
    if(values.amount===0||!values.reason)throw new Error('Nominal positif dan alasan wajib diisi.');
    const old=movement.current||JSON.parse(sessionStorage.getItem(pendingKey(shift.id))||'null') as typeof movement.current;
    if(old&&(old.shiftId!==shift.id||old.direction!==values.direction||old.amount!==values.amount||old.reason!==values.reason))throw new Error('Ada percobaan sebelumnya yang belum terkonfirmasi. Muat kembali transaksi pending.');
    const pending=old||{...values,shiftId:shift.id,idempotency_id:crypto.randomUUID()};
    movement.current=pending;sessionStorage.setItem(pendingKey(shift.id),JSON.stringify(pending));
    try{await posApi.movement(session,pending);}
    catch(e){if(e instanceof PosError&&[400,422].includes(e.status)){movement.current=null;sessionStorage.removeItem(pendingKey(shift.id));}throw e;}
    movement.current=null;sessionStorage.removeItem(pendingKey(shift.id));setAmount('');setReason('');setScreen('home');setNotice('Pergerakan kas tercatat.');
  }
  function enterMovement(){changeScreen('movement');if(!shift)return;try{const old=JSON.parse(sessionStorage.getItem(pendingKey(shift.id))||'null') as typeof movement.current;if(old){movement.current=old;setDirection(old.direction);setAmount(String(old.amount));setReason(old.reason);}else{movement.current=null;setAmount('');}}catch{setError('Data percobaan kas tidak dapat dibaca. Hubungi manager.');}}
  function beginScreen(){if(shift&&sessionStorage.getItem('coffee-shop:pos-qa:qris-pending:'+shift.id)){setError('Periksa reservasi QRIS sandbox sebelum closing.');return;}if(shift&&sessionStorage.getItem('coffee-shop:pos-qa:payment-pending:'+shift.id)){setError('Pulihkan pembayaran yang belum terkonfirmasi sebelum closing.');return;}if(shift&&sessionStorage.getItem('coffee-shop:pos-qa:order-pending:'+shift.id)){setError('Pulihkan pesanan yang belum terkonfirmasi sebelum closing.');return;}if(shift&&sessionStorage.getItem(pendingKey(shift.id))){setError('Selesaikan percobaan pergerakan kas yang belum terkonfirmasi sebelum closing.');return;}changeScreen('declare');setDraft(empty());}
  async function declare(){if(!session)return;const actual=actualAmounts(draft);const c=await mutation(()=>posApi.begin(session,actual));setShift(s=>s?{...s,status:'closing'}:null);showComparison(c);}
  async function revise(){if(!session||!comparison)return;const actual=actualAmounts(draft);showComparison(await mutation(()=>posApi.revise(session,actual,reason.trim())));}
  async function finish(){if(!session||!comparison||!shift)return;const key=closeKey(session);sessionStorage.setItem(key,shift.id);try{const result=await mutation(()=>posApi.close(session,pin,comparison.revision,reasons),true);sessionStorage.removeItem(key);setClosed(result);setShift(null);setComparison(null);setUncertainClose(false);setScreen('home');}catch(e){if(e instanceof PosError&&e.status<500&&e.status!==409)sessionStorage.removeItem(key);throw e;}finally{setPin('');}}
  async function enterRecovery(){if(!session)return;setCandidates(await posApi.recoveryCandidates(session));setRecoveryId('');changeScreen('recover');setDraft(empty());setRecoveryActual(false);}
  async function recover(){if(!session)return;try{const result=await posApi.recover(session,recoveryId.trim(),{manager_pin:pin,reason:reason.trim(),...(recoveryActual?{actual:actualAmounts(draft),reasons}:{})});setClosed(result);setScreen('home');setNotice(result.status==='needs_review'?'Shift ditandai perlu ditinjau. Nominal aktual belum diketahui.':'Shift dipulihkan oleh manager.');}finally{setPin('');}}
  async function logout(){if(!session||shift) return;await posApi.logout(session);persist(null);setProfile(null);setChecked(false);setClosed(null);setComparison(null);setScreen('home');setPin('');}
  const operator=!!(session&&profile&&session.merchant&&branchVerified);
  const canWork=operator&&!!session?.terminal&&checked&&!uncertainClose;
  return <main className="pos-shell"><header className="pos-header"><div className="pos-brand"><Coffee/><div><strong>Coffee Shop</strong><span>Point of sale</span></div></div><div className="pos-header-end"><span className="pos-status">QA lokal · Simulasi</span>{session&&<button type="button" className="secondary" disabled={busy||!!shift||uncertainClose||!!session.terminal&&!checked} onClick={()=>void run(logout)}><LogOut/> Keluar</button>}</div></header>
    <div className="pos-body"><aside className="pos-sidebar"><div className="pos-eyebrow">WORKSPACE KASIR</div><h1>Operasional kedai</h1><p className="muted">Buka shift, kelola kas, dan rekonsiliasi dengan data pengujian terisolasi.</p><dl><dt>Akun operator</dt><dd>{profile?.userName||'Belum masuk'}</dd><dt>Cabang</dt><dd>{session?.merchant?.merchant_name||'Belum dipilih'}</dd><dt>Terminal</dt><dd>{session?.terminal?.label||'Belum terdaftar'}</dd><dt>Status shift</dt><dd>{shift?({active:'Aktif',closing:'Closing',needs_review:'Perlu review'}[shift.status]):checked?'Tidak terdeteksi pada sesi ini':'Belum diverifikasi'}</dd></dl>{canWork&&shift?.status==='active'&&<nav aria-label="Navigasi kasir QA"><button className="secondary" disabled={busy} onClick={()=>changeScreen('orders')}>Daftar pesanan</button><button className="secondary" disabled={busy} onClick={()=>changeScreen('kitchen')}>Kitchen display</button></nav>}{session&&<button className="secondary" disabled={busy} onClick={()=>void run(()=>sync(session))}><RefreshCw/> Periksa status</button>}</aside>
    <div className="pos-main">{error&&<div role="alert" className="pos-alert error">{error}</div>}{notice&&<div role="status" className="pos-alert">{notice}</div>}{busy&&<p role="status" className="muted">Memproses permintaan…</p>}
    {expired&&<Panel title="Sesi berakhir" description="Perangkat tidak dapat melanjutkan dengan sesi lama. Melepas sesi lokal tidak menutup shift atau memindahkan kepemilikan shift.">{!confirmReset?<button className="secondary" onClick={()=>setConfirmReset(true)}>Lepas sesi lokal</button>:<><p className="error">Hubungi manager untuk pemulihan jika shift belum ditutup. Data pending tetap disimpan di tab ini.</p><button className="secondary" onClick={clearExpired}>Konfirmasi lepas sesi lokal</button><button className="secondary" onClick={()=>setConfirmReset(false)}>Batal</button></>}</Panel>}
    {uncertainClose&&!shift&&<Panel title="Hasil closing belum terkonfirmasi" description="Jangan membuka shift baru dari tab ini. Manager perlu memastikan hasil closing pada backend."/>}
    {!session&&<Panel title="Masuk ke kedai" description="Gunakan akun operator manager/owner khusus pengujian."><form onSubmit={submit(login)}><label>Username<input autoComplete="username" required value={user} onChange={e=>setUser(e.target.value)}/></label><label>Kata sandi<input type="password" autoComplete="current-password" required value={password} onChange={e=>setPassword(e.target.value)}/></label><button className="primary" disabled={busy}>Masuk</button></form></Panel>}
    {session&&profile&&!session.merchant&&<Panel title="Pilih cabang" description="Daftar cabang berasal dari sesi akun terverifikasi."><div className="pos-fields">{profile.merchant.map(m=><button key={m.id} className="secondary" disabled={busy} onClick={()=>void run(()=>selectMerchant(m.id))}>{m.merchant_name}</button>)}</div></Panel>}
    {operator&&screen==='home'&&!session?.terminal&&<Panel title="Registrasi terminal" description="Kredensial hanya diterbitkan sekali dan disimpan di sesi tab QA ini."><form onSubmit={submit(register)}><label>Nama terminal<input required maxLength={80} value={label} onChange={e=>setLabel(e.target.value)} placeholder="Kasir depan"/></label><button className="primary" disabled={busy}><Monitor/> Daftarkan terminal</button></form></Panel>}
    {operator&&screen==='home'&&(!session?.terminal||checked&&!shift&&!uncertainClose)&&<Panel title="Pengaturan manager" description="Gunakan akun manager terpisah untuk pemulihan shift."><div className="pos-actions"><button className="secondary" disabled={busy} onClick={()=>changeScreen('setup')}><ShieldCheck/> Atur PIN</button><button className="secondary" disabled={busy} onClick={()=>changeScreen('payment-channels')}>Bank &amp; terminal pembayaran</button><button className="secondary" disabled={busy} onClick={()=>void run(enterRecovery)}><LockKeyhole/> Pemulihan shift</button><button className="secondary" disabled={busy} onClick={()=>changeScreen('refunds')}>Refund &amp; Void</button><button className="secondary" disabled={busy} onClick={()=>changeScreen('gateway')}>Rekonsiliasi gateway</button><button className="secondary" disabled={busy} onClick={()=>changeScreen('daily-review')}>Review closing harian</button></div></Panel>}
    {canWork&&!shift&&screen==='home'&&<Panel title="Buka shift" description="Jika shift terikat sesi lain, sistem akan menolak pembukaan. Hubungi manager untuk pemulihan."><form onSubmit={submit(open)}><label>Modal awal tunai (Rp)<input required inputMode="numeric" pattern="[0-9]+" value={opening} onChange={e=>setOpening(e.target.value)} placeholder="Masukkan nominal aktual"/></label><Pin value={pin} change={setPin} disabled={busy}/><button className="primary" disabled={busy||pin.length!==6}>Buka shift</button></form></Panel>}
    {canWork&&shift?.status==='active'&&screen==='home'&&<Panel title="Shift aktif" description={'Tanggal bisnis: '+shift.business_date}><div className="pos-metric"><span>Modal awal</span><strong>{rupiah(shift.opening_cash)}</strong></div><button className="primary" disabled={busy} onClick={()=>changeScreen('orders')}>Kelola pesanan kasir</button><button className="secondary" disabled={busy} onClick={()=>changeScreen('printing')}>Antrean cetak</button><button className="secondary" disabled={busy} onClick={()=>changeScreen('handover-review')}>Serah terima pesanan</button><button className="secondary" disabled={busy} onClick={()=>changeScreen('daily-review')}>Review closing harian</button><div className="pos-actions"><button className="secondary" disabled={busy} onClick={enterMovement}><Wallet/> Cash in / out</button><button className="primary" disabled={busy} onClick={beginScreen}><LockKeyhole/> Tutup shift</button></div><p className="muted">Pesanan, pembayaran QA, dan antrean cetak tersedia. Printer fisik belum terintegrasi.</p></Panel>}
    {shift?.status==='needs_review'&&<Panel title="Shift perlu ditinjau" description="Kasir tidak dapat melanjutkan operasi. Manager terpisah harus memulihkan shift melalui sesi lain."/>}
    {canWork&&session&&shift?.status==='active'&&screen==='handover-review'&&<HandoverReview session={session} shift={shift} back={()=>changeScreen('home')}/>}
    {operator&&session&&screen==='daily-review'&&<DailyReview session={session} defaultDate={shift?.business_date} back={()=>changeScreen('home')}/>}
    {canWork&&session&&shift?.status==='active'&&screen==='kitchen'&&<KitchenQueue session={session} back={()=>changeScreen('home')}/>}
    {canWork&&session&&shift?.status==='active'&&screen==='printing'&&<PrintQueue session={session} back={()=>changeScreen('home')}/>}
    {canWork&&session&&shift?.status==='active'&&screen==='orders'&&<CashierOrders session={session} shift={shift} back={()=>changeScreen('home')}/>}
    {canWork&&shift?.status==='active'&&screen==='movement'&&<Panel title="Pergerakan kas" description="Catat pemasukan atau pengeluaran kas di luar transaksi penjualan."><form onSubmit={submit(recordMovement)}><div className="pos-actions">{(['in','out'] as const).map(d=><button type="button" className={direction===d?'primary':'secondary'} disabled={busy} key={d} onClick={()=>setDirection(d)}>{d==='in'?<ArrowDownToLine/>:<ArrowUpFromLine/>}{d==='in'?'Cash in':'Cash out'}</button>)}</div><label>Nominal (Rp)<input required inputMode="numeric" pattern="[0-9]+" value={amount} onChange={e=>setAmount(e.target.value)}/></label><label>Alasan<input required maxLength={500} value={reason} onChange={e=>setReason(e.target.value)}/></label><button className="primary" disabled={busy}>Simpan pergerakan</button><button type="button" className="secondary" disabled={busy} onClick={()=>changeScreen('home')}>Kembali</button></form></Panel>}
    {canWork&&shift?.status==='active'&&screen==='declare'&&<Panel title="Blind closing · 1 dari 2" description="Hitung aktual setiap metode. Nominal expected belum ditampilkan. Deklarasi pertama membekukan ledger."><form onSubmit={submit(declare)}><ActualFields draft={draft} change={setDraft} disabled={busy}/><button className="primary" disabled={busy}>Simpan deklarasi &amp; bekukan kas</button><button type="button" className="secondary" disabled={busy} onClick={()=>changeScreen('home')}>Batal sebelum deklarasi</button></form></Panel>}
    {canWork&&comparison&&shift?.status==='closing'&&screen==='compare'&&<Panel title="Rekonsiliasi · 2 dari 2" description={(comparison.mode==='manual_qa'?'Ledger pembayaran QA':'Ledger simulasi')+' · Deklarasi revisi '+comparison.revision}><Summary comparison={comparison}/><form onSubmit={submit(finish)}>{methods.filter(m=>comparison.differences[m]!==0).map(m=><label key={m}>Alasan selisih {methodLabels[m]}<input required maxLength={500} value={reasons[m]||''} onChange={e=>setReasons({...reasons,[m]:e.target.value})}/></label>)}<Pin value={pin} change={setPin} disabled={busy}/><button className="primary" disabled={busy||pin.length!==6}>Verifikasi &amp; tutup shift</button><button type="button" className="secondary" disabled={busy} onClick={()=>{changeScreen('revise');setDraft(toDraft(comparison));}}>Hitung ulang (revisi baru)</button></form></Panel>}
    {canWork&&comparison&&shift?.status==='closing'&&screen==='revise'&&<Panel title="Revisi deklarasi" description="Deklarasi sebelumnya tetap tersimpan di backend."><form onSubmit={submit(revise)}><ActualFields draft={draft} change={setDraft} disabled={busy}/><label>Alasan penghitungan ulang<input required maxLength={500} value={reason} onChange={e=>setReason(e.target.value)}/></label><button className="primary" disabled={busy}>Simpan revisi</button><button type="button" className="secondary" disabled={busy} onClick={()=>showComparison(comparison)}>Kembali</button></form></Panel>}
    {operator&&session&&profile&&screen==='gateway'&&!shift&&<ManagerGateway session={session} back={()=>changeScreen('home')}/>}
    {operator&&session&&profile&&screen==='refunds'&&!shift&&<ManagerRefunds session={session} managerId={profile.id} back={()=>changeScreen('home')}/>}
    {operator&&session&&screen==='payment-channels'&&!shift&&<PaymentChannelSettings session={session} back={()=>changeScreen('home')}/>}
    {operator&&screen==='setup'&&!shift&&<Panel title="Konfigurasi PIN" description="PIN pribadi kasir berbeda dari PIN persetujuan manager."><form onSubmit={submit(async()=>{if(!session)return;try{if(staffId.trim())await posApi.setCashierPin(session,staffId.trim(),pin);else await posApi.setManagerPin(session,pin,password);setNotice('PIN berhasil dikonfigurasi.');}finally{setPin('');setPassword('');}})}><label>ID pengguna kasir (UUID, kosong untuk PIN manager sendiri)<input value={staffId} onChange={e=>setStaffId(e.target.value)}/></label>{!staffId.trim()&&<label>Kata sandi akun manager<input type="password" autoComplete="current-password" required value={password} onChange={e=>setPassword(e.target.value)}/></label>}<Pin value={pin} change={setPin} disabled={busy} label="PIN baru 6 digit"/><button className="primary" disabled={busy||pin.length!==6}>Simpan PIN</button><button type="button" className="secondary" disabled={busy} onClick={()=>{setPassword('');changeScreen('home');}}>Kembali</button></form></Panel>}
    {operator&&screen==='recover'&&!shift&&<Panel title="Pemulihan shift" description="Akun ini harus berbeda dari pembuka shift dan kasir. Pilih shift dari daftar cabang terverifikasi; saldo expected tidak ditampilkan."><form onSubmit={submit(recover)}><label>Shift yang perlu dipulihkan<select required value={recoveryId} onChange={e=>setRecoveryId(e.target.value)}><option value="">Pilih shift</option>{candidates.map(c=><option value={c.id} key={c.id}>{c.terminal_label} · {c.business_date} · {c.status}</option>)}</select></label>{!candidates.length&&<p className="muted">Tidak ada shift yang dapat dipulihkan oleh akun ini.</p>}<label>Alasan pemulihan<input required maxLength={500} value={reason} onChange={e=>setReason(e.target.value)}/></label><label className="pos-check"><input type="checkbox" checked={recoveryActual} onChange={e=>setRecoveryActual(e.target.checked)}/> Semua nominal aktual sudah dihitung</label>{recoveryActual&&<><ActualFields draft={draft} change={setDraft} disabled={busy}/>{methods.map(m=><label key={m}>Alasan selisih {methodLabels[m]} (jika ada)<input maxLength={500} value={reasons[m]||''} onChange={e=>setReasons({...reasons,[m]:e.target.value})}/></label>)}</>}<Pin value={pin} change={setPin} disabled={busy} label="PIN persetujuan manager"/><button className="primary" disabled={busy||pin.length!==6}>{recoveryActual?'Rekonsiliasi & tutup paksa':'Tandai perlu review'}</button><button className="secondary" type="button" disabled={busy} onClick={()=>changeScreen('home')}>Kembali</button></form></Panel>}
    {closed&&screen==='home'&&<Panel title={closed.status==='needs_review'?'Menunggu review':'Shift selesai'}><p><CheckCircle2/> Status: {closed.status} · {closed.id}</p>{closed.closing_snapshot&&<Summary comparison={closed.closing_snapshot}/>}{session&&closed.status!=='needs_review'&&<ClosedChannelReport session={session} shiftId={closed.id}/>}<button className="secondary" onClick={()=>setClosed(null)}>Tutup ringkasan</button></Panel>}
    </div></div></main>;
}
