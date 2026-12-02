// Fixed portfolio fixtures. Never import the operational POS API, auth or gateway.
export const demoMethods=['Tunai','QRIS (simulasi)','Debit','Kredit','Transfer'] as const;
export const demoOrders=[
 {id:'DEMO-001',customer:'Pelanggan A',type:'Dine-in',status:'Lunas (contoh)',items:[{name:'Cafe Latte',qty:2,price:25000},{name:'Extra Shot',qty:2,price:5000}],received:60000},
 {id:'DEMO-002',customer:'Pelanggan B',type:'Takeaway',status:'Handover (contoh)',items:[{name:'Americano',qty:2,price:20000},{name:'Butter Croissant',qty:2,price:30000}],received:40000},
 {id:'DEMO-003',customer:'Pelanggan C',type:'Dine-in',status:'Menunggu (contoh)',items:[{name:'Matcha Latte',qty:1,price:35000}],received:0}
] as const;
export const demoShifts=[
 {id:'DEMO-S1',label:'Shift pagi',opening:200000,received:[400000,450000,0,0,0],refunds:[10000,0,0,0,0],cashIn:50000,cashOut:20000,actual:[615000,450000,0,0,0]},
 {id:'DEMO-S2',label:'Shift sore',opening:200000,received:[300000,350000,200000,0,0],refunds:[0,0,0,0,0],cashIn:0,cashOut:0,actual:[505000,350000,200000,0,0]}
] as const;
export const idr=(value:number)=>new Intl.NumberFormat('id-ID',{style:'currency',currency:'IDR',maximumFractionDigits:0}).format(value);
export const orderTotal=(order:typeof demoOrders[number])=>order.items.reduce((sum,item)=>sum+item.qty*item.price,0);
export const shiftReport=(s:typeof demoShifts[number])=>{
 const net=s.received.map((n,i)=>n-s.refunds[i]);
 const expected=net.map((n,i)=>i===0?n+s.opening+s.cashIn-s.cashOut:n);
 const differences=s.actual.map((n,i)=>n-expected[i]);
 return {net,expected,differences,revenue:net.reduce((a,b)=>a+b,0)};
};
export const dailyReport=()=>{
 const reports=demoShifts.map(shiftReport);
 return {revenue:reports.reduce((a,r)=>a+r.revenue,0),opening:demoShifts.reduce((a,s)=>a+s.opening,0),refunds:demoShifts.reduce((a,s)=>a+s.refunds.reduce<number>((sum,n)=>sum+n,0),0),absoluteDifference:reports.reduce((a,r)=>a+r.differences.reduce((sum,n)=>sum+Math.abs(n),0),0),byMethod:demoMethods.map((_,i)=>reports.reduce((sum,r)=>sum+r.net[i],0))};
};
