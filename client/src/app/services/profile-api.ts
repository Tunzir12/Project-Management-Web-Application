import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { UserProfile } from '../models/profile.model';
import { environment } from '../../environments/environment';

@Injectable({ providedIn: 'root' })
export class ProfileApi {
  private http = inject(HttpClient);
  private base = `${environment.apiUrl}/api/users`;

  loadProfile(): Observable<UserProfile> {
    return this.http.get<UserProfile>(`${this.base}/me`);
  }

  updateProfile(patch: Partial<UserProfile>): Observable<UserProfile> {
    return this.http.patch<UserProfile>(`${this.base}/me`, patch);
  }

  updateEmail(email: string): Observable<UserProfile> {
    return this.http.patch<UserProfile>(`${this.base}/me/email`, { email });
  }

  changePassword(newPassword: string): Observable<any> {
    return this.http.post(`${this.base}/me/change-password`, {
      newPassword,
    });
  }
}