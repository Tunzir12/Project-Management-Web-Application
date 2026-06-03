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

// POST /api/users/me/change-password
router.post('/me/change-password', requireAuth, zValidator('json', z.object({
    newPassword: z.string().min(8),
  })), async (c) => {
  const userId = c.get('userId')
  const body = c.req.valid('json')

  try {
    const mgmtTokenRes = await fetch(`https://${process.env.AUTH0_DOMAIN}/oauth/token`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        grant_type: 'client_credentials',
        client_id: process.env.AUTH0_MGMT_CLIENT_ID,
        client_secret: process.env.AUTH0_MGMT_CLIENT_SECRET,
        audience: `https://${process.env.AUTH0_DOMAIN}/api/v2/`,
      }),
    })

    const mgmtTokenData = await mgmtTokenRes.json() as any
    console.log('Management token response:', mgmtTokenData)

    if (!mgmtTokenRes.ok || !mgmtTokenData.access_token) {
      console.error('Failed to get management token:', mgmtTokenData)
      return c.json({ error: 'Could not authenticate with Auth0' }, 500)
    }

    const mgmtToken = mgmtTokenData.access_token

    const connection = process.env.AUTH0_DB_CONNECTION ?? 'Username-Password-Authentication'
    const changeRes = await fetch(`https://${process.env.AUTH0_DOMAIN}/api/v2/users/${encodeURIComponent(userId)}`, {
      method: 'PATCH',
      headers: {
        Authorization: `Bearer ${mgmtToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        password: body.newPassword,
        connection,
      }),
    })

    const changeData = await changeRes.json() as any
    if (!changeRes.ok) {
      console.error('Auth0 change password failed:', changeData)
      return c.json({ error: changeData.message ?? 'Could not change password' }, 500 as any)
    }

    return c.json({ success: true })
  } catch (err) {
    console.error('Change password error:', err)
    return c.json({ error: 'Internal server error' }, 500)
  }
})


export { router as usersRouter }