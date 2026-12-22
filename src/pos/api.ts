// POS Foundation 01D — disposable local QA only; never share customer-order credentials.
export const methods = ['cash','qris','debit','credit','transfer'] as const;
export type Method = typeof methods[number];
export type Amounts = Record<Method, number>;
export type Reasons = Partial<Record<Method,string>>;
export type Merchant = {id:string; merchant_name:string};
export type KitchenStaff={user_id:string;username:string;active:boolean;updated_at:string};
export type Profile = {id:string; userName:string; role:string; merchant:Merchant[]};
export type Terminal = {id:string; label:string; terminal_credential:string};
export type Shift = {id:string; status:'active'|'closing'|'needs_review'; opening_cash:number|string; business_date:string; opened_at:string};
export type ClosingChannel={key:string;method:Exclude<Method,'cash'>;provider:string;terminal_label:string};
export type ChannelComparison=ClosingChannel&{expected:number;actual:number;difference:number;missing_reason:boolean;reason:string};
export type Comparison = {mode:'simulation'|'manual_qa'; revision:number; actual:Amounts; expected:Amounts; differences:Amounts; missingReasons:Method[];channels?:ChannelComparison[];actual_source?:'manual_all'|'cash_count_ledger_noncash';channel_ledger?:Array<ClosingChannel&{expected:number}>;noncash_settlement_verified?:boolean};
export type RecoveryCandidate = {id:string;status:Shift['status'];business_date:string;opened_at:string;terminal_label:string};
export type ClosedShift = {id:string; status:'closed'|'force_closed'|'needs_review'; closing_snapshot?:Comparison};
export type HandoverItem={id:string;order_id:string;source_shift_id:string;business_date:string;queued_revision:number;queued_at:string;customer_name:string;order_type:'dine_in'|'takeaway';total:string;paid:string};
export type ClosingOrder={id:string;customer_name:string;order_type:'dine_in'|'takeaway';revision:number;total:string;paid:string;gateway_unresolved:boolean};
export type HandoverPreview={shift_id:string;page:number;limit:number;orders:ClosingOrder[];pending_count:number;blocked_order_count:number;unresolved_gateway_count:number;open_print_count:number;requires_handover:boolean;can_queue:boolean};
export type DailyTotals={shift_count:number;received:Amounts;refunded:Amounts;net:Amounts;net_revenue:number;opening_cash:number;cash_in:number;cash_out:number;drawer_expected:Amounts;drawer_actual:Amounts;differences:Amounts;absolute_differences:Amounts;discrepancy_shift_count:number};
export type DailyReport={business_date:string;mode:'qa_consolidation';total:DailyTotals;by_mode:Record<'simulation'|'manual_qa',DailyTotals>;shifts:Array<{id:string;status:'closed'|'force_closed';revision:number;mode:'simulation'|'manual_qa';closed_at:string;received:Amounts;refunded:Amounts;differences:Amounts;reasons:Reasons}>};
export type DailySnapshot={id:string;business_date:string;finalized_by:string;reason:string;finalized_at:string;snapshot:DailyReport;review_after_closing?:{unresolved_gateway_count:number}};
export type DailyPreview={business_date:string;status:'open'|'closing';counts:Record<string,number>;blockers:string[];summary:DailyReport|null;can_initiate:boolean;can_finalize:boolean;closing_shift_id:string|null}|{business_date:string;status:'closed';closing:DailySnapshot};
export type Session = {token:string; merchant?:Merchant; terminal?:Terminal};
const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const local=(h:string)=>['localhost','127.0.0.1','[::1]'].includes(h);
const base=import.meta.env.VITE_API_URL?.replace(/\/$/,'') || 'http://localhost:3001/v1';
export function posEnabled() {
  try {const url=new URL(base);return import.meta.env.VITE_POS_QA_ENABLED==='1' && local(window.location.hostname) && local(url.hostname) && ['http:','https:'].includes(url.protocol) && url.pathname==='/v1' && !url.username && !url.password && !url.search && !url.hash;} catch {return false;}
}
export function qrisEnabled(){return posEnabled()&&import.meta.env.VITE_POS_QRIS_SANDBOX_ENABLED==='1';}
export class PosError extends Error {
  constructor(public status:number){super(({400:'Permintaan tidak valid.',401:'Sesi, PIN, atau kredensial terminal tidak valid.',403:'Akses tidak diizinkan.',404:'Data atau layanan POS tidak tersedia.',409:'Status berubah atau operasi bertentangan. Periksa kembali.',422:'Periksa kembali data yang diisi.',429:'Terlalu banyak percobaan. Coba lagi nanti.'} as Record<number,string>)[status] || 'Layanan POS tidak tersedia.');}
}
async function request<T>(path:string,method='GET',session?:Session,body?:unknown):Promise<T>{
  if(!posEnabled())throw new Error('POS hanya tersedia di lingkungan QA lokal.');
  const headers:Record<string,string>={Accept:'application/json'};
  if(body!==undefined)headers['Content-Type']='application/json';
  if(session){headers.Authorization='Bearer '+session.token;if(session.merchant)headers['x-merchant-id']=session.merchant.id;if(session.terminal){headers['x-pos-terminal-id']=session.terminal.id;headers['x-pos-terminal-credential']=session.terminal.terminal_credential;}}
  let res:Response;
  try {res=await fetch(base+path,{method,headers,body:body===undefined?undefined:JSON.stringify(body),cache:'no-store',credentials:'omit',redirect:'error'});} catch {throw new Error('Koneksi terputus. Periksa status sebelum mengulangi operasi.');}
  if(!res.ok)throw new PosError(res.status);
  const envelope=await res.json();if(!envelope||!('data' in envelope))throw new Error('Respons POS tidak valid.');
  return envelope.data as T;
}
const key='coffee-shop:pos-qa:session:v1';
export function loadSession():Session|null{
  if(!posEnabled())return null;
  try{const raw=sessionStorage.getItem(key);if(!raw)return null;const s=JSON.parse(raw) as Session;if(typeof s.token!=='string'||!s.token)return null;if(s.merchant&&!uuid.test(s.merchant.id))return null;if(s.terminal&&(!s.merchant||!uuid.test(s.terminal.id)||!/^[a-f0-9]{64}$/.test(s.terminal.terminal_credential)))return null;return s;}catch{return null;}
}
export function saveSession(s:Session|null){
  if(!posEnabled())return;
  if(s)sessionStorage.setItem(key,JSON.stringify(s));else sessionStorage.removeItem(key);
}
export function posProductImage(path?:string|null):string|null{if(!path)return null;try{const url=new URL(path,new URL(base).origin);return ['http:','https:'].includes(url.protocol)?url.href:null;}catch{return null;}}
export type PosProduct={id:string;name:string;price:number;desc?:string;image_path?:string|null;category:{id:string;name:string};addons:Array<{id:string;name:string;price:number;type:string}>};
export type OrderItem={id:string;qty:number;addons:Array<{id:string;qty:number}>};
export type PosTable={id:string;label:string;qr_token?:string;occupied?:boolean;open_bill?:boolean;occupancy_revision?:number};
export type OrderBody={customer_name:string;order_type:'dine_in'|'takeaway';table_id?:string;products:OrderItem[]};
import type {Ticket,KitchenStatus} from './kitchenModel';
export type PosOrder={id:string;shift_id:string;status:'pending'|'cancelled'|'paid'|'voided';revision:number;payment_received?:number;gateway_unresolved?:boolean;kitchen_confirmed?:boolean;customer_name:string;order_type:OrderBody['order_type'];snapshot:{table?:PosTable;table_history?:unknown[];merge_history?:unknown[];merged_into?:string;products:Array<Omit<OrderItem,'addons'>&{name:string;price:number;subtotal:number;addons:Array<{id:string;name:string;qty:number;price:number;subtotal:number}>}>;subtotal:number;total_tax:number;total:number};created_at:string};
export type PaymentChannel={id:string;method:Exclude<Method,'cash'>;provider:string;terminal_label:string;active:boolean};
export type ShiftReviewEntry={id:string;order_id:string;method:Method;channel_snapshot:Omit<PaymentChannel,'active'>|null;mode:string;reference:string|null;created_at:string;kind:'payment'|'refund';amount:string;customer_name:string;bill_status:PosOrder['status'];table_info:{label:string}|null};
export type ShiftPaymentReview={shift_id:string;page:number;limit:number;summary:{bill_count:number;entry_count:number;received:string;refunded:string;net:string};channels:Array<ChannelReportRow&{payment_count:number}>;entries:ShiftReviewEntry[];open_bill_count:number;unresolved_gateway_count:number;synthetic_entry_count:number;legacy_transaction_count:number;noncash_settlement_verified:boolean};
export type ChannelReportRow={method:Method;channel_id:string|null;channel_snapshot:Omit<PaymentChannel,'active'>|null;mode:string;received:string;refunded:string;net:string};
export type ManualPayment={id:string;order_id:string;shift_id:string;method:Method;mode:'manual_qa'|'gateway_sandbox';amount:number|string;tendered:number|string;change_amount:number|string;reference:string|null;order_revision:number;created_at:string;channel_id?:string|null;channel_snapshot?:Omit<PaymentChannel,'active'>|null};
export type PaymentSummary={order:PosOrder;payments:ManualPayment[];total:number;paid:number;refunded?:number;net_paid?:number;remaining:number;mode:'manual_qa';gateway_unresolved?:boolean;gateway_attempt?:{id:string;status:QrisStatus}|null};
export type QrisStatus='creating'|'unknown'|'pending'|'failed'|'review'|'settled'|'released';
export type GatewayEvidence={last_verified_at?:string|null;last_remote_status?:string|null;review_reason?:string|null};
export type QrisAttempt=GatewayEvidence&{late_settlement_eligible?:boolean;id:string;order_id:string;amount:number;status:QrisStatus;qr_url:string|null;payment_id:string|null;released_at?:string|null;mode:'gateway_sandbox'};
export type QrisCandidate=GatewayEvidence&{id:string;order_id:string;shift_id:string;status:QrisStatus;amount:string|number;created_at:string;released_at?:string|null;shift_status:string;customer_name:string};
export type QrisRequest={idempotency_id:string;revision:number};
export type PaymentRequest={idempotency_id:string;revision:number;method:Method;mode:'manual_qa';confirmed:true;tendered:number;reference?:string;channel_id?:string};
export type VoidCandidate={id:string;customer_name:string;order_type:OrderBody['order_type'];status:PosOrder['status'];revision:number;shift_id:string;total:string;table_info:{label:string}|null};
export type VoidProduct=PosOrder['snapshot']['products'][number]&{line_index:number;kitchen_status:string|null};
export type VoidResult={operation_id:string;order_id:string;status:PosOrder['status'];revision:number;previous_total:number;total:number;paid:number;refund_amount?:number;net_paid?:number;remaining:number;removed:VoidProduct[];kitchen_changes:Array<{ticket_id:string;status:string;revision:number}>};
export type VoidRefundPayment={id:string;method:Method;mode:'manual_qa'|'gateway_sandbox';amount:number;reference:string|null;channel_snapshot?:Omit<PaymentChannel,'active'>|null};
export type VoidDetail={refund_payments?:VoidRefundPayment[];cash_refund_eligible:boolean;taxes:Array<{name:string;percentage:number}>;order:{id:string;revision:number;status:PosOrder['status'];customer_name:string;total:number;table:{label:string}|null;products:VoidProduct[]};paid:number;blocked:boolean;history:Array<{id:string;kind:'line'|'cancel';order_revision:number;reason:string;result:VoidResult;created_at:string}>};
export type VoidRequest={idempotency_id:string;kind:'line'|'cancel';revision:number;line_index?:number;quantity?:number;refund_cash?:number;refund_entries?:Array<{payment_id:string;amount:number;reference?:string}>;kitchen_correction?:boolean;reason:string;confirmed:true};
export type RefundShift={id:string;business_date:string;terminal_label:string};
export type RefundCandidate={id:string;customer_name:string;order_type:OrderBody['order_type'];status:PosOrder['status'];revision:number;shift_id:string;total:string;business_date:string;terminal_label:string};
export type ReturnProduct=PosOrder['snapshot']['products'][number]&{line_index:number;returnable_qty:number};
export type ReturnItem={line_index:number;quantity:number;disposition:'discarded'|'quality_review'};
export type RefundSummary={return_eligible?:boolean;return_products?:ReturnProduct[];return_taxes?:Array<{name:string;percentage:number}>;product_returns?:Array<ReturnItem&{operation_id:string;product_snapshot:ReturnProduct;shift_id:string;created_at:string}>;order:{id:string;shift_id:string;status:PosOrder['status'];revision:number;customer_name:string;total:number};payments:Array<{id:string;method:Method;amount:number;reference:string|null;refunded:number;refundable:number;mode?:'manual_qa'|'gateway_sandbox';payment_shift_id?:string}>;refunds:Array<{id:string;payment_id:string;method:Method;amount:number|string;operation_id:string;kind:'refund'|'void';reason:string;refund_shift_id?:string}>;paid:number;refunded:number;refundable:number;mode:'manual_qa'};
export type RefundRequest={return_items?:ReturnItem[];refund_shift_id?:string;idempotency_id:string;kind:'refund'|'void';revision:number;reason:string;mode:'manual_qa';confirmed:true;entries:Array<{payment_id:string;amount:number;reference?:string}>};
export type PrintKind='paid_receipt'|'kitchen_ticket';
export type PrintStatus='started'|'confirmed'|'failed'|'unknown';
export type PrintLine={name:string;qty:number;price?:number;subtotal?:number;addons:Array<{name:string;qty:number;price?:number;subtotal?:number}>};
export type PrintSnapshot={order_id:string;order_revision:number;customer_name:string;order_type:OrderBody['order_type'];table?:PosTable;paid_at:string;merchant_name:string;mode:'qa';products:PrintLine[];subtotal?:number;total_tax?:number;total?:number;item_void_refund_total?:number;payments?:Array<{method:Method;mode:'manual_qa'|'gateway_sandbox';amount:number;tendered:number;change_amount:number}>};
export type PrintJob={id:string;order_id:string;shift_id:string;kind:PrintKind;order_revision:number;created_at:string;printable:boolean;customer_name?:string;last_status?:PrintStatus|null;attempt_no?:number|null};
export type PrintDocument=PrintJob&{snapshot:PrintSnapshot};
export type PrintAttempt={id:string;job_id:string;attempt_no:number;status:PrintStatus;reason:string|null;result_note:string|null;created_at:string;completed_at:string|null};
export type PrintDetail={job:PrintDocument;attempts:PrintAttempt[]};
export type PrintClaim={job:PrintDocument;attempt:PrintAttempt;created:boolean};
export type OrderQuote={snapshot:PosOrder['snapshot'];quote_hash:string};
export const posApi={
  login:(userName:string,password:string)=>request<{token:string}>('/auth/login','POST',undefined,{userName,password}),
  profile:(s:Session)=>request<Profile>('/auth/me','GET',s),
  logout:(s:Session)=>request<unknown>('/auth/logout','DELETE',s),
  register:(s:Session,label:string)=>request<Terminal>('/pos/terminals','POST',s,{label}),
  terminals:(s:Session)=>request<Array<{id:string;label:string;active:boolean}>>('/pos/terminals','GET',s),
  current:(s:Session)=>request<Shift>('/pos/shifts/current','GET',s),
  open:(s:Session,pin:string,opening_cash:number)=>request<Shift>('/pos/shifts/open','POST',s,{pin,opening_cash}),
  movement:(s:Session,body:{idempotency_id:string;direction:'in'|'out';amount:number;reason:string})=>request<{id:string}>('/pos/cash-movements','POST',s,body),
  closingChannels:(s:Session,id?:string)=>request<{channels:ClosingChannel[]}>(id?'/pos/shifts/'+encodeURIComponent(id)+'/closing-channels':'/pos/shifts/closing/channels','GET',s),
  shiftPaymentReview:(s:Session,page=1)=>request<ShiftPaymentReview>('/pos/shifts/payment-review?page='+page+'&limit=25','GET',s),
  beginCash:(s:Session,actual_cash:number)=>request<Comparison>('/pos/shifts/closing','POST',s,{actual_cash}),
  reviseCash:(s:Session,actual_cash:number,reason:string)=>request<Comparison>('/pos/shifts/closing/revise','POST',s,{actual_cash,reason}),
  begin:(s:Session,actual:Amounts,actual_channels?:Record<string,number>)=>request<Comparison>('/pos/shifts/closing','POST',s,{actual,actual_channels}),
  detail:(s:Session)=>request<Comparison>('/pos/shifts/closing','GET',s),
  revise:(s:Session,actual:Amounts,reason:string,actual_channels?:Record<string,number>)=>request<Comparison>('/pos/shifts/closing/revise','POST',s,{actual,reason,actual_channels}),
  close:(s:Session,pin:string,revision:number,reasons:Reasons,channel_reasons?:Record<string,string>)=>request<ClosedShift>('/pos/shifts/close','POST',s,{pin,revision,reasons,channel_reasons}),
  setCashierPin:(s:Session,userId:string,pin:string)=>request<unknown>('/pos/cashiers/'+encodeURIComponent(userId)+'/pin','PUT',s,{pin}),
  setManagerPin:(s:Session,pin:string,password:string)=>request<unknown>('/pos/manager/pin','PUT',s,{pin,password}),
  cashierAccess:(s:Session)=>request<{role:'cashier'}>('/pos/cashier/access','GET',s),
  verifyCashierTerminal:(s:Session)=>request<{id:string;label:string}>('/pos/cashier/terminal','GET',s),
  accessPolicy:(s:Session)=>request<{staff_cashier_required:boolean}>('/pos/access-policy','GET',s),
  changeAccessPolicy:(s:Session,staff_cashier_required:boolean,manager_pin:string)=>request<{staff_cashier_required:boolean}>('/pos/access-policy','PUT',s,{staff_cashier_required,manager_pin,confirmed:true}),
  kitchenAccess:(s:Session)=>request<{role:'barista';permissions:string[]}>('/pos/kitchen/access','GET',s),
  kitchenStaff:(s:Session,page=1)=>request<{staff:KitchenStaff[];page:number;limit:number}>('/pos/kitchen/staff?page='+page+'&limit=20','GET',s),
  changeKitchenStaff:(s:Session,id:string,active:boolean)=>request<{user_id:string;active:boolean}>('/pos/kitchen/staff/'+encodeURIComponent(id),'PUT',s,{active}),
  kitchenAcknowledge:(s:Session,id:string,revision:number)=>request<Ticket>('/pos/kitchen/tickets/'+encodeURIComponent(id)+'/acknowledge-correction','POST',s,{revision}),
  kitchenTickets:(s:Session,page=1)=>request<{tickets:Ticket[];page:number;limit:number;overdue_count:number}>('/pos/kitchen/tickets?page='+page+'&limit=30','GET',s),
  kitchenAdvance:(s:Session,id:string,revision:number,status:KitchenStatus)=>request<Ticket>('/pos/kitchen/tickets/'+encodeURIComponent(id)+'/status','POST',s,{revision,status}),
  kitchenConfirm:(s:Session,id:string,revision:number)=>request<{created:boolean;ticket_id?:string}>('/pos/orders/'+encodeURIComponent(id)+'/kitchen/confirm','POST',s,{revision}),
  moveTable:(s:Session,id:string,revision:number,table_id:string,table_revision:number)=>request<PosOrder>('/pos/orders/'+encodeURIComponent(id)+'/move-table','POST',s,{revision,table_id,table_revision}),
  mergeTable:(s:Session,id:string,revision:number,target_order_id:string,target_revision:number)=>request<{order:PosOrder;absorbed_order_id:string}>('/pos/orders/'+encodeURIComponent(id)+'/merge-table','POST',s,{revision,target_order_id,target_revision}),
  releaseTable:(s:Session,id:string,revision:number)=>request<PosTable>('/pos/tables/'+encodeURIComponent(id)+'/release','POST',s,{revision}),
  tables:(s:Session,page=1)=>request<{tables:PosTable[];page:number;limit:number}>('/pos/tables?page='+page+'&limit=50','GET',s),
  catalog:(s:Session,page=1)=>request<{products:PosProduct[];page:number;limit:number}>('/pos/catalog?page='+page+'&limit=30','GET',s),
  orders:(s:Session,page=1)=>request<{orders:PosOrder[];page:number;limit:number}>('/pos/orders?page='+page+'&limit=20','GET',s),
  order:(s:Session,id:string)=>request<PosOrder>('/pos/orders/'+encodeURIComponent(id),'GET',s),
  quoteOrder:(s:Session,body:OrderBody)=>request<OrderQuote>('/pos/orders/quote','POST',s,body),
  createOrder:(s:Session,body:OrderBody,idempotency_id:string,quote_hash:string)=>request<PosOrder>('/pos/orders','POST',s,{...body,idempotency_id,quote_hash}),
  appendQuote:(s:Session,id:string,products:OrderItem[],revision:number)=>request<OrderQuote>('/pos/orders/'+encodeURIComponent(id)+'/append/quote','POST',s,{products,revision}),
  appendItems:(s:Session,id:string,products:OrderItem[],revision:number,quote_hash:string)=>request<PosOrder>('/pos/orders/'+encodeURIComponent(id)+'/append','POST',s,{products,revision,quote_hash}),
  editOrder:(s:Session,id:string,body:OrderBody,revision:number,quote_hash:string)=>request<PosOrder>('/pos/orders/'+encodeURIComponent(id),'PUT',s,{...body,revision,quote_hash}),
  cancelOrder:(s:Session,id:string,revision:number,reason:string)=>request<PosOrder>('/pos/orders/'+encodeURIComponent(id)+'/cancel','POST',s,{revision,reason}),
  paymentChannels:(s:Session,page=1)=>request<{channels:PaymentChannel[];page:number;limit:number}>('/pos/payment-channels?page='+page+'&limit=50','GET',s),
  createPaymentChannel:(s:Session,body:Pick<PaymentChannel,'method'|'provider'|'terminal_label'>)=>request<PaymentChannel>('/pos/payment-channels','POST',s,body),
  disablePaymentChannel:(s:Session,id:string)=>request<PaymentChannel>('/pos/payment-channels/'+encodeURIComponent(id)+'/disable','POST',s),
  closedChannelReport:(s:Session,id:string)=>request<{shift_id:string;channels:ChannelReportRow[]}>('/pos/shifts/'+encodeURIComponent(id)+'/payment-channels','GET',s),
  paymentSummary:(s:Session,id:string)=>request<PaymentSummary>('/pos/orders/'+encodeURIComponent(id)+'/payments','GET',s),
  recordPayment:(s:Session,id:string,body:PaymentRequest)=>request<PaymentSummary>('/pos/orders/'+encodeURIComponent(id)+'/payments','POST',s,body),
  qrisAttempts:(s:Session,id:string)=>request<QrisAttempt[]>('/pos/orders/'+encodeURIComponent(id)+'/qris','GET',s),
  createQris:(s:Session,id:string,body:QrisRequest)=>request<QrisAttempt>('/pos/orders/'+encodeURIComponent(id)+'/qris','POST',s,body),
  reconcileQris:(s:Session,id:string,attemptId:string)=>request<QrisAttempt>('/pos/orders/'+encodeURIComponent(id)+'/qris/'+encodeURIComponent(attemptId)+'/reconcile','POST',s),
  gatewayCandidates:(s:Session,page=1)=>request<{attempts:QrisCandidate[];page:number;limit:number}>('/pos/gateway/qris/reconciliation?page='+page+'&limit=20','GET',s),
  gatewayCheck:(s:Session,id:string)=>request<QrisAttempt>('/pos/gateway/qris/'+encodeURIComponent(id)+'/check','POST',s),
  gatewayRelease:(s:Session,id:string,reason:string,manager_pin:string)=>request<QrisAttempt>('/pos/gateway/qris/'+encodeURIComponent(id)+'/release','POST',s,{reason,manager_pin,confirmed:true}),
  gatewayAcceptLate:(s:Session,id:string,reason:string,manager_pin:string)=>request<QrisAttempt>('/pos/gateway/qris/'+encodeURIComponent(id)+'/accept-late-settlement','POST',s,{reason,manager_pin,confirmed:true}),
  voidCandidates:(s:Session,page=1)=>request<{orders:VoidCandidate[];page:number;limit:number}>('/pos/void-candidates?page='+page+'&limit=20','GET',s),
  voidDetail:(s:Session,id:string)=>request<VoidDetail>('/pos/orders/'+encodeURIComponent(id)+'/voids','GET',s),
  recordVoid:(s:Session,id:string,body:VoidRequest,manager_pin:string)=>request<VoidResult>('/pos/orders/'+encodeURIComponent(id)+'/voids','POST',s,{...body,manager_pin}),
  refundShifts:(s:Session,page=1)=>request<{shifts:RefundShift[];page:number;limit:number}>('/pos/refund-shifts?page='+page+'&limit=20','GET',s),
  refundCandidates:(s:Session,page=1,target?:string)=>request<{orders:RefundCandidate[];page:number;limit:number}>('/pos/refund-candidates?page='+page+'&limit=20'+(target?'&refund_shift_id='+encodeURIComponent(target):''),'GET',s),
  refundDetail:(s:Session,id:string,target?:string,operation?:string)=>request<RefundSummary>('/pos/orders/'+encodeURIComponent(id)+'/refunds'+(target?'?refund_shift_id='+encodeURIComponent(target)+(operation?'&operation_id='+encodeURIComponent(operation):''):''),'GET',s),
  refund:(s:Session,id:string,body:RefundRequest,manager_pin:string)=>request<RefundSummary>('/pos/orders/'+encodeURIComponent(id)+'/refunds','POST',s,{...body,manager_pin}),
  printJobs:(s:Session,page=1)=>request<{jobs:PrintJob[];page:number;limit:number}>('/pos/print-jobs?page='+page+'&limit=20','GET',s),
  printDetail:(s:Session,id:string)=>request<PrintDetail>('/pos/print-jobs/'+encodeURIComponent(id),'GET',s),
  claimPrint:(s:Session,id:string,body:{idempotency_id:string;reason?:string})=>request<PrintClaim>('/pos/print-jobs/'+encodeURIComponent(id)+'/attempts','POST',s,body),
  finishPrint:(s:Session,id:string,attempt:string,body:{status:Exclude<PrintStatus,'started'>;note?:string})=>request<PrintAttempt>('/pos/print-jobs/'+encodeURIComponent(id)+'/attempts/'+encodeURIComponent(attempt)+'/result','POST',s,body),
  handovers:(s:Session,page=1)=>request<{orders:HandoverItem[];page:number;limit:number}>('/pos/handovers?page='+page+'&limit=20','GET',s),
  handoverPreview:(s:Session,page=1)=>request<HandoverPreview>('/pos/handovers/closing-preview?page='+page+'&limit=20','GET',s),
  dailyPreview:(s:Session,date:string)=>request<DailyPreview>('/pos/daily-closings/'+encodeURIComponent(date)+'/preview','GET',s),
  dailySnapshot:(s:Session,date:string)=>request<DailySnapshot>('/pos/daily-closings/'+encodeURIComponent(date),'GET',s),
  recoveryCandidates:(s:Session)=>request<RecoveryCandidate[]>('/pos/shifts/recovery-candidates','GET',s),
  snapshot:(s:Session,id:string)=>request<ClosedShift>('/pos/shifts/'+encodeURIComponent(id)+'/closing-snapshot','GET',s),
  recover:(s:Session,id:string,body:{manager_pin:string;reason:string;actual?:Amounts;reasons?:Reasons;actual_channels?:Record<string,number>;channel_reasons?:Record<string,string>})=>request<ClosedShift>('/pos/shifts/'+encodeURIComponent(id)+'/recover','POST',s,body),
};
export function money(raw:string,signed=false):number {
  if(!(signed?/^-?\d+$/:/^\d+$/).test(raw))throw new Error('Nominal wajib diisi dengan angka rupiah bulat (0 jika memang nihil).');
  const amount=Number(raw);
  if(!Number.isSafeInteger(amount)||amount>2147483647||amount<(signed?-2147483647:0))throw new Error('Nominal tidak valid.');
  return amount;
}
export function actualAmounts(values:Record<Method,string>):Amounts {return Object.fromEntries(methods.map(m=>[m,money(values[m],m!=='cash')])) as Amounts;}
export const rupiah=(amount:number|string)=>new Intl.NumberFormat('id-ID',{style:'currency',currency:'IDR',maximumFractionDigits:0}).format(Number(amount));
