import { Hono } from 'hono'
import { zValidator } from '@hono/zod-validator'
import { z } from 'zod'
import { eq, and } from 'drizzle-orm'
import { db } from '../db/client'
import { projects, projectMembers, users } from '../db/schema'
import { requireAuth } from '../middleware/auth'

const router = new Hono()

// GET /api/projects/:id — returns a single project with members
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

  const project = await db.query.projects.findFirst({
    where: eq(projects.id, projectId),
  })

  const members = await db.query.projectMembers.findMany({
    where: eq(projectMembers.projectId, projectId),
    with: { user: true }
  })

  return c.json({
    id: project!.id,
    name: project!.name,
    description: project!.description,
    type: project!.type,
    status: project!.status,
    plannedHours: project!.plannedHours,
    createdBy: project!.createdBy,
    createdAt: project!.createdAt,
    members,
  })
})

// POST /api/projects — creates a new project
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

  // Create the project
  const [project] = await db.insert(projects).values({
    name: body.name,
    description: body.description,
    type: body.type,
    plannedHours: body.plannedHours ?? null,
    status: body.status,
    createdBy: userId,
  }).returning()

  // Always add creator as manager
  await db.insert(projectMembers).values({
    projectId: project.id,
    userId,
    role: 'manager',
  })

  // Add extra members if collaborative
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

  return c.json(project, 201)
})

// GET /api/projects/:id — returns a single project with members
router.get('/:id', requireAuth, async (c) => {
  const userId = c.get('userId')
  const projectId = c.req.param('id')

  // Check user is a member
  const membership = await db.query.projectMembers.findFirst({
    where: and(
      eq(projectMembers.projectId, projectId),
      eq(projectMembers.userId, userId)
    )
  })

  if (!membership) return c.json({ error: 'Project not found' }, 404)

  const project = await db.query.projects.findFirst({
    where: eq(projects.id, projectId),
    with: {
      members: {
        with: { user: true }
      }
    }
  })

  return c.json(project)
})

// PATCH /api/projects/:id — edit project details
router.patch('/:id', requireAuth, zValidator('json', z.object({
  name: z.string().min(3).max(100).optional(),
  description: z.string().min(10).max(500).optional(),
  status: z.enum(['not-started', 'in-progress', 'on-hold', 'completed']).optional(),
  plannedHours: z.number().min(0).nullable().optional(),
})), async (c) => {
  const userId = c.get('userId')
  const projectId = c.req.param('id')
  const body = c.req.valid('json')

  // Only managers can edit
  const membership = await db.query.projectMembers.findFirst({
    where: and(
      eq(projectMembers.projectId, projectId),
      eq(projectMembers.userId, userId)
    )
  })

  if (!membership || membership.role !== 'manager') {
    return c.json({ error: 'Not authorized' }, 403)
  }

  const [updated] = await db.update(projects)
    .set(body)
    .where(eq(projects.id, projectId))
    .returning()

  return c.json(updated)
})

// POST /api/projects/:id/members — add a member to a project
router.post('/:id/members', requireAuth, zValidator('json', z.object({
  email: z.string().email(),
  role: z.enum(['manager', 'moderator', 'member']),
})), async (c) => {
  const userId = c.get('userId')
  const projectId = c.req.param('id')
  const body = c.req.valid('json')

  // Only managers and moderators can add members
  const membership = await db.query.projectMembers.findFirst({
    where: and(
      eq(projectMembers.projectId, projectId),
      eq(projectMembers.userId, userId)
    )
  })

  if (!membership || membership.role === 'member') {
    return c.json({ error: 'Not authorized' }, 403)
  }

  // Find the user by email
  const targetUser = await db.query.users.findFirst({
    where: eq(users.email, body.email)
  })

  if (!targetUser) {
    return c.json({ error: 'User not found. They must register first.' }, 404)
  }

  // Check not already a member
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

  return c.json({ success: true })
})

export { router as projectsRouter }