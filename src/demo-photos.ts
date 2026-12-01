// Free Unsplash reference photography for the demo merchant only; real merchant photos take precedence.
export const demoMerchant = 'bc16f2ce-04ad-4c57-a9f1-22b779d8f5a3';
export const demoPhotos = {
  "americano": {
    "url": "https://images.unsplash.com/photo-1669872484166-e11b9638b50e?auto=format&fit=crop&w=640&q=80",
    "source": "https://unsplash.com/photos/a-cup-of-coffee-MBeY2m00Ybc"
  },
  "caffe-latte": {
    "url": "https://images.unsplash.com/photo-1534778101976-62847782c213?auto=format&fit=crop&w=640&q=80",
    "source": "https://unsplash.com/photos/white-ceramic-cup-with-latte-cafe-art-on-desk-JpQGEArmG0I"
  },
  "cappuccino": {
    "url": "https://images.unsplash.com/photo-1700127272763-b775d79ecd8c?auto=format&fit=crop&w=640&q=80",
    "source": "https://unsplash.com/photos/a-cup-of-cappuccino-sitting-on-top-of-a-table-LSZmhnn5qEM"
  },
  "caramel-latte": {
    "url": "https://images.unsplash.com/photo-1756132540577-0a8da3e0f0f6?auto=format&fit=crop&w=640&q=80",
    "source": "https://unsplash.com/photos/iced-coffee-with-caramel-drizzle-and-whipped-cream-yS2s4DRtRLM"
  },
  "chocolate": {
    "url": "https://images.unsplash.com/photo-1497048363455-6f3e84db1cae?auto=format&fit=crop&w=640&q=80",
    "source": "https://unsplash.com/photos/beige-mug-with-hot-chocolate-near-cinnamon-sticks-on-surface-RqBoo_uHIl4"
  },
  "espresso": {
    "url": "https://images.unsplash.com/photo-1769179529869-16e8267d2b15?auto=format&fit=crop&w=640&q=80",
    "source": "https://unsplash.com/photos/a-small-cup-of-black-coffee-on-a-saucer-7jhmhJUedQw"
  },
  "iced-coffee": {
    "url": "https://images.unsplash.com/photo-1749104953130-819934417466?auto=format&fit=crop&w=1200&q=80",
    "source": "https://unsplash.com/photos/iced-coffee-in-a-glass-on-a-wooden-table-RINd-WHrxRk"
  },
  "matcha-latte": {
    "url": "https://images.unsplash.com/photo-1751563721808-3b81940b88f7?auto=format&fit=crop&w=640&q=80",
    "source": "https://unsplash.com/photos/a-glass-of-refreshing-matcha-iced-latte-Oog-4Ox0rv8"
  }
} as const;
export function demoPhoto(merchantId: string, name: string): string | null {
  if (merchantId !== demoMerchant) return null;
  const key = name.trim().toLowerCase().replace(/\s+/g, '-') as keyof typeof demoPhotos;
  return Object.hasOwn(demoPhotos, key) ? demoPhotos[key].url : null;
}
