export type BusinessLine = 'emoliente' | 'recreo' | 'naturales';

export interface Category {
  id: number;
  name: string;
  description?: string | null;
  business_line?: BusinessLine;
  is_active?: boolean;
  created_at?: string;
  updated_at?: string;
}
