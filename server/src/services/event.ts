import { db } from '../db/client'
import { activityPosts } from '../db/schema'

export type EventType =
  | 'project.created'
  | 'member.added'
  | 'task.created'
  | 'task.assigned'
  | 'task.status_changed'
  | 'hours.logged'

const messages: Record<EventType, (d: any) => string> = {
  'project.created': d =>
    `${d.displayName} created project "${d.projectName}"`,

  'member.added': d =>
    `${d.displayName} was added to the project as ${d.role}`,

  'task.created': d =>
    `${d.displayName} created task "${d.taskTitle}"`,

  'task.assigned': d =>
    `"${d.taskTitle}" was assigned to ${d.assigneeName} by ${d.displayName}`,

  'task.status_changed': d =>
    `"${d.taskTitle}" has been marked as "${d.status}" by ${d.displayName}`,

  'hours.logged': d =>
    `${d.displayName} logged ${d.hours}h on "${d.taskTitle}"`,
}

export async function emitEvent(
  type: EventType,
  projectId: string,
  createdBy: string,
  data: any
) {
  const message = messages[type](data)

  await db.insert(activityPosts).values({
    projectId,
    type,
    message,
    createdBy,
  })
}