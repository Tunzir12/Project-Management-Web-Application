import { Component, OnInit, OnDestroy, inject, signal, ChangeDetectorRef } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { CommonModule, DatePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivityApi, ActivityPost } from '../../../services/activity-api';
import { AuthService } from '../../../core/services/auth';
import { PusherService } from '../../../core/services/pusher-service';
import { HttpClient } from '@angular/common/http';
import { environment } from '../../../../environments/environment';
import { filter, take } from 'rxjs/operators';

@Component({
  selector: 'app-project-activity',
  standalone: true,
  imports: [CommonModule, DatePipe, FormsModule],
  templateUrl: './project-activity.html',
})

export class ProjectActivity implements OnInit, OnDestroy {
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private activityApi = inject(ActivityApi);
  private authService = inject(AuthService);
  private pusherService = inject(PusherService);
  private http = inject(HttpClient);
  private cdr = inject(ChangeDetectorRef);

  readonly projectId = this.route.snapshot.paramMap.get('projectId') ?? '';

  posts = signal<ActivityPost[]>([]);
  loading = signal(true);
  error = signal<string | null>(null);
  currentUserId = signal<string | null>(null);
  currentUserDisplayName = signal<string>('?');

  commentDrafts: Record<string, string> = {};
  showCommentBox: Record<string, boolean> = {};

  ngOnInit(): void {
    // Wait for Auth0 user
    this.authService.user$.pipe(
      filter(user => !!user),
      take(1)
    ).subscribe(user => {
      this.currentUserId.set(user?.sub ?? null);
      this.authService.currentUserId.set(user?.sub ?? null);

      // Load display name from database
      this.http.get<any>(`${environment.apiUrl}/api/users/me`).subscribe({
        next: (profile) => {
          this.currentUserDisplayName.set(profile.displayName ?? '?');
          this.cdr.detectChanges();
        }
      });
    })

    // Load activity posts
    this.activityApi.getPosts(this.projectId).subscribe({
      next: (data) => {
        this.posts.set(data);
        this.loading.set(false);
        this.cdr.detectChanges();
      },
      error: () => {
        this.error.set('Could not load activity.');
        this.loading.set(false);
        this.cdr.detectChanges();
      }
    });

    // Subscribe to Pusher project channel for real-time updates
    const channel = this.pusherService.subscribeToProject(this.projectId);

    // Listen for any new activity event and reload posts
    const activityEvents = [
      'task.created',
      'task.assigned',
      'task.status_changed',
      'hours.logged',
      'member.added',
      'project.created',
      'report.generated',
      'comment.added',
    ];

    activityEvents.forEach(event => {
      channel.bind(event, (pusherData: any) => {
        if (pusherData.createdBy === this.currentUserId()) return;
        this.activityApi.getPosts(this.projectId).subscribe({
          next: (data) => {
            this.posts.set(data);
            this.cdr.detectChanges();
          }
        });
      });
    });
  }

  ngOnDestroy(): void {
    this.pusherService.unsubscribe(`project-${this.projectId}`);
  }

  toggleCommentBox(postId: string): void {
    this.showCommentBox[postId] = !this.showCommentBox[postId];
    if (!this.commentDrafts[postId]) {
      this.commentDrafts[postId] = '';
    }
  }

  submitComment(postId: string): void {
    const content = this.commentDrafts[postId]?.trim();
    if (!content) return;

    this.activityApi.addComment(this.projectId, postId, content).subscribe({
      next: (comment) => {
        const enrichedComment = {
          ...comment,
          user: {
            displayName: this.currentUserDisplayName(),
            email: '',
          }
        };
        this.posts.update(posts => posts.map(p => {
          if (p.id !== postId) return p;
          return { ...p, comments: [...p.comments, enrichedComment] };
        }));
        this.commentDrafts[postId] = '';
        this.showCommentBox[postId] = false;
        this.cdr.detectChanges();
      },
      error: (err) => console.error('Failed to add comment:', err)
    });
  }

  toggleLike(postId: string): void {
    this.activityApi.toggleLike(this.projectId, postId).subscribe({
      next: (res) => {
        this.posts.update(posts => posts.map(p => {
          if (p.id !== postId) return p;
          const userId = this.currentUserId() ?? '';
          const likes = res.liked
            ? [...p.likes, { postId, userId }]
            : p.likes.filter(l => l.userId !== userId);
          return { ...p, likes };
        }));
        this.cdr.detectChanges();
      },
      error: (err) => console.error('Failed to toggle like:', err)
    });
  }

  isLikedByMe(post: ActivityPost): boolean {
    return post.likes.some(l => l.userId === this.currentUserId());
  }

  goBack(): void {
    this.router.navigate(['/projects', this.projectId]);
  }
}