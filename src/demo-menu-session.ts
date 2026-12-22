// Demo-only editor capability. QR carries only the public scope, never the editor key.
const KEY='coffee-shop:demo-menu-editor:v1';
const HEX=/^[a-f0-9]{64}$/;
export const demoScopePattern=/^[a-f0-9]{32}$/;
type DemoMenuSession={scope:string;secret:string};
let pending:Promise<DemoMenuSession>|undefined;
export function demoMenuSession():Promise<DemoMenuSession>{
 if(!pending)pending=(async()=>{
  let secret='';
  try{secret=localStorage.getItem(KEY)||'';}catch{/* private browser */}
  if(!HEX.test(secret)){secret=Array.from(crypto.getRandomValues(new Uint8Array(32)),n=>n.toString(16).padStart(2,'0')).join('');try{localStorage.setItem(KEY,secret);}catch{/* memory only */}}
  const digest=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(secret));
  const scope=Array.from(new Uint8Array(digest),n=>n.toString(16).padStart(2,'0')).join('').slice(0,32);
  return {scope,secret};
 })().catch(e=>{pending=undefined;throw e;});
 return pending;
}
export function demoScope(search:string){const scope=new URLSearchParams(search).get('demo')||'';return demoScopePattern.test(scope)?scope:'';}
