import { Minus, Plus } from 'lucide-react';
import { MAX_QTY } from '../cart';
export function Stepper({qty,name,change}:{qty:number;name:string;change:(delta:-1|1)=>void}){return <div className="stepper"><button onClick={()=>change(-1)} aria-label={`Kurangi ${name}`}><Minus/></button><span key={qty} className="qty" aria-live="polite">{qty}</span><button disabled={qty>=MAX_QTY} onClick={()=>change(1)} aria-label={`Tambah ${name}`}><Plus/></button></div>;}
