import { Component, inject, OnInit } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { CommonModule } from '@angular/common';
import { AuthService } from './core/services/auth';
import { filter, switchMap, take } from 'rxjs/operators';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, CommonModule],
  templateUrl: './app.html',
  styleUrl: './app.scss'
})
export class App implements OnInit {
  private auth = inject(AuthService);

  ngOnInit(): void {
    // When user is authenticated, sync them to our database
    this.auth.isAuthenticated$.pipe(
      filter(isAuthenticated => isAuthenticated),
      take(1),
      switchMap(() => this.auth.syncUser())
    ).subscribe({
      next: () => console.log('User synced to database'),
      error: (err) => console.error('Sync failed', err),
    });
  }
}