// Isolated demo ledger. No production API or persistent storage.
export const methods=['Tunai','QRIS (simulasi)','Debit','Kredit','Transfer'] as const;
export type Method=typeof methods[number];
import type {Addon} from '../types.ts';
export type Item={id:string;name:string;price:number;qty:number;options?:Addon[]};
export const itemKey=(i:Item)=>JSON.stringify([i.id,...(i.options||[]).map(a=>a.id).sort()]);
export function mergeItem(items:Item[],item:Item):Item[]{const key=itemKey(item),old=items.find(i=>itemKey(i)===key);return old?items.map(i=>itemKey(i)===key?{...i,qty:Math.min(99,i.qty+item.qty)}:i):[...items,item];}
export type DemoChannel={id:string;method:Exclude<Method,'Tunai'>;provider:string;terminal:string};
export const demoChannels:DemoChannel[]=[
 ...(['BCA','Mandiri'] as const).flatMap((provider,i)=>(['QRIS (simulasi)','Debit','Kredit'] as const).map((method,j)=>({id:'edc-'+i+'-'+j,method,provider,terminal:'EDC 0'+(i+1)}))),
 {id:'transfer-bca',method:'Transfer',provider:'BCA',terminal:'Transfer 01'},
 {id:'transfer-mandiri',method:'Transfer',provider:'Mandiri',terminal:'Transfer 02'}
];
export type Payment={method:Method;amount:number;shift:number;channel?:DemoChannel};
export function channelTotals(bills:Bill[],shift:number){return demoChannels.map(channel=>({...channel,received:bills.flatMap(b=>b.payments).filter(p=>p.shift===shift&&p.channel?.id===channel.id).reduce((n,p)=>n+p.amount,0)}));}
export type Bill={id:string;table:string|null;items:Item[];payments:Payment[];revision:number;shift:number;mergedInto?:string;tableHistory?:Array<{from:string;to:string}>;mergeHistory?:Array<{orderId:string;table:string;start:number;count:number}>};
export const totalOf=(items:Item[])=>items.reduce((n,i)=>n+i.price*i.qty,0);
export const paidOf=(b:Bill)=>b.payments.reduce((n,p)=>n+p.amount,0);
export const remainingOf=(b:Bill)=>b.mergedInto?0:totalOf(b.items)-paidOf(b);
export const statusOf=(b:Bill)=>b.mergedInto?'Digabung':remainingOf(b)===0?'Lunas':paidOf(b)>0?'Bayar sebagian':'Belum bayar';
export function occupied(bills:Bill[],table:string){return bills.find(b=>b.table===table&&remainingOf(b)>0);}
export function occupyTable(inUse:string[],table:string|null):string[]{return table&&!inUse.includes(table)?[...inUse,table]:inUse;}
export function releaseTable(inUse:string[],bills:Bill[],table:string):string[]{if(occupied(bills,table))throw Error('Meja masih memiliki open bill.');return inUse.filter(t=>t!==table);}
export function moveBill(bills:Bill[],inUse:string[],id:string,destination:string,shift:number):Bill[]{const b=bills.find(o=>o.id===id);if(!b?.table||b.shift!==shift||remainingOf(b)<=0||destination===b.table||inUse.includes(destination)||occupied(bills,destination))throw Error('Meja tujuan harus tersedia dan bill masih aktif.');return bills.map(o=>o.id===id?{...o,table:destination,revision:o.revision+1,tableHistory:[...(o.tableHistory||[]),{from:b.table!,to:destination}]}:o);}
export function mergeBills(bills:Bill[],source:string,target:string,shift:number):Bill[]{const a=bills.find(b=>b.id===source),b=bills.find(b=>b.id===target);if(!a?.table||!b?.table||a.table===b.table||a.shift!==shift||b.shift!==shift||remainingOf(a)<=0||remainingOf(b)<=0)throw Error('Pilih dua open bill dine-in pada shift ini.');if(paidOf(a)>0&&paidOf(b)>0)throw Error('Kedua bill sudah menerima pembayaran; tidak dapat digabung.');const keep=paidOf(a)>0?a:b,drop=keep===a?b:a;return bills.map(o=>o.id===drop.id?{...o,mergedInto:keep.id,revision:o.revision+1}:o.id===keep.id?{...o,table:b.table,items:[...keep.items,...drop.items],revision:o.revision+1,mergeHistory:[...(keep.mergeHistory||[]),...(drop.mergeHistory||[]),{orderId:drop.id,table:drop.table!,start:keep.items.length,count:drop.items.length}]}:o);}
export function confirmBill(bills:Bill[],items:Item[],table:string|null,shift:number,editing?:string):Bill[]{
 if(!items.length||!Number.isSafeInteger(totalOf(items))||totalOf(items)<=0)throw Error('Keranjang tidak valid.');
 if(table&&occupied(bills,table)&&occupied(bills,table)?.id!==editing)throw Error('Meja memiliki open bill.');
 if(editing){const old=bills.find(b=>b.id===editing);if(!old||old.shift!==shift||remainingOf(old)<=0||old.table!==table)throw Error('Bill tidak dapat diubah.');
 return bills.map(b=>b.id===editing?{...b,items:[...b.items,...items.map(i=>({...i,options:i.options?.map(a=>({...a}))}))],revision:b.revision+1}:b);}
 return [...bills,{id:'DEMO-'+String(bills.length+1).padStart(3,'0'),table,items:items.map(i=>({...i,options:i.options?.map(a=>({...a}))})),payments:[],revision:1,shift}];
}
export function recordPayment(bills:Bill[],id:string,method:Method,amount:number,shift:number,channelId?:string):Bill[]{
 const channel=demoChannels.find(c=>c.id===channelId);if(method==='Tunai'?!!channelId:!channel||channel.method!==method)throw Error('Pilih terminal pembayaran yang sesuai.');
 const b=bills.find(x=>x.id===id);if(!b||b.shift!==shift||!methods.includes(method)||!Number.isSafeInteger(amount)||amount<=0||amount>remainingOf(b))throw Error('Nominal pembayaran tidak valid.');
 return bills.map(x=>x.id===id?{...x,payments:[...x.payments,{method,amount,shift,...(channel?{channel:{...channel}}:{})}]}:x);
}
export function expectedFor(bills:Bill[],shift:number,opening:number):Record<Method,number>{
 return Object.fromEntries(methods.map(m=>[m,bills.flatMap(b=>b.payments).filter(p=>p.shift===shift&&p.method===m).reduce((n,p)=>n+p.amount,0)+(m==='Tunai'?opening:0)])) as Record<Method,number>;
}
export function handover(bills:Bill[],from:number,to:number):Bill[]{
 if(to!==from+1)throw Error('Shift tujuan tidak valid.');
 return bills.map(b=>b.shift===from&&remainingOf(b)>0?{...b,shift:to}:b);
}
