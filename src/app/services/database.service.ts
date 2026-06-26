import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

export interface AuthenticatorConfig {
  id: string;
  service: string;
  account: string;
  secret: string;
  createdAt: string;
  status: 'Pendiente' | 'Activo' | 'Revocado';
}

@Injectable({
  providedIn: 'root'
})
export class DatabaseService {
  private readonly API_URL = (window as any).Capacitor?.isNative
    ? 'http://192.168.120.178:3000/api/authenticators'
    : 'http://localhost:3000/api/authenticators';

  constructor(private http: HttpClient) {}

  getAll(): Observable<AuthenticatorConfig[]> {
    return this.http.get<AuthenticatorConfig[]>(this.API_URL);
  }

  save(config: AuthenticatorConfig): Observable<AuthenticatorConfig> {
    return this.http.post<AuthenticatorConfig>(this.API_URL, config);
  }

  updateStatus(id: string, status: 'Pendiente' | 'Activo' | 'Revocado'): Observable<AuthenticatorConfig> {
    return this.http.put<AuthenticatorConfig>(`${this.API_URL}/${id}/status`, { status });
  }

  delete(id: string): Observable<any> {
    return this.http.delete(`${this.API_URL}/${id}`);
  }

  // App PIN logic (Kept in LocalStorage as PIN shouldn't leave the device)
  private readonly PIN_KEY = 'app_pin';
  
  hasPin(): boolean {
    return !!localStorage.getItem(this.PIN_KEY);
  }

  savePin(pin: string) {
    localStorage.setItem(this.PIN_KEY, pin);
  }

  verifyPin(pin: string): boolean {
    return localStorage.getItem(this.PIN_KEY) === pin;
  }
}
