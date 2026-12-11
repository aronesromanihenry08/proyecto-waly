import { Category } from './category.model';

export interface Product {
  id: number;
  category_id: number | null;
  name: string;
  description: string | null;
  benefits?: string[] | null;
  price: number;
  stock: number;
  image: string | null;
  is_active?: boolean;
  category?: Category | null;
  created_at?: string;
  updated_at?: string;
}