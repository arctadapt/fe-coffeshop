import { ArrowDown, ArrowRight, Coffee, SlidersHorizontal, ShoppingBag, ScanLine } from 'lucide-react';
import { ProductImage } from '../components/ProductImage';
import { merchant, shopName } from '../api';
import { demoMerchant, demoPhotos } from '../demo-photos';
import type { Product } from '../types';

const steps = [
  { icon: Coffee, number: '01', title: 'Pilih favoritmu', description: 'Jelajahi kopi dan minuman dari menu kedai.' },
  { icon: SlidersHorizontal, number: '02', title: 'Racik sesuai selera', description: 'Pilih ukuran, susu, dan tingkat manis sesuai opsi yang tersedia.' },
  { icon: ShoppingBag, number: '03', title: 'Siapkan pesanan', description: 'Periksa pilihanmu di keranjang sebelum melanjutkan.' },
];

export function Onboarding({products,start}:{products:Product[];start:()=>void}) {
  const photo = products.find(item=>item.name.toLowerCase()==='iced coffee' && item.image_path) || products.find(item=>item.image_path);
  const demo = merchant === demoMerchant;
  const hero = demo ? demoPhotos['iced-coffee'].url : photo?.image_path || null;
  const gallery = demo ? [
    { name: 'Caffè latte', image: demoPhotos['caffe-latte'].url },
    { name: 'Cappuccino', image: demoPhotos.cappuccino.url },
    { name: 'Matcha latte', image: demoPhotos['matcha-latte'].url },
  ] : products.filter(p=>p.image_path).slice(0,3).map(p=>({name:p.name,image:p.image_path}));
  return <main className="coffee-landing">
    <header className="coffee-nav">
      <div className="coffee-lockup"><span className="coffee-mark" aria-hidden="true"><Coffee/></span><span>{shopName}<small>COFFEE & GOOD COMPANY</small></span></div>
      <a className="coffee-nav-link" href="#cara-pesan">Cara pesan <ArrowDown aria-hidden="true"/></a>
      <span className="coffee-edition"><span/> DIGITAL MENU</span>
    </header>
    <section className="coffee-hero" aria-labelledby="coffee-title">
      <div className="coffee-hero-copy">
        <div className="coffee-eyebrow"><span/> YOUR DAILY COFFEE RITUAL</div>
        <h1 id="coffee-title">Good coffee.<br/><em>Better days.</em></h1>
        <p>Awali harimu dengan sesuatu yang kamu suka. Temukan minuman favorit dan racik setiap tegukan sesuai seleramu.</p>
        <button className="coffee-cta" onClick={start}>Mulai <span>Jelajahi menu <ArrowRight aria-hidden="true"/></span></button>
        <a className="coffee-pos-link" href="/pos">Akses kasir POS <ArrowRight aria-hidden="true"/></a>
        <div className="coffee-hero-note"><span>01 — THE MENU</span><span>Espresso · Milk coffee · Non coffee</span></div>
      </div>
      <figure className="coffee-hero-image">
        <ProductImage key={hero} src={hero} alt={demo?'Segelas es kopi':photo?.name||'Ilustrasi es kopi susu'} fallback="/coffee-fallback.svg" eager/>
        <div className="coffee-photo-label"><span>THE LITTLE THINGS</span><span>Made for your moment.</span></div>
        <figcaption><span>01 / COFFEE MOMENTS</span><span>Take your time.</span></figcaption>
      </figure>
    </section>
    <div className="coffee-ribbon" aria-hidden="true"><span>GOOD COFFEE</span><i>✳</i><span>YOUR WAY</span><i>✳</i><span>GOOD MOMENTS</span><i>✳</i><span>ONE CUP AT A TIME</span></div>
    {gallery.length>0 && <section className="coffee-selection" aria-labelledby="coffee-selection-title">
      <div className="coffee-section-head"><div><span className="coffee-overline">02 / FIND YOUR CUP</span><h2 id="coffee-selection-title">A little something<br/><em>for every mood.</em></h2></div><p>Hangat, dingin, atau creamy. Temukan pilihan yang pas untuk hari ini.</p></div>
      <div className="coffee-gallery">{gallery.map((item,i)=><figure key={item.name+'-'+i}><ProductImage src={item.image} alt={item.name} fallback="/coffee-fallback.svg"/><figcaption><span>{item.name}</span><span>0{i+1}</span></figcaption></figure>)}</div>
    </section>}
    <section className="coffee-how" id="cara-pesan" aria-labelledby="coffee-how-title">
      <span className="coffee-overline">03 / SIMPLE BY DESIGN</span>
      <h2 id="coffee-how-title">Your cup, <em>your way.</em></h2>
      <div className="coffee-steps">{steps.map(({icon:Icon,number,title,description})=><article key={number}><div className="coffee-step-top"><Icon aria-hidden="true"/><span>{number}</span></div><h3>{title}</h3><p>{description}</p></article>)}</div>
      <div className="coffee-qr-note"><ScanLine aria-hidden="true"/><p>Sedang di kedai? Gunakan QR pada meja untuk membuka alur pemesanan meja yang sesuai.</p></div>
      <button className="coffee-secondary-cta" onClick={start}>Buka menu <ArrowRight aria-hidden="true"/></button>
    </section>
    <footer className="coffee-footer"><span>{shopName} / DIGITAL MENU</span><span>Enjoy the little things.</span></footer>
  </main>;
}
