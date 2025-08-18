export interface LoginCredentials {
  email: string;
  password: string;
}

export interface AuthResponse {
  token: string;
}

export interface AuthError {
  message: string;
  error?: string;
}
