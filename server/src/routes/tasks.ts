import { Hono } from 'hono'
import { zValidator } from '@hono/zod-validator'
import { z } from 'zod'
import { eq, and } from 'drizzle-orm'
import { db } from '../db/client'
import { tasks, projectMembers } from '../db/schema'
import { requireAuth } from '../middleware/auth'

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

// POST /api/projects/:projectId/tasks — create a task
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

  return c.json(task, 201)
})

// PATCH /api/projects/:projectId/tasks/:taskId — update a task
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

  // Check user is a member
  const membership = await db.query.projectMembers.findFirst({
    where: and(
      eq(projectMembers.projectId, projectId),
      eq(projectMembers.userId, userId)
    )
  })

  if (!membership) return c.json({ error: 'Not authorized' }, 403)

  const [updated] = await db.update(tasks)
    .set(body)
    .where(and(
      eq(tasks.id, taskId),
      eq(tasks.projectId, projectId)
    ))
    .returning()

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