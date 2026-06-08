import { Injectable } from '@angular/core';

interface JwtPayload {
  userId?: string;
  id?: string;
  sub?: string;
  email?: string;
  exp?: number;
  iat?: number;
  [key: string]: any;
}

@Injectable({ providedIn: 'root' })
export class JwtService {
  decodeToken(token: string): JwtPayload | null {
    if (!token) {
      return null;
    }

    try {
      const parts = token.split('.');
      if (parts.length !== 3) {
        console.error('Invalid JWT format');
        return null;
      }

      const payload = parts[1];

      const paddedPayload =
        payload + '='.repeat((4 - (payload.length % 4)) % 4);

      const decodedPayload = atob(paddedPayload);

      return JSON.parse(decodedPayload);
    } catch (error) {
      console.error('Error decoding JWT:', error);
      return null;
    }
  }

  getUserIdFromToken(token: string): string | null {
    const payload = this.decodeToken(token);
    if (!payload) {
      return null;
    }
    return payload.id || payload.userId || payload.sub || null;
  }

  getEmailFromToken(token: string): string | null {
    const payload = this.decodeToken(token);
    if (!payload) {
      return null;
    }
    return payload.email || null;
  }

  getRoleFromToken(token: string): string | null {
    const payload = this.decodeToken(token);
    if (!payload) {
      return null;
    }
    return typeof payload['role'] === 'string' ? payload['role'] : null;
  }

  isTokenExpired(token: string): boolean {
    const payload = this.decodeToken(token);
    if (!payload || !payload.exp) {
      return true;
    }

    const expirationTime = payload.exp * 1000;
    return Date.now() >= expirationTime;
  }
}
