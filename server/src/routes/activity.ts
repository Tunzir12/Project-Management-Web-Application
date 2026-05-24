import { Hono } from 'hono'
import { zValidator } from '@hono/zod-validator'
import { z } from 'zod'
import { eq, and, desc } from 'drizzle-orm'
import { db } from '../db/client'
import { activityPosts, comments, likes, projectMembers, users } from '../db/schema'
import { requireAuth } from '../middleware/auth'
import { emitEvent } from '../services/event'


const router = new Hono()

// GET /api/projects/:projectId/activity — get all activity posts
router.get('/:projectId/activity', requireAuth, async (c) => {
  const userId = c.get('userId')
  const projectId = c.req.param('projectId')

  // Check user is a member
  const membership = await db.query.projectMembers.findFirst({
    where: and(
      eq(projectMembers.projectId, projectId),
      eq(projectMembers.userId, userId)
    )
  })

  if (!membership) return c.json({ error: 'Not authorized' }, 403)

  const posts = await db.query.activityPosts.findMany({
    where: eq(activityPosts.projectId, projectId),
    orderBy: [desc(activityPosts.createdAt)],
    with: {
      createdByUser: true,
      comments: {
        with: { user: true },
        orderBy: (comments, { asc }) => [asc(comments.createdAt)],
      },
      likes: {
        with: { user: true },
      },
    },
  })

  return c.json(posts)
})

// POST /api/projects/:projectId/activity/:postId/comments
router.post('/:projectId/activity/:postId/comments', requireAuth,
  zValidator('json', z.object({
    content: z.string().min(1).max(500),
  })),
  async (c) => {
    const userId = c.get('userId')
    const projectId = c.req.param('projectId')
    const postId = c.req.param('postId')
    const body = c.req.valid('json')

    const membership = await db.query.projectMembers.findFirst({
      where: and(
        eq(projectMembers.projectId, projectId),
        eq(projectMembers.userId, userId)
      )
    })

    if (!membership) return c.json({ error: 'Not authorized' }, 403)

    const [comment] = await db.insert(comments).values({
      postId,
      userId,
      content: body.content,
    }).returning()

    // Notify all other project members
    const commenter = await db.query.users.findFirst({
      where: eq(users.id, userId)
    })

    await emitEvent('comment.added', projectId, userId, {
      displayName: commenter?.displayName ?? 'Someone',
    })

    return c.json(comment, 201)
  }
)

// POST /api/projects/:projectId/activity/:postId/likes
router.post('/:projectId/activity/:postId/likes', requireAuth, async (c) => {
  const userId = c.get('userId')
  const projectId = c.req.param('projectId')
  const postId = c.req.param('postId')

  const membership = await db.query.projectMembers.findFirst({
    where: and(
      eq(projectMembers.projectId, projectId),
      eq(projectMembers.userId, userId)
    )
  })

  if (!membership) return c.json({ error: 'Not authorized' }, 403)

  // Check if already liked
  const existing = await db.query.likes.findFirst({
    where: and(
      eq(likes.postId, postId),
      eq(likes.userId, userId)
    )
  })

  if (existing) {
    // Unlike
    await db.delete(likes).where(
      and(eq(likes.postId, postId), eq(likes.userId, userId))
    )
    return c.json({ liked: false })
  }

  // Like
  await db.insert(likes).values({ postId, userId })
  return c.json({ liked: true })
})

export { router as activityRouter }