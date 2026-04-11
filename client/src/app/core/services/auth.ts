import { Injectable, signal, computed } from '@angular/core';

@Injectable({
  providedIn: 'root'
})

export class Auth {
  private token = signal<string | null>(localStorage.getItem('token'));

  isLoggedIn = computed(() => !!this.token());

  login(credentials: { email: string; password: string }) {
    localStorage.setItem('token', 'fake-jwt-token');
    this.token.set('fake-jwt-token');
  }

  register(data: { name?: string; email: string; password: string }) {
    localStorage.setItem('token', 'fake-jwt-token');
    this.token.set('fake-jwt-token');
  }

  logout() {
    localStorage.removeItem('token');
    this.token.set(null);
  }

  getToken() {
    return this.token();
  }
}