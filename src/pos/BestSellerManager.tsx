import {useEffect,useState} from 'react';
import {Check,ChevronDown,ChevronUp,Star,LockKeyhole} from 'lucide-react';
import {api,merchant} from '../api';
import {readMenuConfig} from '../config';
import {Price} from '../components/Price';
import {ProductImage} from '../components/ProductImage';
import type {Product} from '../types';
import './best-seller-manager.css';

const {base}=readMenuConfig(import.meta.env);
const sandbox=import.meta.env.VITE_CUSTOMER_SANDBOX_DIRECT_API==='1';
const menuBase=import.meta.env.VITE_MENU_PROXY==='1'&&!sandbox?'/v1/menu':base+'/menu';

export default function BestSellerManager({token,back}:{token?:string;back?:()=>void}){
 const [products,setProducts]=useState<Product[]>([]),[selected,setSelected]=useState<string[]>([]);
 const [page,setPage]=useState(1),[more,setMore]=useState(false),[search,setSearch]=useState('');
 const [secret,setSecret]=useState(''),[busy,setBusy]=useState(false),[loading,setLoading]=useState(true),[notice,setNotice]=useState(''),[error,setError]=useState(''),[retry,setRetry]=useState(0),[ready,setReady]=useState(false);
 useEffect(()=>{let live=true;setLoading(true);setReady(false);setError('');
  Promise.all([api.products(1),api.bestSellers()]).then(([catalog,picks])=>{if(live){setProducts([...new Map([...picks,...catalog].map(p=>[p.id,p])).values()]);setSelected(picks.map(p=>p.id));setPage(1);setMore(catalog.length===50);setReady(true);}}).catch(e=>{if(live)setError(e instanceof Error?e.message:'Gagal memuat menu');}).finally(()=>{if(live)setLoading(false);});
  return()=>{live=false;};
 },[retry]);
 async function loadMore(){if(busy||!more)return;setBusy(true);setError('');try{const next=await api.products(page+1);setProducts(old=>[...new Map([...old,...next].map(p=>[p.id,p])).values()]);setPage(n=>n+1);setMore(next.length===50);}catch(e){setError(e instanceof Error?e.message:'Gagal memuat produk');}finally{setBusy(false);}}
 function toggle(id:string){setNotice('');setSelected(old=>old.includes(id)?old.filter(x=>x!==id):old.length<8?[...old,id]:old);}
 function move(i:number,delta:number){setSelected(old=>{const j=i+delta;if(j<0||j>=old.length)return old;const next=[...old];[next[i],next[j]]=[next[j],next[i]];return next;});setNotice('');}
 async function save(){
  if(busy||loading||!ready||!merchant||!(token||secret.trim()))return;
  setBusy(true);setError('');setNotice('');
  try{
   const res=await fetch(menuBase+'/best-sellers',{method:'PUT',headers:{'x-merchant-id':merchant,'Content-Type':'application/json',Authorization:'Bearer '+(token||secret.trim())},body:JSON.stringify({product_ids:selected}),cache:'no-store'});
   if(!res.ok)throw new Error(res.status===401||res.status===403?'Akses pengelola tidak valid.':res.status===429?'Terlalu banyak percobaan. Coba lagi nanti.':'Daftar belum berhasil disimpan.');
   setNotice('Best Seller berhasil disimpan. Perubahan muncul saat pelanggan membuka ulang menu.');setSecret('');
  }catch(e){setError(e instanceof Error?e.message:'Gagal menyimpan daftar.');}finally{setBusy(false);}
 }
 const visible=products.filter(p=>p.name.toLowerCase().includes(search.toLowerCase()));
 return <section className="pos-panel bestseller-manager"><div className="hosted-page-title"><div><span className="pos-eyebrow">CUSTOMER MENU</span><h2>Kelola Best Seller</h2><p className="muted">Pilih hingga 8 menu andalan, lalu atur urutannya. Pilihan berlaku untuk semua pelanggan.</p></div>{back&&<button className="secondary" onClick={back}>Kembali</button>}</div>
 {loading?<p role="status">Memuat katalog…</p>:<><div className="bestseller-selection"><h3><Star size={17}/> Pilihan kedai <small>{selected.length}/8</small></h3>{!selected.length&&<p className="muted">Belum ada produk pilihan.</p>}{selected.map((id,i)=>{const p=products.find(x=>x.id===id);return <div className="bestseller-order" key={id}><span>{i+1}.</span><strong>{p?.name||'Produk'}</strong><button className="icon-button" disabled={busy||i===0} aria-label={'Naikkan '+p?.name} onClick={()=>move(i,-1)}><ChevronUp size={17}/></button><button className="icon-button" disabled={busy||i===selected.length-1} aria-label={'Turunkan '+p?.name} onClick={()=>move(i,1)}><ChevronDown size={17}/></button><button className="secondary" disabled={busy} onClick={()=>toggle(id)}>Hapus</button></div>;})}</div>
 <label>Cari produk<input type="search" value={search} onChange={e=>setSearch(e.target.value)} placeholder="Nama menu"/></label>
 <div className="bestseller-catalog">{visible.map(p=><button type="button" className={'bestseller-product'+(selected.includes(p.id)?' selected':'')} key={p.id} disabled={busy||(!selected.includes(p.id)&&selected.length>=8)} aria-pressed={selected.includes(p.id)} onClick={()=>toggle(p.id)}><ProductImage src={p.image_path} alt={p.name}/><div><strong>{p.name}</strong><Price value={p.price} animate={false}/></div><span className="bestseller-check">{selected.includes(p.id)?<Check size={16}/>:<Star size={16}/>}</span></button>)}</div>
 {more&&<button className="secondary" disabled={busy} onClick={()=>void loadMore()}>Muat produk lain</button>}
 <div className="bestseller-save">{!token&&<label><span><LockKeyhole size={16}/> Kode pengelola sandbox</span><input type="password" autoComplete="off" value={secret} onChange={e=>setSecret(e.target.value)} placeholder="Kode pengelola dari Vercel"/><small className="muted">Kode hanya dikirim saat menyimpan. Tidak disimpan pada browser.</small></label>}<button className="primary" disabled={busy||loading||!ready||!(token||secret.trim())} onClick={()=>void save()}>{busy?'Memproses…':'Simpan Best Seller'}</button></div></>}
 {error&&<><p role="alert" className="error">{error}</p>{!products.length&&<button className="secondary" onClick={()=>setRetry(n=>n+1)}>Coba lagi</button>}</>}{notice&&<p role="status" className="bestseller-notice">{notice}</p>}
 </section>;
}
