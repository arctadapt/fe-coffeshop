import {Navigate,useParams} from 'react-router';
import {Coffee,RefreshCw} from 'lucide-react';
import {useResource} from '../hooks';
import {readMenuConfig} from '../config';

const {base,merchant}=readMenuConfig(import.meta.env);
const menuBase=import.meta.env.VITE_MENU_PROXY==='1'&&import.meta.env.VITE_CUSTOMER_SANDBOX_DIRECT_API!=='1'?'/v1/menu':base+'/menu';
const UUID=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
async function resolveDemo(number:string,signal:AbortSignal){
 if(!/^0[1-8]$/.test(number)||!merchant)throw new Error('Kode meja tidak valid.');
 const response=await fetch(menuBase+'/demo/tables/'+encodeURIComponent(number),{signal,cache:'no-store',headers:{'x-merchant-id':merchant}});
 if(!response.ok)throw new Error('Meja sandbox belum dapat dibuka. Coba lagi atau hubungi petugas.');
 const token=(await response.json()).data?.token;
 if(typeof token!=='string'||!UUID.test(token))throw new Error('Kode meja belum tersedia.');
 return token;
}
export default function DemoTableMenu(){
 const {number=''}=useParams();
 const table=useResource(signal=>resolveDemo(number,signal),number);
 if(table.data)return <Navigate to={'/table/'+encodeURIComponent(table.data)} replace/>;
 return <main className="app-shell table-entry customer-entry"><Coffee size={34}/><h1>{table.loading?'Menyiapkan menu…':'Menu belum tersedia'}</h1><p className="muted">{table.loading?'Memverifikasi QR meja '+number:table.error||'Silakan scan ulang QR meja.'}</p>{!table.loading&&<button type="button" className="primary" onClick={table.retry}><RefreshCw size={18}/> Coba lagi</button>}</main>;
}
