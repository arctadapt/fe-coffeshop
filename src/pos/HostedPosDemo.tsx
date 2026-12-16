import {useRef,useState,type FormEvent} from 'react';
import {Coffee,ArrowLeft,LayoutGrid,ShoppingBag,Wallet,Receipt,ShieldCheck} from 'lucide-react';
import {idr} from './demoFixtures';
import {QuickProductCard} from '../components/ProductCard';
import {Price} from '../components/Price';
import {demoPhotos} from '../demo-photos';
import './pos.css';
import './orders.css';
import './demo.css';
import './hosted-demo.css';

const menu=[
 {id:'latte',name:'Cafe Latte',category:'Coffee',price:25000,image_path:demoPhotos['caffe-latte'].url},
 {id:'americano',name:'Americano',category:'Coffee',price:20000,image_path:demoPhotos['americano'].url},
 {id:'cappuccino',name:'Cappuccino',category:'Coffee',price:28000,image_path:demoPhotos['cappuccino'].url},
 {id:'matcha',name:'Matcha Latte',category:'Non coffee',price:35000,image_path:demoPhotos['matcha-latte'].url},
 {id:'chocolate',name:'Chocolate',category:'Non coffee',price:30000,image_path:demoPhotos['chocolate'].url},
 {id:'croissant',name:'Butter Croissant',category:'Food',price:30000,image_path:null},
] as const;
const tables=Array.from({length:8},(_,i)=>'Meja '+String(i+1).padStart(2,'0'));
const methods=['Tunai','QRIS (simulasi)','Debit','Kredit','Transfer'] as const;
type Method=typeof methods[number];
type Item={id:string;name:string;price:number;qty:number};
type Order={id:string;table:string|null;items:Item[];total:number;method:Method;status:'paid'};
type Counts=Record<Method,string>;
const empty=()=>Object.fromEntries(methods.map(m=>[m,''])) as Counts;
const validAmount=(s:string)=>/^\d{1,9}$/.test(s);
export default function HostedPosDemo(){
 const [stage,setStage]=useState<'open'|'orders'|'closing'|'review'|'closed'>('open');
 const [openingInput,setOpeningInput]=useState('200000'),[opening,setOpening]=useState(0);
 const [type,setType]=useState<'dine_in'|'takeaway'>('dine_in'),[table,setTable]=useState<string|null>(null);
 const [cart,setCart]=useState<Item[]>([]),[orders,setOrders]=useState<Order[]>([]),[method,setMethod]=useState<Method>('Tunai');
 const cartTarget=useRef<HTMLDivElement>(null);
 const [category,setCategory]=useState('Semua');
 const [search,setSearch]=useState(''),[actual,setActual]=useState<Counts>(empty),[reason,setReason]=useState('');
 const [receipt,setReceipt]=useState<Order|null>(null),[doc,setDoc]=useState<'receipt'|'kitchen'>('receipt');
 const ready=type==='takeaway'||!!table;
 const visible=menu.filter(p=>(category==='Semua'||p.category===category)&&(p.name+' '+p.category).toLowerCase().includes(search.toLowerCase()));
 const total=cart.reduce((sum,item)=>sum+item.price*item.qty,0);
 const revenue=orders.reduce((sum,o)=>sum+o.total,0);
 const expected=Object.fromEntries(methods.map(m=>[m,orders.filter(o=>o.method===m).reduce((s,o)=>s+o.total,0)+(m==='Tunai'?opening:0)])) as Record<Method,number>;
 const discrepancy=methods.some(m=>Number(actual[m])!==expected[m]);
 function open(e:FormEvent){e.preventDefault();if(!validAmount(openingInput))return;setOpening(Number(openingInput));setStage('orders');}
 function add(p:typeof menu[number]){if(!ready||stage!=='orders')return;setCart(old=>old.some(i=>i.id===p.id)?old.map(i=>i.id===p.id?{...i,qty:Math.min(99,i.qty+1)}:i):[...old,{...p,qty:1}]);setReceipt(null);}
 function quantity(id:string,delta:number){setCart(old=>old.map(i=>i.id===id?{...i,qty:Math.min(99,i.qty+delta)}:i).filter(i=>i.qty>0));}
 function chooseType(next:typeof type){if(next!==type){setType(next);setTable(null);}}
 function pay(){if(!ready||!total||stage!=='orders')return;const order:Order={id:'DEMO-'+String(orders.length+1).padStart(3,'0'),table:type==='dine_in'?table:null,items:cart,total,method,status:'paid'};setOrders(old=>[...old,order]);setReceipt(order);setDoc('receipt');setCart([]);setTable(null);}
 function reset(){setStage('open');setOpeningInput('200000');setOpening(0);setType('dine_in');setTable(null);setCart([]);setOrders([]);setReceipt(null);setMethod('Tunai');setSearch('');setCategory('Semua');setActual(empty());setReason('');}
 function declare(e:FormEvent){e.preventDefault();if(methods.every(m=>validAmount(actual[m])))setStage('review');}
 return <main className="pos-shell hosted-pos">
 <header className="pos-header"><div className="pos-brand"><Coffee/><div><strong>Coffee Shop POS</strong><span>WORKSPACE KASIR</span></div></div><span className="pos-status">DEMO · BUKAN TRANSAKSI NYATA</span></header>
 <div className="pos-body"><aside className="pos-sidebar"><div className="pos-eyebrow">KASIR / SIMULASI</div><h1>Operasional kedai</h1><dl><dt>Status shift</dt><dd>{stage==='open'?'Belum dibuka':stage==='closed'?'Ditutup (demo)':'Aktif (demo)'}</dd><dt>Pesanan lunas</dt><dd>{orders.length}</dd></dl><a className="secondary" href="/welcome"><ArrowLeft size={16}/> Menu pelanggan</a><a className="secondary" href="/demo"><Receipt size={16}/> Laporan contoh</a><button type="button" className="secondary" disabled={stage!=='closed'&&stage!=='open'} onClick={reset}>Reset simulasi</button></aside>
 <section className="pos-main"><div className="demo-banner"><ShieldCheck size={22}/><div><strong>Simulasi POS kasir</strong><p>Data fiktif hanya berada di halaman ini. Tidak ada login asli, penyimpanan database, pembayaran, atau perintah printer. POS operasional belum diaktifkan di hosting.</p></div></div>
 {stage==='open'&&<section className="pos-panel"><h2>Simulasi POS kasir</h2><p className="muted">Masukkan modal awal contoh untuk memulai shift demo.</p><form onSubmit={open}><label>Modal awal tunai (Rp)<input required inputMode="numeric" pattern="[0-9]{1,9}" value={openingInput} onChange={e=>setOpeningInput(e.target.value)}/></label><button className="primary" disabled={!validAmount(openingInput)}>Buka shift demo</button></form></section>}
 {stage==='orders'&&<>
 <section className="pos-panel pos-table-picker"><div className="pos-table-picker-heading"><div><h2>1. Pilih meja</h2><p className="muted">Tentukan jenis pesanan sebelum menambahkan menu.</p></div><strong aria-live="polite">{type==='takeaway'?'Takeaway':table||'Belum memilih meja'}</strong></div><div className="pos-actions">{(['dine_in','takeaway'] as const).map(t=><button key={t} className={type===t?'primary':'secondary'} aria-pressed={type===t} onClick={()=>chooseType(t)}>{t==='dine_in'?'Dine-in':'Takeaway'}</button>)}</div>{type==='dine_in'&&<div className="pos-table-options" role="group" aria-label="Pilih meja demo">{tables.map(t=><button key={t} className="pos-table-option" aria-pressed={table===t} onClick={()=>setTable(t)}><LayoutGrid size={18}/><strong>{t}</strong><small>{table===t?'Dipilih':'Pilih meja'}</small></button>)}</div>}</section>
 <div className="pos-order-grid"><section className="pos-panel pos-catalog-panel"><div className="pos-catalog-heading"><span className="pos-eyebrow">02 / MENU KEDAI</span><h2>2. Katalog menu</h2><p className="muted">Pilih minuman dan makanan favorit pelanggan.</p></div>{!ready&&<p className="muted">Pilih meja sebelum menambahkan menu.</p>}<label>Cari menu<input value={search} onChange={e=>setSearch(e.target.value)} placeholder="Cari kopi, makanan…"/></label><div className="category-list pos-categories" aria-label="Kategori menu POS">{['Semua',...new Set(menu.map(p=>p.category))].map(c=><button key={c} className={'chip'+(category===c?' selected':'')} aria-pressed={category===c} onClick={()=>setCategory(c)}>{c}</button>)}</div><div className="product-grid pos-catalog-grid" key={category}>{visible.map(p=><QuickProductCard key={p.id} product={p} disabled={!ready||(cart.find(i=>i.id===p.id)?.qty||0)>=99} quantity={cart.find(i=>i.id===p.id)?.qty||0} add={()=>add(p)} target={()=>cartTarget.current}/>)}</div>{!visible.length&&<p className="muted">Tidak ada menu yang cocok.</p>}</section>
 <section className="pos-panel pos-cart-panel"><div className="pos-cart-heading" ref={cartTarget}><h2>3. Keranjang</h2><span className="pos-cart-indicator"><ShoppingBag size={18}/><span key={cart.reduce((n,i)=>n+i.qty,0)}>{cart.reduce((n,i)=>n+i.qty,0)}</span></span></div>{!cart.length&&<p className="muted">Belum ada item.</p>}{cart.map(i=><div className="pos-line pos-cart-line" key={i.id}><div className="pos-line-head"><strong>{i.name}</strong><span>{idr(i.price*i.qty)}</span></div><div className="pos-qty"><button className="secondary" aria-label={'Kurangi '+i.name} onClick={()=>quantity(i.id,-1)}>−</button><span>{i.qty}</span><button className="secondary" disabled={!ready||i.qty===99} aria-label={'Tambah '+i.name} onClick={()=>quantity(i.id,1)}>+</button></div></div>)}<div className="pos-metric"><span>Total contoh</span><strong><Price value={total}/></strong></div><label>Metode pembayaran simulasi<select value={method} onChange={e=>setMethod(e.target.value as Method)}>{methods.map(m=><option key={m}>{m}</option>)}</select></label><button className="primary" disabled={!ready||!total} onClick={pay}>Selesaikan pembayaran demo</button></section></div>
 {receipt&&<section className="pos-panel"><h2><Receipt size={20}/> Pesanan demo tersimpan</h2><div className="pos-actions"><button className={doc==='receipt'?'primary':'secondary'} onClick={()=>setDoc('receipt')}>Struk demo</button><button className={doc==='kitchen'?'primary':'secondary'} onClick={()=>setDoc('kitchen')}>Kitchen ticket demo</button></div><div className="demo-paper" aria-label="Dokumen demo"><strong>{doc==='receipt'?'STRUK DEMO':'KITCHEN TICKET DEMO'}</strong><small>BUKAN TRANSAKSI NYATA</small><div>{receipt.id} · {receipt.table||'Takeaway'}</div>{receipt.items.map(i=><div key={i.id} className="demo-row"><span>{i.qty} × {i.name}</span>{doc==='receipt'&&<strong>{idr(i.price*i.qty)}</strong>}</div>)}{doc==='receipt'&&<><div className="demo-row"><strong>Total</strong><strong>{idr(receipt.total)}</strong></div><small>{receipt.method}</small></>}</div></section>}
 <section className="pos-panel"><h2><Wallet size={20}/> Shift demo</h2><div className="demo-metrics"><div className="pos-metric"><span>Modal awal</span><strong>{idr(opening)}</strong></div><div className="pos-metric"><span>Jumlah transaksi demo</span><strong>{orders.length}</strong></div></div>{orders.map(o=><button key={o.id} className="pos-product" onClick={()=>{setReceipt(o);setDoc('receipt');}}><span><strong>{o.id} · {o.table||'Takeaway'}</strong><small>{o.method}</small></span><strong>{idr(o.total)}</strong></button>)}<button className="secondary" disabled={cart.length>0} onClick={()=>{setActual(empty());setReason('');setStage('closing');}}>Tutup shift demo</button>{cart.length>0&&<p className="muted">Selesaikan atau kosongkan keranjang sebelum menutup shift.</p>}</section>
 </>}
 {stage==='closing'&&<section className="pos-panel"><h2>Deklarasi closing demo</h2><p className="muted">Masukkan nominal aktual contoh tanpa melihat nilai expected terlebih dahulu.</p><form onSubmit={declare}><div className="pos-fields">{methods.map(m=><label key={m}>{m} · aktual (Rp)<input required inputMode="numeric" pattern="[0-9]{1,9}" value={actual[m]} onChange={e=>setActual(old=>({...old,[m]:e.target.value}))}/></label>)}</div><button className="primary" disabled={!methods.every(m=>validAmount(actual[m]))}>Simpan deklarasi demo</button><button type="button" className="secondary" onClick={()=>setStage('orders')}>Kembali</button></form></section>}
 {(stage==='review'||stage==='closed')&&<section className="pos-panel"><h2>{stage==='closed'?'Shift demo selesai':'Rekonsiliasi demo'}</h2><div className="pos-table-wrap"><table className="pos-table"><thead><tr><th>Metode</th><th>Expected</th><th>Aktual</th><th>Selisih</th></tr></thead><tbody>{methods.map(m=><tr key={m}><th>{m}</th><td>{idr(expected[m])}</td><td>{idr(Number(actual[m]))}</td><td>{idr(Number(actual[m])-expected[m])}</td></tr>)}</tbody></table></div><div className="pos-metric"><span>Penerimaan demo (di luar modal)</span><strong>{idr(revenue)}</strong></div>{stage==='review'?<>{discrepancy&&<label>Alasan selisih<input required maxLength={500} value={reason} onChange={e=>setReason(e.target.value)}/></label>}<button className="primary" disabled={discrepancy&&!reason.trim()} onClick={()=>setStage('closed')}>Konfirmasi closing demo</button></>:<button className="primary" onClick={reset}>Mulai simulasi baru</button>}</section>}
 </section></div></main>;
}
