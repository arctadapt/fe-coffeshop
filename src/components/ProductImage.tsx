import { useState } from 'react';
export function ProductImage({src,alt,className='',sharedId,eager=false,fallback='/product-placeholder.svg'}:{src:string|null;alt:string;className?:string;sharedId?:string;eager?:boolean;fallback?:string}) {
  const [loaded,setLoaded]=useState(false),[failed,setFailed]=useState(false);
  return <img className={`product-image ${className} ${loaded?'is-loaded':'is-loading'}`} src={failed||!src?fallback:src} alt={alt} loading={eager?'eager':'lazy'} decoding="async" referrerPolicy="no-referrer" onLoad={()=>setLoaded(true)} onError={()=>{if(!failed){setLoaded(false);setFailed(true);}else setLoaded(true);}} style={sharedId?{viewTransitionName:`product-${sharedId.replace(/[^a-zA-Z0-9_-]/g,'')}`} : undefined}/>;
}
