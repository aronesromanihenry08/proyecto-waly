export interface Role {
  id: number;
  name: string;
  created_at?: string;
  updated_at?: string;
}

export interface User {
  id: number;
  name: string;
  email: string;
  email_verified_at: string | null;
  password?: string;
  google_id: string | null;
  avatar: string | null;
  role_id: number | null;
  is_active: boolean;
  remember_token?: string | null;
  created_at?: string;
  updated_at?: string;
  role?: Role | null;
}