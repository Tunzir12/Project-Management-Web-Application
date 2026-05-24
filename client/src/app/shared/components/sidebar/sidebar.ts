import { Component, OnInit, OnDestroy, inject, signal, ChangeDetectorRef } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { CommonModule } from '@angular/common';
import { NotificationApi } from '../../../services/notification-api';
import { PusherService } from '../../../core/services/pusher-service';
import { AuthService } from '../../../core/services/auth';
import { filter, take } from 'rxjs/operators';

@Component({
  selector: 'app-sidebar',
  standalone: true,
  imports: [RouterLink, RouterLinkActive, CommonModule],
  templateUrl: './sidebar.html',
})

export class Sidebar implements OnInit, OnDestroy {
  private notificationApi = inject(NotificationApi);
  private pusherService = inject(PusherService);
  private authService = inject(AuthService);
  private cdr = inject(ChangeDetectorRef);

  unreadCount = signal(0);
  private userChannel: any;

  ngOnInit(): void {
    this.loadUnreadCount();

    // Wait for user then subscribe to their personal Pusher channel
    this.authService.user$.pipe(
      filter(user => !!user),
      take(1)
    ).subscribe(user => {
      if (!user?.sub) return;

      this.userChannel = this.pusherService.subscribeToUser(user.sub);

      // When a new notification arrives, increment the badge instantly
      this.userChannel.bind('notification.new', () => {
        this.unreadCount.update(count => count + 1);
        this.cdr.detectChanges();
      });
    });
  }

  ngOnDestroy(): void {
    if (this.userChannel) {
      this.userChannel.unbind_all();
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