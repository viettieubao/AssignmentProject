export interface Variant {
  id: number;
  size: string;
  color: string;
  stockQuantity: number;
  sku: string;
}

export interface Product {
  id: number;
  name: string;
  description: string;
  price: number;
  categoryId: number;
  imageUrls?: string[];
  variants?: Variant[];
}

export interface Category {
  id: number;
  name: string;
}

export const API_BASE = import.meta.env.VITE_API_BASE || 'https://localhost:50377';
