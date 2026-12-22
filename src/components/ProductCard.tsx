import { Check, Plus } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import type { Product } from '../types';
import { ProductImage } from './ProductImage';
import { Price } from './Price';
import { flyToCart } from '../motion/fly-to-cart';
export function ProductCard({product,open,add}:{product:Product;open:()=>void;add:()=>void}) { const [added,setAdded]=useState(false); const timer=useRef<ReturnType<typeof setTimeout>|undefined>(undefined); useEffect(()=>()=>clearTimeout(timer.current),[]); function onAdd(){if(product.addons.length){open();return;}add();setAdded(true);clearTimeout(timer.current);timer.current=setTimeout(()=>setAdded(false),1200);}
return <article className="product-card enter-item"><button className="product-open" onClick={open} aria-label={`Detail ${product.name}`}><ProductImage key={product.image_path} src={product.image_path} alt={product.name} sharedId={product.id}/><span className="product-name">{product.name}</span></button><div className="product-footer"><Price value={product.price} animate={false}/><button className="add-button" onClick={onAdd} aria-label={product.addons.length?`Pilih opsi ${product.name}`:`Tambah ${product.name}`}><span key={String(added)} className="icon-swap">{added?<Check/>:<Plus/>}</span></button></div></article>; }

/** Same customer card styling, with a single accessible quick-add action for cashiers. */
export function QuickProductCard({product,disabled=false,quantity=0,customize=false,add,target}:{product:{id:string;name:string;price:number;image_path:string|null;category:string};disabled?:boolean;quantity?:number;customize?:boolean;add:()=>void;target:()=>HTMLElement|null}){
 const [added,setAdded]=useState(false);
 const timer=useRef<ReturnType<typeof setTimeout>|undefined>(undefined);
 const image=useRef<HTMLDivElement>(null);
 useEffect(()=>()=>clearTimeout(timer.current),[]);
 function onAdd(){
  if(disabled)return;
  add();if(customize)return;setAdded(true);clearTimeout(timer.current);timer.current=setTimeout(()=>setAdded(false),850);
  void flyToCart(image.current?.querySelector('img')??null,target());
 }
 return <button type="button" className="product-card pos-quick-card enter-item" aria-label={'Tambah '+product.name+' dari katalog'} disabled={disabled} onClick={onAdd}>
  <div className="pos-card-media" ref={image}><ProductImage key={product.image_path} src={product.image_path} alt={product.name}/>{quantity>0&&<span className="pos-card-count" aria-hidden="true">{quantity}</span>}</div>
  <span className="product-name">{product.name}</span><small className="pos-card-category">{product.category}{customize?' · Customizable':''}</small>
  <span className="product-footer"><Price value={product.price} animate={false}/><span className="add-button" aria-hidden="true"><span key={String(added)} className="icon-swap">{added?<Check/>:<Plus/>}</span></span></span>
 </button>;
}
