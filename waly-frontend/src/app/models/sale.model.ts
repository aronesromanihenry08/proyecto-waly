export interface SaleUser {
  id: number | null;
  name: string | null;
  email: string | null;
}

export interface SaleDetail {
  id: number;
  product_id: number;
  product_name: string | null;
  quantity: number;
  unit_price: number | string;
  subtotal: string;
}

export interface Sale {
  id: number;
  total_amount: number | string;
  created_at: string;
  updated_at: string;
  user?: SaleUser;
  details?: SaleDetail[];
}

export interface CreateSalePayload {
  details: {
    product_id: number;
    quantity: number;
  }[];
}
