import { Injectable } from '@angular/core';
import { AuthService as Auth0Service } from '@auth0/auth0-angular';
import { Observable } from 'rxjs';

@Injectable({ providedIn: 'root' })
export class AuthService {
  isAuthenticated$!: Observable<boolean>;
  user$!: Observable<any>;

  constructor(private auth0: Auth0Service) {
    this.isAuthenticated$ = this.auth0.isAuthenticated$;
    this.user$ = this.auth0.user$;
  }
  
  // Accept optional user data
  register(userData?: { email?: string|null; firstName?: string|null; middleName?: string|null; lastName?: string|null; birthDate?: string|null; password?: string|null }): void {
    const authorizationParams: any = {
      screen_hint: 'signup'
    };

    // Optionally pre‑fill the email field on Auth0's signup page
    if (userData?.email) {
      authorizationParams.login_hint = userData.email;
    }

    // You can also pass additional data via 'user_metadata' or 'invitation'
    // (check Auth0 docs for what your particular tier supports)
    if (userData?.firstName || userData?.lastName) {
      authorizationParams.creation_attributes = JSON.stringify({
        user_metadata: {
          first_name: userData.firstName,
          last_name: userData.lastName,
          middle_name: userData.middleName,
          birth_date: userData.birthDate,
        }
      });
    }

    this.auth0.loginWithRedirect({ authorizationParams });
  }

  login(): void {
    this.auth0.loginWithRedirect();
  }

  logout(): void {
    this.auth0.logout({
      logoutParams: { returnTo: window.location.origin }
    });
  }

  getAccessToken(): Observable<string> {
    return this.auth0.getAccessTokenSilently();
  }
}