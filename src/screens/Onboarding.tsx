import { ArrowRight, Coffee } from 'lucide-react';
import { ProductImage } from '../components/ProductImage';
import { merchant, shopName } from '../api';
import { demoMerchant, demoPhotos } from '../demo-photos';
import type { Product } from '../types';

export function Onboarding({products,start}:{products:Product[];start:()=>void}) {
  const photo = products.find(item=>item.name.toLowerCase()==='iced coffee' && item.image_path) || products.find(item=>item.image_path);
  const hero = merchant === demoMerchant ? demoPhotos['iced-coffee'].url : photo?.image_path || null;
  return <main className="onboarding screen editorial-welcome">
    <header className="welcome-brand">
      <span className="brand-mark" aria-hidden="true"><Coffee/></span>
      <p className="wordmark">{shopName}</p>
      <span className="welcome-edition">Menu kedai</span>
    </header>
    <div className="welcome-content">
      <section className="onboarding-copy">
        <p className="welcome-kicker">Seduh sesuai selera</p>
        <h1>Kopi pilihan,<br/>racikanmu sendiri</h1>
        <p className="muted">Temukan kopi dan minuman favoritmu, pilih ukuran, susu, dan tingkat manis.</p>
        <div className="welcome-actions">
          <button className="primary" onClick={start}>Mulai <ArrowRight/></button>
          <p className="welcome-menu-note">Espresso · Milk coffee · Non coffee</p>
        </div>
      </section>
      <figure className="onboarding-visual welcome-photo">
        <ProductImage key={hero} src={hero} alt={merchant===demoMerchant?'Dua gelas es kopi':photo?.name||'Ilustrasi es kopi susu'} fallback="/coffee-fallback.svg" eager/>
        <figcaption><span>Segelas untuk setiap suasana</span>{merchant===demoMerchant&&<a href="/photo-credits.html" target="_blank" rel="noopener noreferrer">Kredit foto</a>}</figcaption>
      </figure>
    </div>
    <footer className="onboarding-footer welcome-footnote"><span>Jelajahi menu dan racik pilihanmu</span>{merchant===demoMerchant&&<a href="/photo-credits.html" target="_blank" rel="noopener noreferrer">Foto ilustrasi menu</a>}</footer>
  </main>;
}
