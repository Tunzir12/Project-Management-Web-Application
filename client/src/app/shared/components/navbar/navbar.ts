import { Component, inject, OnInit } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AsyncPipe } from '@angular/common';
import { AuthService } from '../../../core/services/auth';
import { ProfileApi } from '../../../services/profile-api';
import { UserProfile } from '../../../models/profile.model';
import { Observable } from 'rxjs';

@Component({
  selector: 'app-navbar',
  standalone: true,
  imports: [RouterLink, AsyncPipe],
  templateUrl: './navbar.html',
})
export class Navbar implements OnInit {
  readonly auth = inject(AuthService);
  private profileApi = inject(ProfileApi);

  profile$!: Observable<UserProfile>;

  ngOnInit(): void {
    this.profile$ = this.profileApi.loadProfile();
  }

  logout(): void {
    this.auth.logout();
  }
}