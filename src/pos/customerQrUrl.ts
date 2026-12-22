// Use a stable customer origin rather than the protected build URL.
// Local development deliberately uses its own origin.
export function customerQrUrl(path:string){
 const local=/^(localhost|127\.0\.0\.1|\[::1\])$/.test(window.location.hostname);
 const configured=import.meta.env.VITE_CUSTOMER_PUBLIC_ORIGIN?.trim();
 const origin=configured||(!local?'https://coffee-shop-customer-sandbox.vercel.app':window.location.origin);
 const parsed=new URL(origin);
 if((parsed.protocol!=='https:'&&!local)||parsed.username||parsed.password||parsed.pathname!=='/'||parsed.search||parsed.hash)throw new Error('Domain QR pelanggan tidak valid.');
 return new URL(path,parsed.origin).href;
}
