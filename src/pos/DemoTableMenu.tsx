import {Navigate,useParams} from 'react-router';
import {useResource} from '../hooks';
import {readMenuConfig} from '../config';
import {ProductImage} from '../components/ProductImage';
import {Price} from '../components/Price';
import {menu} from './demoCatalog';

const {base,merchant}=readMenuConfig(import.meta.env);
const menuBase=import.meta.env.VITE_MENU_PROXY === '1' && import.meta.env.VITE_CUSTOMER_SANDBOX_DIRECT_API !== '1' ?'/v1/menu':base+'/menu';
const UUID=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
async function resolveDemo(number:string,signal:AbortSignal){
 if(!/^0[1-8]$/.test(number)||!merchant)return null;
 const response=await fetch(menuBase+'/demo/tables/'+encodeURIComponent(number),{signal,cache:'no-store',headers:{'x-merchant-id':merchant}});
 if(!response.ok)return null;
 const token=(await response.json()).data?.token;
 return typeof token==='string'&&UUID.test(token)?token:null;
}
export default function DemoTableMenu(){
 const {number=''}=useParams();
 const table=useResource(signal=>resolveDemo(number,signal),number);
 if(table.loading)return <main className="app-shell table-entry"><p>Memeriksa meja sandbox…</p></main>;
 if(table.data)return <Navigate to={'/table/'+encodeURIComponent(table.data)} replace/>;
 if(!/^0[1-8]$/.test(number))return <main className="app-shell table-entry"><h1>QR demo tidak valid</h1><p>Gunakan QR dari Kelola meja pada POS demo.</p></main>;
 return <main className="app-shell"><aside className="table-context"><span>Preview menu pelanggan · DEMO</span><strong>Meja {number}</strong></aside><section className="screen"><header className="page-header"><h1>Menu kedai</h1></header><p className="muted">Preview saja. Tidak mengirim pesanan atau menerima pembayaran. Metode pembayaran yang direncanakan: QRIS.</p><div className="product-grid">{menu.map(p=><article key={p.id} className="product-card"><ProductImage src={p.image_path} alt={p.name}/><div><strong>{p.name}</strong><p><Price value={p.price}/></p></div></article>)}</div></section></main>;
}
