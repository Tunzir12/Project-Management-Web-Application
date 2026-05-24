import { Hono } from 'hono'
import { eq, and, desc } from 'drizzle-orm'
import { db } from '../db/client'
import { notifications } from '../db/schema'
import { requireAuth } from '../middleware/auth'

const router = new Hono()

// GET /api/notifications — get all notifications for current user
router.get('/', requireAuth, async (c) => {
  const userId = c.get('userId')

  const userNotifications = await db.query.notifications.findMany({
    where: eq(notifications.userId, userId),
    orderBy: [desc(notifications.createdAt)],
  })

  return c.json(userNotifications)
})

// GET /api/notifications/unread-count — for the badge
router.get('/unread-count', requireAuth, async (c) => {
  const userId = c.get('userId')

  const unread = await db.query.notifications.findMany({
    where: and(
      eq(notifications.userId, userId),
      eq(notifications.read, false)
    ),
  })

  return c.json({ count: unread.length })
})

// PATCH /api/notifications/:id/read — mark one as read
router.patch('/:id/read', requireAuth, async (c) => {
  const userId = c.get('userId')
  const notificationId = c.req.param('id')

  await db.update(notifications)
    .set({ read: true })
    .where(and(
      eq(notifications.id, notificationId),
      eq(notifications.userId, userId)
    ))

  return c.json({ success: true })
})

// PATCH /api/notifications/read-all — mark all as read
router.patch('/read-all', requireAuth, async (c) => {
  const userId = c.get('userId')

  await db.update(notifications)
    .set({ read: true })
    .where(eq(notifications.userId, userId))

  return c.json({ success: true })
})

export { router as notificationsRouter }