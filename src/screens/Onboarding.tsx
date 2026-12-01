import { ArrowRight } from 'lucide-react';
import { ProductImage } from '../components/ProductImage';
import { shopName } from '../api';
import type { Product } from '../types';
export function Onboarding({products,start}:{products:Product[];start:()=>void}) {
  const photo=products.find(item=>item.image_path);
  return <main className="onboarding screen"><header className="onboarding-copy enter-item"><p className="wordmark">{shopName}</p><h1>Kopi pilihan,<br/>racikanmu sendiri</h1><p className="muted">Pilih ukuran, susu, dan tingkat manis sesuai seleramu</p></header><div className="onboarding-visual enter-item"><ProductImage key={photo?.image_path} src={photo?.image_path||null} alt={photo?.name||'Ilustrasi es kopi susu'} fallback="/coffee-fallback.svg" eager/></div><footer className="onboarding-footer enter-item"><button className="primary" onClick={start}>Mulai <ArrowRight/></button></footer></main>;
}
