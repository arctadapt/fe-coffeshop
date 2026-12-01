import { Check, Plus } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import type { Product } from '../types';
import { ProductImage } from './ProductImage';
import { Price } from './Price';
export function ProductCard({product,open,add}:{product:Product;open:()=>void;add:()=>void}) { const [added,setAdded]=useState(false); const timer=useRef<ReturnType<typeof setTimeout>|undefined>(undefined); useEffect(()=>()=>clearTimeout(timer.current),[]); function onAdd(){if(product.addons.length){open();return;}add();setAdded(true);clearTimeout(timer.current);timer.current=setTimeout(()=>setAdded(false),1200);}
return <article className="product-card enter-item"><button className="product-open" onClick={open} aria-label={`Detail ${product.name}`}><ProductImage key={product.image_path} src={product.image_path} alt={product.name} sharedId={product.id}/><span className="product-name">{product.name}</span></button><div className="product-footer"><Price value={product.price} animate={false}/><button className="add-button" onClick={onAdd} aria-label={product.addons.length?`Pilih opsi ${product.name}`:`Tambah ${product.name}`}><span key={String(added)} className="icon-swap">{added?<Check/>:<Plus/>}</span></button></div></article>; }
