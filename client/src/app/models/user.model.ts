export interface User {
  id: number;
  name: string;
  email: string;
}

export interface AuthResponse {
  token: string;
  user: User;
}

export interface RegisterPayload {
  name: string;
  email: string;
  password: string;
}

export interface LoginPayload {
  email: string;
  password: string;
}

export type ProjectRole = 'manager' | 'moderator' | 'member';

export interface ProjectMember {
  id: string;           // internal user id
  email: string;
  displayName: string;
  role: ProjectRole;
}