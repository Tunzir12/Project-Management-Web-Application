import { Hono } from 'hono'
import { zValidator } from '@hono/zod-validator'
import { z } from 'zod'
import { eq, and } from 'drizzle-orm'
import { db } from '../db/client'
import { tasks, projectMembers, users } from '../db/schema'
import { requireAuth } from '../middleware/auth'
import { emitEvent } from '../services/event'


const router = new Hono()

// GET /api/projects/:projectId/tasks — get all tasks for a project
router.get('/:projectId/tasks', requireAuth, async (c) => {
  const userId = c.get('userId')
  const projectId = c.req.param('projectId')

  // Check user is a member of the project
  const membership = await db.query.projectMembers.findFirst({
    where: and(
      eq(projectMembers.projectId, projectId),
      eq(projectMembers.userId, userId)
    )
  })

  if (!membership) return c.json({ error: 'Project not found' }, 404)

  const projectTasks = await db.query.tasks.findMany({
    where: eq(tasks.projectId, projectId),
  })

  return c.json(projectTasks)
})

// POST /:projectId/tasks — create a task
router.post('/:projectId/tasks', requireAuth, zValidator('json', z.object({
  title: z.string().min(3),
  description: z.string().optional().default(''),
  endDate: z.string().nullable().optional(),
  workedHours: z.number().min(0).default(0),
  status: z.enum(['not started', 'pending', 'started', 'completed']),
  assignedMemberId: z.string().nullable().optional(),
})), async (c) => {
  const userId = c.get('userId')
  const projectId = c.req.param('projectId')
  const body = c.req.valid('json')

  // Check user is a member
  const membership = await db.query.projectMembers.findFirst({
    where: and(
      eq(projectMembers.projectId, projectId),
      eq(projectMembers.userId, userId)
    )
  })

  if (!membership) return c.json({ error: 'Project not found' }, 404)

const [task] = await db.insert(tasks).values({
    projectId,
    title: body.title,
    description: body.description,
    endDate: body.endDate ?? null,
    workedHours: body.workedHours,
    status: body.status,
    assignedMemberId: body.assignedMemberId ?? null,
  }).returning()
  const creator = await db.query.users.findFirst({
  where: eq(users.id, userId)
})

  await emitEvent('task.created', projectId, userId, {
    displayName: creator?.displayName ?? 'Someone',
    taskTitle: task.title,
  })

  // If task is assigned on creation
  if (task.assignedMemberId) {
    const assignee = await db.query.users.findFirst({
      where: eq(users.id, task.assignedMemberId)
    })
    await emitEvent('task.assigned', projectId, userId, {
      displayName: creator?.displayName ?? 'Someone',
      assigneeName: assignee?.displayName ?? 'Someone',
      taskTitle: task.title,
    })
  }
  return c.json(task, 201)
})

// PATCH    /:projectId/tasks/:taskId — update a task
router.patch('/:projectId/tasks/:taskId', requireAuth, zValidator('json', z.object({
  title: z.string().min(3).optional(),
  description: z.string().optional(),
  endDate: z.string().nullable().optional(),
  workedHours: z.number().min(0).optional(),
  status: z.enum(['not started', 'pending', 'started', 'completed']).optional(),
  assignedMemberId: z.string().nullable().optional(),
})), async (c) => {
  const userId = c.get('userId')
  const projectId = c.req.param('projectId')
  const taskId = c.req.param('taskId')
  const body = c.req.valid('json')

  const membership = await db.query.projectMembers.findFirst({
    where: and(
      eq(projectMembers.projectId, projectId),
      eq(projectMembers.userId, userId)
    )
  })

  if (!membership) return c.json({ error: 'Not authorized' }, 403)

  // Fetch existing task to compare changes
  const existingTask = await db.query.tasks.findFirst({
    where: and(
      eq(tasks.id, taskId),
      eq(tasks.projectId, projectId)
    )
  })

  if (!existingTask) return c.json({ error: 'Task not found' }, 404)

  const [updated] = await db.update(tasks)
    .set(body)
    .where(and(
      eq(tasks.id, taskId),
      eq(tasks.projectId, projectId)
    ))
    .returning()

  const updater = await db.query.users.findFirst({
    where: eq(users.id, userId)
  })

  if (body.status && body.status !== existingTask.status) {
    await emitEvent('task.status_changed', projectId, userId, {
      displayName: updater?.displayName ?? 'Someone',
      taskTitle: updated.title,
      status: body.status,
    })
  }

  if (body.workedHours !== undefined && body.workedHours !== existingTask.workedHours) {
    await emitEvent('hours.logged', projectId, userId, {
      displayName: updater?.displayName ?? 'Someone',
      taskTitle: updated.title,
      hours: body.workedHours,
    })
  }

  if (body.assignedMemberId !== undefined && body.assignedMemberId !== existingTask.assignedMemberId && body.assignedMemberId) {
    const assignee = await db.query.users.findFirst({
      where: eq(users.id, body.assignedMemberId)
    })
    
    await emitEvent('task.assigned', projectId, userId, {
      displayName: updater?.displayName ?? 'Someone',
      assigneeName: assignee?.displayName ?? 'Someone',
      taskTitle: updated.title,
    })
  }

  return c.json(updated)
})

// DELETE /api/projects/:projectId/tasks/:taskId
router.delete('/:projectId/tasks/:taskId', requireAuth, async (c) => {
  const userId = c.get('userId')
  const projectId = c.req.param('projectId')
  const taskId = c.req.param('taskId')

  const membership = await db.query.projectMembers.findFirst({
    where: and(
      eq(projectMembers.projectId, projectId),
      eq(projectMembers.userId, userId)
    )
  })

  if (!membership || membership.role === 'member') {
    return c.json({ error: 'Not authorized' }, 403)
  }

  await db.delete(tasks).where(and(
    eq(tasks.id, taskId),
    eq(tasks.projectId, projectId)
  ))

  return c.json({ success: true })
})

export { router as tasksRouter }