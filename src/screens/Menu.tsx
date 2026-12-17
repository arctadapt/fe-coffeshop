import { useState } from 'react';
import { Star } from 'lucide-react';
import type { Category, Product } from '../types';
import { ProductCard } from '../components/ProductCard';
import { Skeleton, State } from '../components/State';

type MenuProps = {
  bestSellers: Product[];
  products: Product[];
  categories: Category[];
  loading: boolean;
  error: string;
  retry: () => void;
  open: (product: Product) => void;
  add: (product: Product) => void;
  more: () => void;
  hasMore: boolean;
  moreBusy: boolean;
  moreError: string;
};

export function Menu({bestSellers,products,categories,loading,error,retry,open,add,more,hasMore,moreBusy,moreError}: MenuProps) {
  const [category,setCategory] = useState('all');
  const visible = products.filter(p => category === 'all' || p.category_id === category);
  const showBest = category === 'all' && bestSellers.length > 0;
  const featuredIds = new Set(bestSellers.map(p => p.id));
  const regular = showBest ? visible.filter(p => !featuredIds.has(p.id)) : visible;
  const card = (p: Product) => <ProductCard key={p.id} product={p} open={()=>open(p)} add={()=>add(p)}/>;

  return <main className="screen menu-screen">
    <header className="page-header customer-menu-heading enter-item">
      <h1>Mau pesan apa<br/>hari ini?</h1>
    </header>
    <div className="category-list" aria-label="Kategori menu">
      {[{id:'all',name:'Semua'},...categories].map(item=><button key={item.id} className={`chip ${category===item.id?'selected':''}`} aria-pressed={category===item.id} onClick={()=>setCategory(item.id)}>{item.name}</button>)}
    </div>
    {loading ? <Skeleton/> : error ? <State message={error} retry={retry}/> : <>
      {showBest && <section className="customer-best-sellers" aria-labelledby="best-seller-title">
        <header className="best-seller-heading">
          <div>
            <h2 id="best-seller-title"><Star size={19} aria-hidden="true"/> Best Seller</h2>
            <p className="muted">Menu andalan pilihan kedai</p>
          </div>
        </header>
        <div className="best-seller-track" role="region" aria-label="Daftar produk Best Seller" tabIndex={0}>
          {bestSellers.map(card)}
        </div>
      </section>}
      {showBest && regular.length>0 && <h2 className="customer-all-menu-heading">Menu lainnya</h2>}
      <div className="product-grid" key={category}>{regular.map(card)}</div>
      {!visible.length && !showBest && <State message={hasMore?'Belum ada produk kategori ini di halaman yang dimuat':'Belum ada produk di kategori ini'}/>}
      {hasMore && <button className="secondary load-more" disabled={moreBusy} onClick={more}>{moreBusy?'Memuat…':'Muat produk lain'}</button>}
      {moreError && <State message={moreError} retry={more}/>}
    </>}
  </main>;
}
