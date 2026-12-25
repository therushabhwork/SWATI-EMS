export interface AuthUser {
  id: string;
  email: string;
  full_name: string;
  tenant_id: string | null;
  roles: string[];
  is_super_admin: boolean;
}

export interface LoginResponse {
  access_token: string;
  refresh_token: string;
  token_type: string;
  user: AuthUser;
}
