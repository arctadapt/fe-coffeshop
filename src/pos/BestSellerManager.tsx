import {useEffect,useState} from 'react';
import {Check,ChevronDown,ChevronUp,Star,Search,X,Plus,RotateCcw} from 'lucide-react';
import {api,merchant} from '../api';
import {demoMenuSession} from '../demo-menu-session';
import { customerMenuBase } from '../config';
import {Price} from '../components/Price';
import {ProductImage} from '../components/ProductImage';
import type {Product} from '../types';
import './best-seller-manager.css';

const menuBase=customerMenuBase(import.meta.env);

export default function BestSellerManager({token,back}:{token?:string;back?:()=>void}){
 const [products,setProducts]=useState<Product[]>([]),[selected,setSelected]=useState<string[]>([]),[saved,setSaved]=useState<string[]>([]);
 const [panel,setPanel]=useState<'catalog'|'selection'>('catalog');
 const [page,setPage]=useState(1),[more,setMore]=useState(false),[search,setSearch]=useState('');
 const [busy,setBusy]=useState(false),[loading,setLoading]=useState(true),[notice,setNotice]=useState(''),[error,setError]=useState(''),[retry,setRetry]=useState(0),[ready,setReady]=useState(false);
 useEffect(()=>{let live=true;setLoading(true);setReady(false);setError('');
  Promise.all([api.products(1),token?api.bestSellers():demoMenuSession().then(session=>api.bestSellers(undefined,session.scope))]).then(([catalog,picks])=>{if(live){setProducts([...new Map([...picks,...catalog].map(p=>[p.id,p])).values()]);setSelected(picks.map(p=>p.id));setSaved(picks.map(p=>p.id));setPage(1);setMore(catalog.length===50);setReady(true);}}).catch(e=>{if(live)setError(e instanceof Error?e.message:'Gagal memuat menu');}).finally(()=>{if(live)setLoading(false);});
  return()=>{live=false;};
 },[retry,token]);
 async function loadMore(){if(busy||!more)return;setBusy(true);setError('');try{const next=await api.products(page+1);setProducts(old=>[...new Map([...old,...next].map(p=>[p.id,p])).values()]);setPage(n=>n+1);setMore(next.length===50);}catch(e){setError(e instanceof Error?e.message:'Gagal memuat produk');}finally{setBusy(false);}}
 function toggle(id:string){setNotice('');setSelected(old=>old.includes(id)?old.filter(x=>x!==id):old.length<8?[...old,id]:old);}
 function move(i:number,delta:number){setSelected(old=>{const j=i+delta;if(j<0||j>=old.length)return old;const next=[...old];[next[i],next[j]]=[next[j],next[i]];return next;});setNotice('');}
 async function save(){
  if(busy||loading||!ready||!merchant)return;
  setBusy(true);setError('');setNotice('');
  try{
   const session=token?null:await demoMenuSession();
   const path=session?'/demo/best-sellers/'+session.scope:'/best-sellers';
   const res=await fetch(menuBase+path,{method:'PUT',headers:{'x-merchant-id':merchant,'Content-Type':'application/json',Authorization:'Bearer '+(token||session!.secret)},body:JSON.stringify({product_ids:selected}),cache:'no-store'});
   if(!res.ok)throw new Error(res.status===401||res.status===403?'Akses pengelola tidak valid.':res.status===429?'Terlalu banyak percobaan. Coba lagi nanti.':'Daftar belum berhasil disimpan.');
   setSaved([...selected]);
   setNotice(token?'Best Seller berhasil disimpan. Perubahan muncul saat pelanggan membuka ulang menu.':'Best Seller berhasil disimpan. Gunakan QR meja dari POS ini untuk melihat pilihan terbaru.');
  }catch(e){setError(e instanceof Error?e.message:'Gagal menyimpan daftar.');}finally{setBusy(false);}
 }
 const visible=products.filter(p=>p.name.toLowerCase().includes(search.trim().toLowerCase()));
 const dirty=selected.join(',')!==saved.join(',');
 const full=selected.length>=8;
 return <section className="pos-panel bestseller-manager">
  <header className="bestseller-heading">
   <div><span className="pos-eyebrow">CUSTOMER MENU</span><h2>Kelola Best Seller</h2><p className="muted">Pilih menu andalan dan atur urutan tampil di menu pelanggan.</p></div>
   {back&&<button type="button" className="secondary" onClick={back}>Kembali</button>}
  </header>
  {loading?<div className="bestseller-loading" role="status">Memuat katalog…</div>:<>
   <div className="bestseller-mobile-switch" role="group" aria-label="Tampilan editor">
    <button type="button" aria-pressed={panel==='catalog'} onClick={()=>setPanel('catalog')}>Katalog <span>{products.length}</span></button>
    <button type="button" aria-pressed={panel==='selection'} onClick={()=>setPanel('selection')}>Pilihan <span>{selected.length}/8</span></button>
   </div>
   <div className="bestseller-workspace" data-panel={panel}>
    <section className="bestseller-library" aria-labelledby="bestseller-catalog-title">
     <div className="bestseller-panel-head"><div><h3 id="bestseller-catalog-title">Katalog menu</h3><p className="muted">Ketuk produk untuk memilih atau membatalkan.</p></div><span className="bestseller-count">{visible.length} menu</span></div>
     <label className="bestseller-search"><Search size={18} aria-hidden="true"/><input type="search" aria-label="Cari produk" value={search} onChange={e=>setSearch(e.target.value)} placeholder="Cari nama menu"/></label>
     <div className="bestseller-catalog-scroll" role="region" aria-label="Daftar katalog" tabIndex={0}>
      <div className="bestseller-catalog">{visible.map(p=>{
       const active=selected.includes(p.id);
       return <button type="button" className={'bestseller-product'+(active?' selected':'')} key={p.id} disabled={busy||!ready||(!active&&full)} aria-pressed={active} onMouseDown={event=>{if(event.button===0){event.preventDefault();event.currentTarget.focus({preventScroll:true});}}} onClick={()=>toggle(p.id)}>
        <ProductImage src={p.image_path} alt="" /><div><strong>{p.name}</strong><Price value={p.price} animate={false}/></div><span className="bestseller-check" aria-hidden="true">{active?<Check size={17}/>:<Plus size={17}/>}</span>
       </button>;
      })}</div>
      {ready&&!visible.length&&<div className="bestseller-empty"><Search size={24}/><strong>Menu tidak ditemukan</strong><p className="muted">Coba kata kunci lain atau muat produk berikutnya.</p></div>}
      {more&&<button type="button" className="secondary bestseller-more" disabled={busy} onClick={()=>void loadMore()}>Muat produk lain</button>}
     </div>
    </section>
    <section className="bestseller-selection" aria-labelledby="bestseller-selection-title">
     <div className="bestseller-panel-head"><div><h3 id="bestseller-selection-title"><Star size={17}/> Pilihan kedai</h3><p className="muted">Urutan tampil untuk pelanggan.</p></div><span className="bestseller-count">{selected.length}/8</span></div>
     <div className="bestseller-capacity" aria-hidden="true">{Array.from({length:8},(_,i)=><span key={i} className={i<selected.length?'filled':''}/>)}</div>
     <div className="bestseller-selected-scroll" role="region" aria-label="Daftar pilihan Best Seller" tabIndex={0}>
      {!selected.length&&<div className="bestseller-empty"><Star size={28}/><strong>Belum ada pilihan</strong><p className="muted">Tambahkan produk dari katalog.</p></div>}
      {selected.map((id,i)=>{const p=products.find(x=>x.id===id);return <div className="bestseller-order" key={id}>
       <span className="bestseller-rank">{String(i+1).padStart(2,'0')}</span>
       {p&&<ProductImage src={p.image_path} alt=""/>}
       <strong>{p?.name||'Produk'}</strong>
       <div className="bestseller-order-actions"><button type="button" className="icon-button" disabled={busy||i===0} aria-label={'Naikkan '+p?.name} onClick={()=>move(i,-1)}><ChevronUp size={17}/></button><button type="button" className="icon-button" disabled={busy||i===selected.length-1} aria-label={'Turunkan '+p?.name} onClick={()=>move(i,1)}><ChevronDown size={17}/></button><button type="button" className="icon-button bestseller-remove" disabled={busy} aria-label={'Hapus '+p?.name} onClick={()=>toggle(id)}><X size={17}/></button></div>
      </div>;})}
     </div>
    </section>
   </div>
   <footer className="bestseller-save">
    <div className="bestseller-save-copy"><strong>{selected.length} dari 8 produk dipilih</strong><span className="muted">{full?'Batas pilihan tercapai. Hapus produk untuk mengganti.':dirty?'Ada perubahan yang belum disimpan.':'Daftar pilihan sudah tersimpan.'}</span></div>
    <div className="bestseller-save-actions">{dirty&&<button type="button" className="secondary" disabled={busy} onClick={()=>{setSelected([...saved]);setNotice('');}}><RotateCcw size={16}/> Batal perubahan</button>}<button type="button" className="primary" disabled={busy||!ready||!dirty} onClick={()=>void save()}>{busy?'Memproses…':'Simpan Best Seller'}</button></div>
   </footer>
   </>}
   {error&&<div className="bestseller-feedback"><p role="alert" className="error">{error}</p>{!ready&&<button type="button" className="secondary" onClick={()=>setRetry(n=>n+1)}>Coba lagi</button>}</div>}
   {notice&&<p role="status" className="bestseller-notice"><Check size={17}/>{notice}</p>}
 </section>;
}
