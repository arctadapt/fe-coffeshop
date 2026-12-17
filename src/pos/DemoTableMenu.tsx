import {useParams} from 'react-router';
import {ProductImage} from '../components/ProductImage';
import {Price} from '../components/Price';
import {menu} from './demoCatalog';

export default function DemoTableMenu(){
 const {number=''}=useParams();
 if(!/^0[1-8]$/.test(number))return <main className="app-shell table-entry"><h1>QR demo tidak valid</h1><p>Gunakan QR dari Kelola meja pada POS demo.</p></main>;
 return <main className="app-shell"><aside className="table-context"><span>Preview menu pelanggan · DEMO</span><strong>Meja {number}</strong></aside><section className="screen"><header className="page-header"><h1>Menu kedai</h1></header><p className="muted">Preview saja. Tidak mengirim pesanan atau menerima pembayaran. Metode pembayaran yang direncanakan: QRIS.</p><div className="product-grid">{menu.map(p=><article key={p.id} className="product-card"><ProductImage src={p.image_path} alt={p.name}/><div><strong>{p.name}</strong><p><Price value={p.price}/></p></div></article>)}</div></section></main>;
}
