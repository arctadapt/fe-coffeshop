export function State({message,retry}:{message:string;retry?:()=>void}) {return <div className="state" role="status"><p>{message}</p>{retry&&<button className="secondary" onClick={retry}>Coba lagi</button>}</div>;}
export function Skeleton(){return <div className="product-grid" aria-label="Memuat menu" aria-busy="true">{Array.from({length:6},(_,i)=><div className="skeleton" key={i}/>)}</div>;}
