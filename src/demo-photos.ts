// Reference photos for the opted-in demonstration merchant only. Real merchant images take priority.
export const demoMerchant = 'bc16f2ce-04ad-4c57-a9f1-22b779d8f5a3';
export const demoPhotos = {
  "americano": {
    "url": "https://upload.wikimedia.org/wikipedia/commons/thumb/5/53/A_cup_of_Americano.JPG/500px-A_cup_of_Americano.JPG",
    "source": "https://commons.wikimedia.org/wiki/File:A_cup_of_Americano.JPG",
    "author": "Airbunny",
    "license": "CC BY-SA 3.0",
    "licenseUrl": "https://creativecommons.org/licenses/by-sa/3.0/"
  },
  "caffe-latte": {
    "url": "https://upload.wikimedia.org/wikipedia/commons/thumb/9/9f/Caffe_Latte_cup.jpg/960px-Caffe_Latte_cup.jpg",
    "source": "https://commons.wikimedia.org/wiki/File:Caffe_Latte_cup.jpg",
    "author": "Maksym Kozlenko",
    "license": "CC BY-SA 4.0",
    "licenseUrl": "https://creativecommons.org/licenses/by-sa/4.0/"
  },
  "cappuccino": {
    "url": "https://upload.wikimedia.org/wikipedia/commons/thumb/1/16/Classic_Cappuccino.jpg/960px-Classic_Cappuccino.jpg",
    "source": "https://commons.wikimedia.org/wiki/File:Classic_Cappuccino.jpg",
    "author": "Jazzbobrown",
    "license": "Public domain",
    "licenseUrl": "https://creativecommons.org/publicdomain/mark/1.0/"
  },
  "caramel-latte": {
    "url": "https://upload.wikimedia.org/wikipedia/commons/thumb/2/22/Caramel_Latte.jpg/500px-Caramel_Latte.jpg",
    "source": "https://commons.wikimedia.org/wiki/File:Caramel_Latte.jpg",
    "author": "Rosita Martina",
    "license": "CC BY-SA 4.0",
    "licenseUrl": "https://creativecommons.org/licenses/by-sa/4.0/"
  },
  "chocolate": {
    "url": "https://upload.wikimedia.org/wikipedia/commons/9/94/Hot_chocolate_drink.jpg",
    "source": "https://commons.wikimedia.org/wiki/File:Hot_chocolate_drink.jpg",
    "author": "AlekhyaDas",
    "license": "CC BY-SA 4.0",
    "licenseUrl": "https://creativecommons.org/licenses/by-sa/4.0/"
  },
  "espresso": {
    "url": "https://upload.wikimedia.org/wikipedia/commons/thumb/2/20/A_cup_of_espresso.jpg/960px-A_cup_of_espresso.jpg",
    "source": "https://commons.wikimedia.org/wiki/File:A_cup_of_espresso.jpg",
    "author": "Vee Satayamas",
    "license": "CC BY-SA 4.0",
    "licenseUrl": "https://creativecommons.org/licenses/by-sa/4.0/"
  },
  "iced-coffee": {
    "url": "https://upload.wikimedia.org/wikipedia/commons/thumb/f/f3/Iced_coffee.jpg/960px-Iced_coffee.jpg",
    "source": "https://commons.wikimedia.org/wiki/File:Iced_coffee.jpg",
    "author": "Kim Dae Jeung",
    "license": "CC0 1.0",
    "licenseUrl": "https://creativecommons.org/publicdomain/zero/1.0/"
  },
  "matcha-latte": {
    "url": "https://upload.wikimedia.org/wikipedia/commons/thumb/c/ce/Matcha_latte_in_tall_glass.jpg/500px-Matcha_latte_in_tall_glass.jpg",
    "source": "https://commons.wikimedia.org/wiki/File:Matcha_latte_in_tall_glass.jpg",
    "author": "Jochen Meyer",
    "license": "CC BY-SA 4.0",
    "licenseUrl": "https://creativecommons.org/licenses/by-sa/4.0/"
  }
} as const;
export function demoPhoto(merchantId: string, name: string): string | null {
  if (merchantId !== demoMerchant) return null;
  const key = name.trim().toLowerCase().replace(/\s+/g, '-') as keyof typeof demoPhotos;
  return Object.hasOwn(demoPhotos, key) ? demoPhotos[key].url : null;
}
