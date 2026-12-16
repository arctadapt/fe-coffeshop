// Read-only snapshot of customer demo menu on 2026-12-16. No live order API calls.
import {demoPhotos} from '../demo-photos';
import type {Addon} from '../types';
export type DemoProduct={id:string;name:string;category:string;price:number;image_path:string|null;addons:Addon[]};
const groups={
 size:[['Regular',0],['Large',5000]],
 milk:[['Dairy milk',0],['Oat milk',5000]],
 sugar:[['Normal',0],['Less sugar',0],['No sugar',0]]
} as const;
function options(id:string,types:readonly (keyof typeof groups)[]):Addon[]{return types.flatMap(type=>groups[type].map(([name,price],i)=>({id:id+'-'+type+'-'+i,type,name,price})));}
function drink(id:keyof typeof demoPhotos,name:string,category:string,price:number,types:readonly (keyof typeof groups)[]):DemoProduct{return {id,name,category,price,image_path:demoPhotos[id].url,addons:options(id,types)};}
const coffee=['size','milk','sugar'] as const;
export const menu:DemoProduct[]=[
 drink('caffe-latte','Caffe Latte','Milk Coffee',26000,coffee),
 drink('americano','Americano','Espresso',18000,['size','sugar']),
 drink('cappuccino','Cappuccino','Milk Coffee',24000,coffee),
 drink('caramel-latte','Caramel Latte','Milk Coffee',29000,coffee),
 drink('matcha-latte','Matcha Latte','Non Coffee',28000,coffee),
 drink('chocolate','Chocolate','Non Coffee',25000,coffee),
 drink('iced-coffee','Iced Coffee','Milk Coffee',25000,coffee),
 drink('espresso','Espresso','Espresso',15000,[])
];
