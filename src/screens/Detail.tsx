import { ArrowLeft, Heart } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { api } from '../api';
import { defaultOptions, groupOptions, unitPrice } from '../cart';
import { useResource } from '../hooks';
import type { Addon, Product } from '../types';
import { ProductImage } from '../components/ProductImage';
import { OptionGroup } from '../components/OptionGroup';
import { Price } from '../components/Price';
import { State } from '../components/State';
import { flyToCart } from '../motion/fly-to-cart';
export function Detail({id,initial,favorite,toggle,add,back}:{id:string;initial?:Product;favorite:boolean;toggle:(p:Product)=>void;add:(p:Product,options:Addon[])=>void;back:()=>void}) {
  const resource=useResource(signal=>api.detail(id,signal),id); const p=resource.data||initial; const [options,setOptions]=useState<Addon[]>(()=>initial?defaultOptions(initial):[]); const [busy,setBusy]=useState(false);
  useEffect(()=>{if(resource.data)setOptions(previous=>groupOptions(resource.data!.addons).map(([type,items])=>items.find(a=>a.id===previous.find(o=>o.type===type)?.id)||items[0]));},[resource.data]);
  const live=useRef(true); useEffect(()=>{live.current=true;return()=>{live.current=false;};},[]);
  const ready=!!resource.data&&!resource.loading&&!resource.error&&groupOptions(resource.data.addons).every(([type,items])=>items.some(a=>a.id===options.find(o=>o.type===type)?.id));
  async function addItem(){if(!p||busy||!ready)return;setBusy(true);await flyToCart(document.getElementById('detail-image')?.querySelector('img')||null,document.getElementById('cart-target'));if(live.current){add(p,options);back();}}
  return <main className="screen detail-screen"><header className="detail-header"><button className="icon-button" onClick={back} aria-label="Kembali ke menu"><ArrowLeft/></button><button className={`icon-button favorite ${favorite?'selected':''}`} disabled={!p} aria-label={favorite?'Hapus dari favorit':'Simpan ke favorit'} aria-pressed={favorite} onClick={()=>p&&toggle(p)}><Heart key={String(favorite)} fill={favorite?'currentColor':'none'}/></button></header>{!p?<State message={resource.loading?'Memuat produk…':resource.error||'Produk tidak tersedia'} retry={resource.error?resource.retry:undefined}/>:<div className="detail-content"><div className="detail-image" id="detail-image"><ProductImage key={p.image_path} src={p.image_path} alt={p.name} sharedId={p.id} eager/></div><div className="detail-info"><section className="detail-description enter-item"><h1>{p.name}</h1><Price value={p.price} animate={false}/>{p.desc&&<p className="muted">{p.desc}</p>}</section>{resource.error&&<State message={resource.error} retry={resource.retry}/>}<div className="options enter-item">{groupOptions(p.addons).map(([type,items])=><OptionGroup key={type} type={type} options={items} selected={options.find(o=>o.type===type)?.id||''} onSelect={option=>setOptions(old=>[...old.filter(o=>o.type!==type),option])}/>)}</div><footer className="detail-footer"><button className="primary" disabled={!ready||busy} onClick={()=>void addItem()}>{busy?'Menambahkan…':resource.loading?'Memuat opsi…':'Tambah ke keranjang'} <span aria-hidden="true">·</span> <Price value={unitPrice(p,options)}/></button></footer></div></div>}</main>;
}
