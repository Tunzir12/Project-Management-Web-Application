import { Hono } from 'hono'
import { zValidator } from '@hono/zod-validator'
import { z } from 'zod'
import { eq, and, desc } from 'drizzle-orm'
import { db } from '../db/client'
import { projects, projectMembers, users, tasks, weeklyReports } from '../db/schema'
import { requireAuth } from '../middleware/auth'
import { emitEvent } from '../services/event'
import { generateReportsForProject } from '../services/report'

const router = new Hono()

async function syncProjectType(projectId: string) {
  const members = await db.query.projectMembers.findMany({
    where: eq(projectMembers.projectId, projectId),
  })

  const expectedType = members.length > 1 ? 'collaborative' : 'personal'

  await db.update(projects)
    .set({ type: expectedType })
    .where(eq(projects.id, projectId))

  return expectedType
}

// GET /
router.get('/', requireAuth, async (c) => {
  const userId = c.get('userId')

  const memberships = await db.query.projectMembers.findMany({
    where: eq(projectMembers.userId, userId),
    with: { project: true },
  })

  const result = await Promise.all(memberships.map(async m => {
    await syncProjectType(m.project.id)

    const allMembers = await db.query.projectMembers.findMany({
      where: eq(projectMembers.projectId, m.project.id),
    })

    const allTasks = await db.query.tasks.findMany({
      where: eq(tasks.projectId, m.project.id),
    })

    const completedTasks = allTasks.filter(t => t.status === 'completed').length
    const workedHours = allTasks.reduce((sum, t) => sum + (t.workedHours ?? 0), 0)

    return {
      id: m.project.id,
      name: m.project.name,
      description: m.project.description,
      type: m.project.type,
      status: m.project.status,
      plannedHours: m.project.plannedHours,
      createdBy: m.project.createdBy,
      createdAt: m.project.createdAt,
      role: m.role,
      memberCount: allMembers.length,
      totalTasks: allTasks.length,
      completedTasks,
      workedHours,
    }
  }))

  return c.json(result)
})

// POST /
router.post('/', requireAuth, zValidator('json', z.object({
  name: z.string().min(3).max(100),
  description: z.string().min(10).max(500),
  type: z.enum(['personal', 'collaborative']),
  plannedHours: z.number().min(0).nullable().optional(),
  status: z.enum(['not-started', 'in-progress', 'on-hold']),
  members: z.array(z.object({
    email: z.string().email(),
    role: z.enum(['manager', 'moderator', 'member']),
  })).optional(),
})), async (c) => {
  const userId = c.get('userId')
  const body = c.req.valid('json')

  const [project] = await db.insert(projects).values({
    name: body.name,
    description: body.description,
    type: body.type,
    plannedHours: body.plannedHours ?? null,
    status: body.status,
    createdBy: userId,
  }).returning()

  await db.insert(projectMembers).values({
    projectId: project.id,
    userId,
    role: 'manager',
  })

  if (body.type === 'collaborative' && body.members?.length) {
    for (const member of body.members) {
      const user = await db.query.users.findFirst({
        where: eq(users.email, member.email)
      })
      if (user) {
        await db.insert(projectMembers).values({
          projectId: project.id,
          userId: user.id,
          role: member.role,
        })
      }
    }
  }

  const creator = await db.query.users.findFirst({
    where: eq(users.id, userId)
  })

  await emitEvent('project.created', project.id, userId, {
    displayName: creator?.displayName ?? 'Someone',
    projectName: project.name,
  })

  return c.json(project, 201)
})

// GET /:id
router.get('/:id', requireAuth, async (c) => {
  const userId = c.get('userId')
  const projectId = c.req.param('id')

  const membership = await db.query.projectMembers.findFirst({
    where: and(
      eq(projectMembers.projectId, projectId),
      eq(projectMembers.userId, userId)
    )
  })

  if (!membership) return c.json({ error: 'Project not found' }, 404)

  await syncProjectType(projectId)

  const project = await db.query.projects.findFirst({
    where: eq(projects.id, projectId),
  })

  const members = await db.query.projectMembers.findMany({
    where: eq(projectMembers.projectId, projectId),
    with: { user: true }
  })

  const allTasks = await db.query.tasks.findMany({
    where: eq(tasks.projectId, projectId),
  })

  const completedTasks = allTasks.filter(t => t.status === 'completed').length
  const workedHours = allTasks.reduce((sum, t) => sum + (t.workedHours ?? 0), 0)

  return c.json({
    id: project!.id,
    name: project!.name,
    description: project!.description,
    type: project!.type,
    status: project!.status,
    plannedHours: project!.plannedHours,
    createdBy: project!.createdBy,
    createdAt: project!.createdAt,
    memberCount: members.length,
    totalTasks: allTasks.length,
    completedTasks,
    workedHours,
    members,
  })
})

// GET /:id/reports — get all weekly reports for a project
router.get('/:id/reports', requireAuth, async (c) => {
  const userId = c.get('userId')
  const projectId = c.req.param('id')

  const membership = await db.query.projectMembers.findFirst({
    where: and(
      eq(projectMembers.projectId, projectId),
      eq(projectMembers.userId, userId)
    )
  })

  if (!membership) return c.json({ error: 'Not authorized' }, 403)

  const reports = await db.query.weeklyReports.findMany({
    where: eq(weeklyReports.projectId, projectId),
    orderBy: [desc(weeklyReports.weekNumber)],
  })

  // Parse JSON fields
  const parsed = reports.map(r => ({
    ...r,
    membersAdded: JSON.parse(r.membersAdded),
    tasksCompleted: JSON.parse(r.tasksCompleted),
    tasksOverdue: JSON.parse(r.tasksOverdue),
  }))

  return c.json(parsed)
})

// POST /:id/reports/generate — manually trigger report generation
router.post('/:id/reports/generate', requireAuth, async (c) => {
  const userId = c.get('userId')
  const projectId = c.req.param('id')

  const membership = await db.query.projectMembers.findFirst({
    where: and(
      eq(projectMembers.projectId, projectId),
      eq(projectMembers.userId, userId)
    )
  })

  if (!membership || membership.role === 'member') {
    return c.json({ error: 'Not authorized' }, 403)
  }

  await generateReportsForProject(projectId, userId)

  const reports = await db.query.weeklyReports.findMany({
    where: eq(weeklyReports.projectId, projectId),
    orderBy: [desc(weeklyReports.weekNumber)],
  })

  const parsed = reports.map(r => ({
    ...r,
    membersAdded: JSON.parse(r.membersAdded),
    tasksCompleted: JSON.parse(r.tasksCompleted),
    tasksOverdue: JSON.parse(r.tasksOverdue),
  }))

  return c.json(parsed)
})

// POST /:id/members
router.post('/:id/members', requireAuth, zValidator('json', z.object({
  email: z.string().email(),
  role: z.enum(['manager', 'moderator', 'member']),
})), async (c) => {
  const userId = c.get('userId')
  const projectId = c.req.param('id')
  const body = c.req.valid('json')

  const membership = await db.query.projectMembers.findFirst({
    where: and(
      eq(projectMembers.projectId, projectId),
      eq(projectMembers.userId, userId)
    )
  })

  if (!membership || membership.role === 'member') {
    return c.json({ error: 'Not authorized' }, 403)
  }

  const targetUser = await db.query.users.findFirst({
    where: eq(users.email, body.email)
  })

  if (!targetUser) {
    return c.json({ error: 'User not found. They must register first.' }, 404)
  }

  const existing = await db.query.projectMembers.findFirst({
    where: and(
      eq(projectMembers.projectId, projectId),
      eq(projectMembers.userId, targetUser.id)
    )
  })

  if (existing) {
    return c.json({ error: 'User is already a member' }, 409)
  }

  await db.insert(projectMembers).values({
    projectId,
    userId: targetUser.id,
    role: body.role,
  })

  await syncProjectType(projectId)

  await emitEvent('member.added', projectId, userId, {
    displayName: targetUser.displayName,
    role: body.role,
  })

  return c.json({ success: true })
})

// PATCH /:id/members/:userId
router.patch('/:id/members/:userId', requireAuth, zValidator('json', z.object({
  role: z.enum(['manager', 'moderator', 'member']),
})), async (c) => {
  const currentUserId = c.get('userId')
  const projectId = c.req.param('id')
  const targetUserId = c.req.param('userId')
  const body = c.req.valid('json')

  const membership = await db.query.projectMembers.findFirst({
    where: and(
      eq(projectMembers.projectId, projectId),
      eq(projectMembers.userId, currentUserId)
    )
  })

  if (!membership || membership.role !== 'manager') {
    return c.json({ error: 'Not authorized' }, 403)
  }

  const [updated] = await db.update(projectMembers)
    .set({ role: body.role })
    .where(and(
      eq(projectMembers.projectId, projectId),
      eq(projectMembers.userId, targetUserId)
    ))
    .returning()

  return c.json(updated)
})

// DELETE /:id/members/:userId
router.delete('/:id/members/:userId', requireAuth, async (c) => {
  const currentUserId = c.get('userId')
  const projectId = c.req.param('id')
  const targetUserId = c.req.param('userId')

  const membership = await db.query.projectMembers.findFirst({
    where: and(
      eq(projectMembers.projectId, projectId),
      eq(projectMembers.userId, currentUserId)
    )
  })

  if (!membership || membership.role !== 'manager') {
    return c.json({ error: 'Not authorized' }, 403)
  }

  if (targetUserId === currentUserId) {
    return c.json({ error: 'Cannot remove yourself from the project' }, 400)
  }

  await db.delete(projectMembers).where(
    and(
      eq(projectMembers.projectId, projectId),
      eq(projectMembers.userId, targetUserId)
    )
  )

  await syncProjectType(projectId)

  return c.json({ success: true })
})

// PATCH /:id
router.patch('/:id', requireAuth, zValidator('json', z.object({
  name: z.string().min(3).max(100).optional(),
  description: z.string().min(10).max(500).optional(),
  type: z.enum(['personal', 'collaborative']).optional(),
  status: z.enum(['not-started', 'in-progress', 'on-hold', 'completed']).optional(),
  plannedHours: z.number().min(0).nullable().optional(),
})), async (c) => {
  const userId = c.get('userId')
  const projectId = c.req.param('id')
  const body = c.req.valid('json')

  const membership = await db.query.projectMembers.findFirst({
    where: and(
      eq(projectMembers.projectId, projectId),
      eq(projectMembers.userId, userId)
    )
  })

  if (!membership || membership.role !== 'manager') {
    return c.json({ error: 'Not authorized' }, 403)
  }

  if (body.type === 'personal') {
    const members = await db.query.projectMembers.findMany({
      where: eq(projectMembers.projectId, projectId),
    })

    if (members.length > 1) {
      body.type = 'collaborative'
    }
  }

  const [updated] = await db.update(projects)
    .set(body)
    .where(eq(projects.id, projectId))
    .returning()

  return c.json(updated)
})

// DELETE /:id
router.delete('/:id', requireAuth, async (c) => {
  const userId = c.get('userId')
  const projectId = c.req.param('id')

  const membership = await db.query.projectMembers.findFirst({
    where: and(
      eq(projectMembers.projectId, projectId),
      eq(projectMembers.userId, userId)
    )
  })

  if (!membership || membership.role !== 'manager') {
    return c.json({ error: 'Not authorized' }, 403)
  }

  await db.delete(projects).where(eq(projects.id, projectId))

  return c.json({ success: true })
})

export { router as projectsRouter }