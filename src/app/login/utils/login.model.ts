export interface LoginCredentials {
  email: string;
  password: string;
}

export interface AuthResponse {
  token: string;
  user?: {
    id: string;
    email: string;
    role: 'user' | 'admin';
  };
}

export interface AuthError {
  message: string;
  error?: string;
}
