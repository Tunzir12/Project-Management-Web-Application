import { Injectable } from '@angular/core';
import { AuthService as Auth0Service } from '@auth0/auth0-angular';
import { Observable } from 'rxjs';

export interface AppAuthUser {
  sub?: string;
  name?: string;
  email?: string;
  picture?: string;
}

@Injectable({ providedIn: 'root' })
export class AuthService {
  readonly isLoading$: Observable<boolean>;
  readonly isAuthenticated$: Observable<boolean>;
  readonly user$: Observable<AppAuthUser | null | undefined>;

  constructor(private auth0: Auth0Service) {
    this.isLoading$ = this.auth0.isLoading$;
    this.isAuthenticated$ = this.auth0.isAuthenticated$;
    this.user$ = this.auth0.user$ as Observable<AppAuthUser | null | undefined>;
  }

  login(email?: string | null, target: string = '/dashboard'): void {
    this.auth0.loginWithRedirect({
      authorizationParams: {
        ...(email ? { login_hint: email } : {}),
      },
      appState: { target },
    });
  }

  register(email?: string | null, target: string = '/onboarding'): void {
    this.auth0.loginWithRedirect({
      authorizationParams: {
        screen_hint: 'signup',
        ...(email ? { login_hint: email } : {}),
      },
      appState: { target },
    });
  }

  logout(): void {
    this.auth0.logout({
      logoutParams: {
        returnTo: window.location.origin,
      },
    });
  }

  getAccessToken(): Observable<string> {
    return this.auth0.getAccessTokenSilently();
  }
}