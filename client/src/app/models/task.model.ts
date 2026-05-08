export type TaskStatus = 'pending' | 'started' | 'completed' |'not started';

export interface Task {
  id: string;
  projectId: string;
  title: string;
  description: string;
  createdAt: string;
  endDate: string | null;
  workedHours: number;
  status: TaskStatus;
  assignedMemberId?: string | null; // for collaborative tasks later
}