import { Injectable, inject, signal } from '@angular/core';
import { AuthService as Auth0Service } from '@auth0/auth0-angular';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { filter, switchMap, take } from 'rxjs/operators';
import { environment } from '../../../environments/environment';

export interface AppAuthUser {
  sub?: string;
  name?: string;
  email?: string;
  picture?: string;
}

@Injectable({ providedIn: 'root' })

export class AuthService {
  private auth0 = inject(Auth0Service);
  private http = inject(HttpClient);

  readonly isLoading$: Observable<boolean> = this.auth0.isLoading$;
  readonly isAuthenticated$: Observable<boolean> = this.auth0.isAuthenticated$;
  readonly user$: Observable<AppAuthUser | null | undefined> = this.auth0.user$ as Observable<AppAuthUser | null | undefined>;

  // Storing the Auth0 user ID after login to use for API calls
  currentUserId = signal<string | null>(null);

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

  // Calling after login to create/update user in the database
  syncUser(): Observable<any> {
    return this.auth0.user$.pipe(
      filter(user => !!user),
      take(1),
      switchMap(user => {
        return this.http.post(`${environment.apiUrl}/api/users/sync`, {
          email: user!.email,
          displayName: user!.name ?? user!.email,
          name: user!.name ?? user!.email,
          avatarUrl: user!.picture ?? null,
        })
      })
    )
  }
}