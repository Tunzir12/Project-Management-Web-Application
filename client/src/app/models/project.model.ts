import { ProjectMember } from './user.model';

export type ProjectType = 'personal' | 'collaborative';

export type ProjectStatus = 'not-started' | 'in-progress' | 'completed' | 'on-hold' | 'archived';

export interface Project {
  id: string;
  name: string;
  description: string;
  type: ProjectType;
  status: ProjectStatus;
  createdAt: string;
  createdBy: string;
  plannedHours?: number | null;
  progress?: number;
  totalTasks?: number;
  completedTasks?: number;
  workedHours?: number;
  memberCount?: number;
  members?: ProjectMember[];
  role?: string;
}