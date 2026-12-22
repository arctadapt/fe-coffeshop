import {useEffect,useRef,useState} from 'react';
import {Copy,Download,Printer,X} from 'lucide-react';
import {qrMatrix} from './tableQr';
import './table-qr.css';

export type TableQrTarget={label:string;url:string;demo?:boolean};
export default function TableQrDialog({target,close}:{target:TableQrTarget;close:()=>void}){
 const dialog=useRef<HTMLDialogElement>(null),canvas=useRef<HTMLCanvasElement>(null);
 const [image,setImage]=useState(''),[message,setMessage]=useState('');
 useEffect(()=>{const d=dialog.current;if(d&&!d.open)d.showModal();return()=>{if(d?.open)d.close();};},[]);
 useEffect(()=>{
  setImage('');setMessage('');
  try{const matrix=qrMatrix(target.url),c=canvas.current,ctx=c?.getContext('2d');if(!c||!ctx)throw new Error('Browser tidak mendukung QR.');
   const step=10,size=(matrix.length+8)*step;c.width=size;c.height=size;ctx.fillStyle='#fff';ctx.fillRect(0,0,size,size);ctx.fillStyle='#111';
   matrix.forEach((row,y)=>row.forEach((dark,x)=>{if(dark)ctx.fillRect((x+4)*step,(y+4)*step,step,step);}));
   setImage(c.toDataURL('image/png'));
  }catch(e){setMessage(e instanceof Error?e.message:'QR tidak dapat dibuat.');}
 },[target.url]);
 async function copy(){try{await navigator.clipboard.writeText(target.url);setMessage('Tautan disalin.');}catch{setMessage('Salin tautan secara manual dari kolom di bawah QR.');}}
 function download(){if(!image)return;const a=document.createElement('a');a.href=image;a.download=(target.demo?'demo-':'')+target.label.replace(/[^a-z0-9]+/gi,'-').toLowerCase()+'.png';a.click();}
 function print(){if(!image)return;const w=window.open('','_blank','width=600,height=700');if(!w){setMessage('Izinkan pop-up untuk mencetak QR.');return;}w.opener=null;
  const doc=w.document;doc.title='QR '+target.label;const body=doc.body;body.style.cssText='font-family:system-ui,sans-serif;text-align:center;padding:24px;color:#111;background:#fff;';
  const h=doc.createElement('h1');h.textContent=target.label;const p=doc.createElement('p');p.textContent=target.demo?'DEMO — bukan untuk meja operasional':'Scan untuk membuka menu · pembayaran QRIS';
  const img=doc.createElement('img');img.alt='QR menu';img.style.cssText='width:70mm;height:70mm;display:block;margin:16px auto;';img.onload=()=>{w.focus();w.print();};
  body.append(h,p,img);img.src=image;
 }
 return <dialog ref={dialog} className="table-qr-dialog" aria-labelledby="table-qr-title" onCancel={e=>{e.preventDefault();close();}}>
  <header><div><span className="pos-eyebrow">{target.demo?'QR PREVIEW · DEMO':'SELF-SERVICE ORDER'}</span><h2 id="table-qr-title">{target.label}</h2></div><button type="button" className="icon-button" aria-label="Tutup QR" onClick={close}><X/></button></header>
  <div className="table-qr-body"><p className="muted">{target.demo?'Scan untuk melihat menu contoh. Tidak ada pesanan atau pembayaran nyata.':'Scan QR meja untuk membuka menu pelanggan. QR ini bukan QRIS pembayaran.'}</p>
   <canvas ref={canvas} className="table-qr-canvas" aria-label={'Kode QR '+target.label} hidden={!image}/>
   <label>Tautan menu<input readOnly value={target.url} onFocus={e=>e.target.select()}/></label>
   <p className="muted" role="status">{message}</p>
   <div className="table-qr-actions"><button type="button" className="secondary" onClick={()=>void copy()}><Copy size={16}/> Salin</button><button type="button" className="secondary" disabled={!image} onClick={download}><Download size={16}/> PNG</button><button type="button" className="primary" disabled={!image} onClick={print}><Printer size={16}/> Cetak</button></div>
  </div>
 </dialog>;
}
