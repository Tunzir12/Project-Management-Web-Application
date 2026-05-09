import { ProjectMember } from './user.model';

export type ProjectType = 'personal' | 'collaborative';

export type ProjectStatus = 'not-started' | 'in-progress' | 'completed' | 'on-hold' | 'archived';

export interface Project {
  id: string;
  name: string;
  description: string;
  type: ProjectType;
  progress: number;
  totalTasks: number;
  completedTasks?: number;
  plannedHours?: number;
  workedHours?: number;
  memberCount?: number;
  createdAt: string;
  createdBy: string;
  status: ProjectStatus;
  members?: ProjectMember[];
}