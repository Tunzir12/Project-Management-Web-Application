import { Hono } from 'hono'
import { zValidator } from '@hono/zod-validator'
import { z } from 'zod'
import { eq } from 'drizzle-orm'
import { db } from '../db/client'
import { users } from '../db/schema'
import { requireAuth } from '../middleware/auth'

const router = new Hono()

// Called once after Auth0 login — creates the user row in your database
router.post('/sync', requireAuth, zValidator('json', z.object({
  email: z.string().email(),
  displayName: z.string(),
  name: z.string(),
  avatarUrl: z.string().nullable().optional(),
})), async (c) => {
  const userId = c.get('userId')
  const body = c.req.valid('json')

  const existing = await db.query.users.findFirst({
    where: eq(users.id, userId)
  })

  if (existing) {
    return c.json(existing)
  }

  const [created] = await db.insert(users).values({
    id: userId,
    email: body.email,
    displayName: body.displayName,
    name: body.name,
    avatarUrl: body.avatarUrl ?? null,
  }).returning()

  return c.json(created, 201)
})

// profile.ts → ProfileApi.loadProfile() calls this
router.get('/me', requireAuth, async (c) => {
  const userId = c.get('userId')

  const user = await db.query.users.findFirst({
    where: eq(users.id, userId)
  })

  if (!user) return c.json({ error: 'User not found' }, 404)
  return c.json(user)
})

// profile.ts → ProfileApi.updateProfile() calls this
router.patch('/me', requireAuth, zValidator('json', z.object({
  name: z.string().min(2).optional(),
  displayName: z.string().min(2).optional(),
  avatarUrl: z.string().nullable().optional(),
  timeZone: z.string().optional(),
})), async (c) => {
  const userId = c.get('userId')
  const body = c.req.valid('json')

  const [updated] = await db.update(users)
    .set(body)
    .where(eq(users.id, userId))
    .returning()

  return c.json(updated)
})

// Change email for the authenticated user. This updates Auth0 via the Management API
router.patch('/me/email', requireAuth, zValidator('json', z.object({
  email: z.string().email(),
})), async (c) => {
  const userId = c.get('userId')
  const body = c.req.valid('json')

  // Check email not already taken
  const existing = await db.query.users.findFirst({
    where: eq(users.email, body.email)
  })

  if (existing && existing.id !== userId) {
    return c.json({ error: 'Email already in use' }, 409)
  }

  const [updated] = await db.update(users)
    .set({ email: body.email })
    .where(eq(users.id, userId))
    .returning()

  console.log(`User ${userId} updated email to ${body.email}`)
  return c.json(updated)
})

export { router as usersRouter }