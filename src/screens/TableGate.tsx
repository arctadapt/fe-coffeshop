import type { ReactNode } from 'react';
import { Navigate, useParams, useLocation } from 'react-router';
import { Coffee } from 'lucide-react';
import { api, type VerifiedTable } from '../api';
import { useResource } from '../hooks';
import { State } from '../components/State';
import {demoScope} from '../demo-menu-session';
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
function InvalidTable({message,retry}:{message:string;retry?:()=>void}) {
  return <main className="app-shell table-entry"><Coffee/><h1>Pesan dari meja</h1><State message={message} retry={retry}/><p className="muted">Menu hanya dapat dibuka melalui QR meja yang valid.</p></main>;
}
export function TableLink() {
  const {token=''} = useParams();
  const scope=demoScope(useLocation().search);
  if (!UUID.test(token)) return <InvalidTable message="Kode meja tidak valid. Silakan scan QR yang tersedia di meja." />;
  return <Navigate to={'/menu?table='+encodeURIComponent(token)+(scope?'&demo='+scope:'')} replace/>;
}
export function TableGate({token,render}:{token:string;render:(table:VerifiedTable)=>ReactNode}) {
  const result = useResource(signal => {
    if (!UUID.test(token)) return Promise.reject(new Error('Kode meja tidak valid'));
    return api.table(token,signal);
  },token);
  if(result.loading) return <main className="app-shell table-entry"><Coffee/><State message="Memverifikasi meja…"/></main>;
  if(result.error || !result.data) return <InvalidTable message="Meja tidak dapat diverifikasi. Coba scan kembali atau hubungi petugas." retry={result.retry}/>;
  return render(result.data);
}
