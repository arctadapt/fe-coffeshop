import { useEffect, useRef } from 'react';
import { Check } from 'lucide-react';
import type { Receipt } from '../types';
import { money } from '../cart';
export function Sheet({receipt,close}:{receipt:Receipt;close:()=>void}) {const ref=useRef<HTMLDialogElement>(null);useEffect(()=>{ref.current?.showModal();},[]);return <dialog className="sheet" ref={ref} onCancel={event=>{event.preventDefault();close();}} aria-labelledby="receipt-title"><div className="confirmation-icon"><Check/></div><h2 id="receipt-title">Simulasi selesai</h2><p>Referensi {receipt.order_id}</p><strong className="price">{money(receipt.total)}</strong><p className="muted">Tidak ada pesanan nyata atau pembayaran yang diproses.</p><button className="primary" onClick={close}>Kembali ke menu</button></dialog>;}
