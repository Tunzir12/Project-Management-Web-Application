import { Injectable, inject } from '@angular/core';
import Pusher, { Channel } from 'pusher-js';
import { environment } from '../../../environments/environment';

@Injectable({ providedIn: 'root' })

export class PusherService {
  private pusher: Pusher;
  private channels: Map<string, Channel> = new Map();

  constructor() {
    this.pusher = new Pusher(environment.pusher.key, {
      cluster: environment.pusher.cluster,
    });
  }

  // Subscribe to a project channel
  subscribeToProject(projectId: string): Channel {
    const channelName = `project-${projectId}`;
    if (!this.channels.has(channelName)) {
      const channel = this.pusher.subscribe(channelName);
      this.channels.set(channelName, channel);
    }
    return this.channels.get(channelName)!;
  }

  // Subscribe to a user's personal channel
  subscribeToUser(userId: string): Channel {
    const safeUserId = userId.replace(/\|/g, '-')
    const channelName = `user-${safeUserId}`;
    if (!this.channels.has(channelName)) {
      const channel = this.pusher.subscribe(channelName);
      this.channels.set(channelName, channel);
    }
    return this.channels.get(channelName)!;
  }

  // Unsubscribe from a channel
  unsubscribe(channelName: string): void {
    this.pusher.unsubscribe(channelName);
    this.channels.delete(channelName);
  }
}