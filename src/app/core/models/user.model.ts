export interface User {
  id: number;
  name: string;
  email: string;
  ecole_id?: number;
  is_super_admin: boolean;
  is_active: boolean;
  doit_changer_mdp?: boolean;
  role?: string;
  permissions?: string[];
  created_at?: string;
  updated_at?: string;
}
