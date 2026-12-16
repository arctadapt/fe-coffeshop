// Isolated demo ledger. No production API or persistent storage.
export const methods=['Tunai','QRIS (simulasi)','Debit','Kredit','Transfer'] as const;
export type Method=typeof methods[number];
import type {Addon} from '../types.ts';
export type Item={id:string;name:string;price:number;qty:number;options?:Addon[]};
export const itemKey=(i:Item)=>JSON.stringify([i.id,...(i.options||[]).map(a=>a.id).sort()]);
export function mergeItem(items:Item[],item:Item):Item[]{const key=itemKey(item),old=items.find(i=>itemKey(i)===key);return old?items.map(i=>itemKey(i)===key?{...i,qty:Math.min(99,i.qty+item.qty)}:i):[...items,item];}
export type Payment={method:Method;amount:number;shift:number};
export type Bill={id:string;table:string|null;items:Item[];payments:Payment[];revision:number;shift:number};
export const totalOf=(items:Item[])=>items.reduce((n,i)=>n+i.price*i.qty,0);
export const paidOf=(b:Bill)=>b.payments.reduce((n,p)=>n+p.amount,0);
export const remainingOf=(b:Bill)=>totalOf(b.items)-paidOf(b);
export const statusOf=(b:Bill)=>remainingOf(b)===0?'Lunas':paidOf(b)>0?'Bayar sebagian':'Belum bayar';
export function occupied(bills:Bill[],table:string){return bills.find(b=>b.table===table&&remainingOf(b)>0);}
export function occupyTable(inUse:string[],table:string|null):string[]{return table&&!inUse.includes(table)?[...inUse,table]:inUse;}
export function releaseTable(inUse:string[],bills:Bill[],table:string):string[]{if(occupied(bills,table))throw Error('Meja masih memiliki open bill.');return inUse.filter(t=>t!==table);}
export function confirmBill(bills:Bill[],items:Item[],table:string|null,shift:number,editing?:string):Bill[]{
 if(!items.length||!Number.isSafeInteger(totalOf(items))||totalOf(items)<=0)throw Error('Keranjang tidak valid.');
 if(table&&occupied(bills,table)&&occupied(bills,table)?.id!==editing)throw Error('Meja memiliki open bill.');
 if(editing){const old=bills.find(b=>b.id===editing);if(!old||old.shift!==shift||remainingOf(old)<=0||old.table!==table)throw Error('Bill tidak dapat diubah.');
 return bills.map(b=>b.id===editing?{...b,items:[...b.items,...items.map(i=>({...i,options:i.options?.map(a=>({...a}))}))],revision:b.revision+1}:b);}
 return [...bills,{id:'DEMO-'+String(bills.length+1).padStart(3,'0'),table,items:items.map(i=>({...i,options:i.options?.map(a=>({...a}))})),payments:[],revision:1,shift}];
}
export function recordPayment(bills:Bill[],id:string,method:Method,amount:number,shift:number):Bill[]{
 const b=bills.find(x=>x.id===id);if(!b||b.shift!==shift||!methods.includes(method)||!Number.isSafeInteger(amount)||amount<=0||amount>remainingOf(b))throw Error('Nominal pembayaran tidak valid.');
 return bills.map(x=>x.id===id?{...x,payments:[...x.payments,{method,amount,shift}]}:x);
}
export function expectedFor(bills:Bill[],shift:number,opening:number):Record<Method,number>{
 return Object.fromEntries(methods.map(m=>[m,bills.flatMap(b=>b.payments).filter(p=>p.shift===shift&&p.method===m).reduce((n,p)=>n+p.amount,0)+(m==='Tunai'?opening:0)])) as Record<Method,number>;
}
export function handover(bills:Bill[],from:number,to:number):Bill[]{
 if(to!==from+1)throw Error('Shift tujuan tidak valid.');
 return bills.map(b=>b.shift===from&&remainingOf(b)>0?{...b,shift:to}:b);
}
