import { Component, OnInit, OnDestroy, inject, signal, ChangeDetectorRef } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { CommonModule } from '@angular/common';
import { NotificationApi } from '../../../services/notification-api';

@Component({
  selector: 'app-sidebar',
  standalone: true,
  imports: [RouterLink, RouterLinkActive, CommonModule],
  templateUrl: './sidebar.html',
})
export class Sidebar implements OnInit, OnDestroy {
  private notificationApi = inject(NotificationApi);
  private cdr = inject(ChangeDetectorRef);

  unreadCount = signal(0);
  private pollInterval: any;

  ngOnInit(): void {
    this.loadUnreadCount();
    // Poll every 30 seconds
    this.pollInterval = setInterval(() => {
      this.loadUnreadCount();
    }, 30000);
  }

  ngOnDestroy(): void {
    if (this.pollInterval) {
      clearInterval(this.pollInterval);
    }
  }

  loadUnreadCount(): void {
    this.notificationApi.getUnreadCount().subscribe({
      next: (data) => {
        this.unreadCount.set(data.count);
        this.cdr.detectChanges();
      },
      error: (err) => console.error('Failed to load unread count:', err)
    });
  }
}