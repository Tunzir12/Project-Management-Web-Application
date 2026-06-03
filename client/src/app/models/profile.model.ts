export interface UserProfile {
  id: string;
  name: string;
  displayName: string;
  email: string;
  avatarUrl: string | null;
  timeZone: string;
  createdAt?: string;
}