import { Component, OnInit, inject, signal, ChangeDetectorRef } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { CommonModule, DatePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivityApi, ActivityPost } from '../../../services/activity-api';
import { AuthService } from '../../../core/services/auth';
import { filter, take } from 'rxjs/operators';

import { HttpClient } from '@angular/common/http';
import { environment } from '../../../../environments/environment';

@Component({
  selector: 'app-project-activity',
  standalone: true,
  imports: [CommonModule, DatePipe, FormsModule],
  templateUrl: './project-activity.html',
})

export class ProjectActivity implements OnInit {

  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private activityApi = inject(ActivityApi);
  private authService = inject(AuthService);
  private cdr = inject(ChangeDetectorRef);
  private http = inject(HttpClient);
  readonly projectId = this.route.snapshot.paramMap.get('projectId') ?? '';

  posts = signal<ActivityPost[]>([]);
  loading = signal(true);
  error = signal<string | null>(null);
  currentUserId = signal<string | null>(null);
  currentUserDisplayName = signal<string>('?');

  commentDrafts: Record<string, string> = {};
  showCommentBox: Record<string, boolean> = {};

  ngOnInit(): void {
    // Wait for Auth0 user to be ready
    this.authService.user$.pipe(
      filter(user => !!user),
      take(1)
    ).subscribe(user => {
      this.currentUserId.set(user?.sub ?? null);
      this.currentUserDisplayName.set(user?.name ?? user?.email ?? '?');
      this.authService.currentUserId.set(user?.sub ?? null);
      this.cdr.detectChanges();
    });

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

    this.http.get<any>(`${environment.apiUrl}/api/users/me`).subscribe({
      next: (profile) => {
        this.currentUserDisplayName.set(profile.displayName ?? '?');
        this.cdr.detectChanges();
      }
    });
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
        // Attach current user info since API doesn't return it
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