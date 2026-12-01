export interface Category {
    id: string;
    name: string;
    image_path?: string | null;
}
export interface Addon {
    id: string;
    name: string;
    type: string;
    price: number;
}
export interface Product {
    id: string;
    name: string;
    price: number;
    desc: string | null;
    image_path: string | null;
    category_id: string;
    category?: Category;
    addons: Addon[];
}
export interface CartLine {
    key: string;
    product: Product;
    options: Addon[];
    qty: number;
}
export interface Receipt {
    order_id: string;
    total: number;
    mock: true;
}
