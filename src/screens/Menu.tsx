import { useState } from 'react';
import { Coffee, ArrowUpRight } from 'lucide-react';
import { merchant, shopName } from '../api';
import { demoMerchant } from '../demo-photos';
import type { Category, Product } from '../types';
import { ProductCard } from '../components/ProductCard';
import { Skeleton,State } from '../components/State';
export function Menu({products,categories,home,loading,error,retry,open,add,more,hasMore,moreBusy,moreError}:{products:Product[];categories:Category[];home:()=>void;loading:boolean;error:string;retry:()=>void;open:(p:Product)=>void;add:(p:Product)=>void;more:()=>void;hasMore:boolean;moreBusy:boolean;moreError:string}) {
  const [category,setCategory]=useState('all');const visible=products.filter(p=>category==='all'||p.category_id===category);
  return <main className="screen menu-screen"><header className="page-header enter-item"><button className="menu-brand" onClick={home}><Coffee/><span>{shopName}</span><ArrowUpRight/></button><h1>Mau pesan apa<br/>hari ini?</h1></header><div className="category-list" aria-label="Kategori menu">{[{id:'all',name:'Semua'},...categories].map(item=><button key={item.id} className={`chip ${category===item.id?'selected':''}`} aria-pressed={category===item.id} onClick={()=>setCategory(item.id)}>{item.name}</button>)}</div>{loading?<Skeleton/>:error?<State message={error} retry={retry}/>:<><div className="product-grid" key={category}>{visible.map(p=><ProductCard key={p.id} product={p} open={()=>open(p)} add={()=>add(p)}/>)}</div>{!visible.length&&<State message={hasMore?'Belum ada produk kategori ini di halaman yang dimuat':'Belum ada produk di kategori ini'}/>} {hasMore&&<button className="secondary load-more" disabled={moreBusy} onClick={more}>{moreBusy?'Memuat…':'Muat produk lain'}</button>}{moreError&&<State message={moreError} retry={more}/>}</>}{merchant===demoMerchant&&<p className="menu-photo-credit"><a href="/photo-credits.html" target="_blank" rel="noopener noreferrer">Foto ilustrasi menu · Kredit foto</a></p>}</main>;
}
