import { Component } from '@angular/core';
import { Auth } from '../../../core/services/auth';
import { Router } from '@angular/router';

@Component({
  selector: 'app-navbar',
  standalone: true,
  imports: [],
  templateUrl: './navbar.html',
})
export class Navbar {

  constructor(public auth: Auth, private router: Router) {}

    logout(): void {
    this.auth.logout();
    this.router.navigate(['/login']);
  }
}
