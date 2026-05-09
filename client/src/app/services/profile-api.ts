import { Injectable } from '@angular/core';
import { delay, Observable, of, throwError } from 'rxjs';
import { UserProfile } from '../models/profile.model';
// later you can inject HttpClient

@Injectable({ providedIn: 'root' })
export class ProfileApi {
  // In-memory mock for now
  private mockProfile: UserProfile = {
    id: 'user123',
    name: 'Maliha Tunzira',
    displayName: 'Maliha',
    email: 'maliha@example.com',
    avatarUrl: null,
    timeZone: 'Europe/Stockholm',
    updatedAt: new Date().toISOString(),
  };

  loadProfile(): Observable<UserProfile> {
    return of(this.mockProfile).pipe(delay(300));
  }

  updateProfile(patch: Partial<UserProfile>): Observable<UserProfile> {
    if (!patch) {
      return throwError(() => new Error('Invalid profile update'));
    }
    this.mockProfile = {
      ...this.mockProfile,
      ...patch,
      updatedAt: new Date().toISOString(),
    };
    return of(this.mockProfile).pipe(delay(500));
  }
}