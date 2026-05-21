import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';

export interface ActivityPost {
  id: string;
  projectId: string;
  type: string;
  message: string;
  createdBy: string;
  createdAt: string;
  createdByUser?: { displayName: string; email: string };
  comments: ActivityComment[];
  likes: ActivityLike[];
}

export interface ActivityComment {
  id: string;
  postId: string;
  userId: string;
  content: string;
  createdAt: string;
  user?: { displayName: string; email: string };
}

export interface ActivityLike {
  postId: string;
  userId: string;
  user?: { displayName: string; email: string };
}

@Injectable({ providedIn: 'root' })
export class ActivityApi {
  private http = inject(HttpClient);
  private base = `${environment.apiUrl}/api/projects`;

  getPosts(projectId: string): Observable<ActivityPost[]> {
    return this.http.get<ActivityPost[]>(`${this.base}/${projectId}/activity`);
  }

  addComment(projectId: string, postId: string, content: string): Observable<ActivityComment> {
    return this.http.post<ActivityComment>(
      `${this.base}/${projectId}/activity/${postId}/comments`,
      { content }
    );
  }

  toggleLike(projectId: string, postId: string): Observable<{ liked: boolean }> {
    return this.http.post<{ liked: boolean }>(
      `${this.base}/${projectId}/activity/${postId}/likes`,
      {}
    );
  }
}