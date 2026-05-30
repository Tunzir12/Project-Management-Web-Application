import { Component, OnInit, inject, signal, ChangeDetectorRef } from '@angular/core';
import { CommonModule, DatePipe } from '@angular/common';
import { Router } from '@angular/router';
import { NotificationApi, Notification } from '../../services/notification-api';
import { UnreadCountService } from '../../core/services/unread-count';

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
  private unreadCountService = inject(UnreadCountService);

  notifications = signal<Notification[]>([]);
  loading = signal(true);

  ngOnInit(): void {
    this.loadNotifications();
  }

  loadNotifications(): void {
    this.notificationApi.getAll().subscribe({
      next: (data) => {
        this.notifications.set(data);
        // Sync badge with actual unread count
        const unread = data.filter(n => !n.read).length;
        this.unreadCountService.set(unread);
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
    if (notification.read) {
      if (notification.link) this.router.navigateByUrl(notification.link);
      return;
    }

    this.notificationApi.markAsRead(notification.id).subscribe();

    this.notifications.update(list =>
      list.map(n => n.id === notification.id ? { ...n, read: true } : n)
    );

    // Decrement badge
    this.unreadCountService.decrement();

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
        this.unreadCountService.reset();
        this.cdr.detectChanges();
      }
    });
  }

  get unreadCount(): number {
    return this.unreadCountService.count();
  }
}