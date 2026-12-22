import {useEffect,useRef,useState} from 'react';
import {X} from 'lucide-react';
import type {Addon} from '../types';
import {groupOptions} from '../cart';
import {OptionGroup} from '../components/OptionGroup';
import {Price} from '../components/Price';
import {ProductImage} from '../components/ProductImage';
type Product={name:string;price:number;image_path:string|null;addons:Addon[]};
export default function ProductOptionsDialog({product,initial,quantity=1,close,confirm}:{product:Product;initial?:Addon[];quantity?:number;close:()=>void;confirm:(options:Addon[])=>void}){
 const ref=useRef<HTMLDialogElement>(null);
 const groups=groupOptions(product.addons.map(a=>({...a,price:Number(a.price)})));
 const [selected,setSelected]=useState<Addon[]>(()=>groups.map(([,items])=>items.find(a=>initial?.some(o=>o.id===a.id))||items.find(a=>/^(regular|normal|dairy milk)$/i.test(a.name))||items[0]));
 useEffect(()=>{const d=ref.current;if(d&&!d.open)d.showModal();return()=>{if(d?.open)d.close();};},[]);
 const price=(product.price+selected.reduce((n,a)=>n+Number(a.price),0))*quantity;
 const ready=groups.every(([type,items])=>items.some(a=>a.id===selected.find(o=>o.type===type)?.id));
 return <dialog ref={ref} className="pos-custom-dialog" aria-labelledby="pos-custom-title" onCancel={e=>{e.preventDefault();close();}} onClick={e=>{if(e.target===e.currentTarget){const r=e.currentTarget.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)close();}}}>
 <header className="pos-custom-header"><div><span className="pos-eyebrow">CUSTOMIZE ORDER</span><h2 id="pos-custom-title">{product.name}</h2></div><button type="button" className="icon-button" aria-label="Tutup opsi produk" onClick={close}><X/></button></header>
 <div className="pos-custom-body"><div className="pos-custom-product"><ProductImage src={product.image_path} alt={product.name}/><div><strong>{product.name}</strong><Price value={product.price} animate={false}/><span className="muted">Pilih opsi sesuai pesanan.</span></div></div>
 {groups.map(([type,items])=><OptionGroup key={type} type={type} options={items} selected={selected.find(o=>o.type===type)?.id||''} showPrice onSelect={a=>setSelected(old=>[...old.filter(o=>o.type!==type),a])}/>)}
 </div><footer className="pos-custom-footer"><div><span className="muted">Total {quantity>1?'· '+quantity+' item':''}</span><strong><Price value={price}/></strong></div><button className="primary" disabled={!ready} onClick={()=>confirm(selected)}>{initial?'Simpan opsi':'Tambah ke keranjang'}</button></footer></dialog>;
}
