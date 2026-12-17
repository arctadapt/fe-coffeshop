import { useEffect, useReducer, useState } from 'react';
import { BrowserRouter, Navigate, Route, Routes, useLocation, useNavigate, useParams } from 'react-router';
import { api, type VerifiedTable } from './api';
import { TableGate, TableLink } from './screens/TableGate';
import { cartReducer } from './cart';
import { loadCart, read, write } from './storage';
import { useResource } from './hooks';
import { transition } from './motion/view-transition';
import type { Addon, Product } from './types';
import { TabBar } from './components/TabBar';
import { ProductCard } from './components/ProductCard';
import { State } from './components/State';
import { Menu } from './screens/Menu';
import { Detail } from './screens/Detail';
import { Cart } from './screens/Cart';
import { Onboarding } from './screens/Onboarding';
import PosWorkspace from './pos/PosWorkspace';
import PortfolioDemo from './pos/PortfolioDemo';
import HostedPosDemo from './pos/HostedPosDemo';
import DemoTableMenu from './pos/DemoTableMenu';
function DetailRoute(props:Omit<Parameters<typeof Detail>[0],'id'|'initial'|'favorite'|'toggle'>&{products:Product[];favorites:string[];toggle:(p:Product)=>void}) { const {id=''}=useParams();const location=useLocation();const initial=props.products.find(p=>p.id===id)||(location.state as {product?:Product}|null)?.product;return <Detail key={id} id={id} initial={initial?.id===id?initial:undefined} favorite={props.favorites.includes(id)} toggle={props.toggle} add={props.add} back={props.back}/>; }
function Workspace({token,table}:{token:string;table:VerifiedTable}){
  const location=useLocation(), navigate=useNavigate();const path=location.pathname;
  const tableSearch='?table='+encodeURIComponent(token);
  const cartKey='cart:table:'+token;
  const [cart,dispatch]=useReducer(cartReducer,cartKey,loadCart);const [favorites,setFavorites]=useState<string[]>(()=>{const raw=read<unknown>('favorites',[]);return Array.isArray(raw)?raw.filter((id):id is string=>typeof id==='string'):[];});
  const catalog=useResource(async signal=>{const [products,categories]=await Promise.all([api.products(1,signal),api.categories(signal)]);return {products,categories};},'menu');
  const [extra,setExtra]=useState<Product[]>([]),[page,setPage]=useState(1),[hasMore,setHasMore]=useState(false),[moreBusy,setMoreBusy]=useState(false),[moreError,setMoreError]=useState('');
  useEffect(()=>{setExtra([]);setPage(1);setHasMore((catalog.data?.products.length||0)===50);setMoreError('');},[catalog.data]);
  useEffect(()=>{write(cartKey,cart);},[cart,cartKey]);useEffect(()=>{write('favorites',favorites);},[favorites]);
  const products=Array.from(new Map([...(catalog.data?.products||[]),...extra].map(p=>[p.id,p])).values());
  async function more(){if(moreBusy||!hasMore)return;setMoreBusy(true);setMoreError('');try{const next=await api.products(page+1);setExtra(old=>[...old,...next]);setPage(n=>n+1);setHasMore(next.length===50);}catch(e){setMoreError(e instanceof Error?e.message:'Gagal memuat produk');}finally{setMoreBusy(false);}}
  function go(next:string,product?:Product){if(path===next)return;transition(()=>{navigate(next+tableSearch,{state:product?{product}:undefined});window.scrollTo(0,0);});}
  function open(p:Product){go(`/product/${encodeURIComponent(p.id)}`,p);}
  function add(p:Product,options:Addon[]=[]){dispatch({type:'add',product:p,options});}
  function toggle(p:Product){setFavorites(old=>old.includes(p.id)?old.filter(id=>id!==p.id):[...old,p.id]);}
  return <div className={`app-shell ${path.startsWith('/product/')?'detail-shell':''}`}>{<aside className="table-context" aria-label="Meja terverifikasi"><span>Pesan dari meja</span><strong>{table.label}</strong></aside>}<Routes><Route path="/menu" element={<Menu products={products} categories={catalog.data?.categories||[]} home={()=>go('/menu')} loading={catalog.loading} error={catalog.error} retry={catalog.retry} open={open} add={add} more={()=>void more()} hasMore={hasMore} moreBusy={moreBusy} moreError={moreError}/>}/><Route path="/product/:id" element={<DetailRoute products={products} favorites={favorites} toggle={toggle} add={add} back={()=>go('/menu')}/>}/><Route path="/cart" element={<Cart tableLabel={table.label} lines={cart} quantity={(key,delta)=>dispatch({type:'quantity',key,delta})} clear={()=>dispatch({type:'clear'})} back={()=>go('/menu')}/>}/><Route path="/favorites" element={<main className="screen"><header className="page-header"><h1>Favorit</h1></header>{catalog.loading?<State message="Memuat menu…"/>:catalog.error?<State message={catalog.error} retry={catalog.retry}/>:<><div className="product-grid">{products.filter(p=>favorites.includes(p.id)).map(p=><ProductCard key={p.id} product={p} open={()=>open(p)} add={()=>add(p)}/>)}</div>{!products.some(p=>favorites.includes(p.id))&&<State message="Belum ada favorit di menu yang dimuat"/>}{hasMore&&<button className="secondary" disabled={moreBusy} onClick={()=>void more()}>Muat produk lain</button>}</>}</main>}/><Route path="/orders" element={<main className="screen"><header className="page-header"><h1>Pesanan</h1></header><State message="Riwayat pesanan pelanggan belum tersedia"/></main>}/><Route path="*" element={<Navigate to={"/menu"+tableSearch} replace/>}/></Routes>{<TabBar path={path} count={cart.reduce((n,line)=>n+line.qty,0)} go={go}/>}</div>;
}
function Landing() {
  const navigate = useNavigate();
  const catalog = useResource(signal => api.products(1, signal), 'landing-preview');
  return <div className="app-shell welcome-shell"><Onboarding products={catalog.data || []} start={() => transition(() => { navigate('/pos'); window.scrollTo(0,0); })}/></div>;
}
function CustomerRoutes() {
  const location = useLocation();
  const token = new URLSearchParams(location.search).get('table');
  if (token !== null) return <TableGate key={token} token={token} render={table => <Workspace key={token} token={token} table={table}/>}/>;
  if (location.pathname === '/' || location.pathname === '/welcome') return <Landing/>;
  return <main className="app-shell table-entry"><h1>Scan QR meja</h1><State message="Menu pelanggan hanya tersedia melalui QR pada meja. Silakan scan QR atau hubungi petugas."/></main>;
}
export default function App(){return <BrowserRouter><Routes><Route path="/demo" element={<PortfolioDemo/>}/><Route path="/demo/table/:number" element={<DemoTableMenu/>}/><Route path="/pos/demo" element={<HostedPosDemo/>}/><Route path="/pos/*" element={<PosWorkspace/>}/><Route path="/table/:token" element={<TableLink/>}/><Route path="*" element={<CustomerRoutes/>}/></Routes></BrowserRouter>;}

