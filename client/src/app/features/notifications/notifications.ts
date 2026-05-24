import { Component, OnInit, inject, signal, ChangeDetectorRef } from '@angular/core';
import { CommonModule, DatePipe } from '@angular/common';
import { Router } from '@angular/router';
import { NotificationApi, Notification } from '../../services/notification-api';

@Component({
  selector: 'app-notifications',
  standalone: true,
  imports: [CommonModule, DatePipe],
  templateUrl: './notifications.html',
})
export class Notifications implements OnInit {
  private notificationApi = inject(NotificationApi);
  private router = inject(Router);
  private cdr = inject(ChangeDetectorRef);

  notifications = signal<Notification[]>([]);
  loading = signal(true);

  ngOnInit(): void {
    this.loadNotifications();
  }

  loadNotifications(): void {
    this.notificationApi.getAll().subscribe({
      next: (data) => {
        this.notifications.set(data);
        this.loading.set(false);
        this.cdr.detectChanges();
      },
      error: (err) => {
        console.error('Failed to load notifications:', err);
        this.loading.set(false);
        this.cdr.detectChanges();
      }
    });
  }

  openNotification(notification: Notification): void {
    // Mark as read
    this.notificationApi.markAsRead(notification.id).subscribe();

    // Update local state
    this.notifications.update(list =>
      list.map(n => n.id === notification.id ? { ...n, read: true } : n)
    );

    // Navigate to link
    if (notification.link) {
      this.router.navigateByUrl(notification.link);
    }

    this.cdr.detectChanges();
  }

  markAllAsRead(): void {
    this.notificationApi.markAllAsRead().subscribe({
      next: () => {
        this.notifications.update(list =>
          list.map(n => ({ ...n, read: true }))
        );
        this.cdr.detectChanges();
      }
    });
  }

  get unreadCount(): number {
    return this.notifications().filter(n => !n.read).length;
  }
}