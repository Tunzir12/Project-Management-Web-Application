import { Hono } from 'hono'
import { eq, desc } from 'drizzle-orm'
import { db } from '../db/client'
import { projectMembers, tasks, activityPosts } from '../db/schema'
import { requireAuth } from '../middleware/auth'

const router = new Hono()

router.get('/', requireAuth, async (c) => {
  const userId = c.get('userId')

  const memberships = await db.query.projectMembers.findMany({
    where: eq(projectMembers.userId, userId),
    with: { project: true },
  })

  let personalWorkedHours = 0
  let collaborativeWorkedHours = 0
  const ongoingProjects = []

  let completedCount = 0
  let startedCount = 0
  let pendingCount = 0
  let notStartedCount = 0

  for (const m of memberships) {
    const project = m.project

    const allTasks = await db.query.tasks.findMany({
      where: eq(tasks.projectId, project.id),
    })

    const workedHours = allTasks.reduce((sum, t) => sum + (t.workedHours ?? 0), 0)
    const completed = allTasks.filter(t => t.status === 'completed').length
    const totalTasks = allTasks.length
    const progress = totalTasks > 0
      ? Math.round((completed / totalTasks) * 100)
      : 0

    completedCount += allTasks.filter(t => t.status === 'completed').length
    startedCount += allTasks.filter(t => t.status === 'started').length
    pendingCount += allTasks.filter(t => t.status === 'pending').length
    notStartedCount += allTasks.filter(t => t.status === 'not started').length

    if (project.type === 'personal') {
      personalWorkedHours += workedHours
    } else {
      collaborativeWorkedHours += workedHours
    }

    if (project.status !== 'completed') {
      ongoingProjects.push({
        id: project.id,
        name: project.name,
        type: project.type,
        status: project.status,
        progress,
        totalTasks,
        completedTasks: completed,
        workedHours,
        plannedHours: project.plannedHours,
        role: m.role,
      })
    }
  }

  // Recent activity across all projects
  const projectIds = memberships.map(m => m.project.id)
  const recentActivity = []

  for (const projectId of projectIds) {
    const posts = await db.query.activityPosts.findMany({
      where: eq(activityPosts.projectId, projectId),
      orderBy: [desc(activityPosts.createdAt)],
      with: { project: true },
    })
    recentActivity.push(...posts)
  }

  recentActivity.sort((a, b) =>
    new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
  )
  const latestActivity = recentActivity.slice(0, 6)

  // Tasks assigned to current user
  const myTasks = await db.query.tasks.findMany({
    where: eq(tasks.assignedMemberId, userId),
    with: { project: true },
  })

  const myPendingTasks = myTasks
    .filter(t => t.status !== 'completed')
    .slice(0, 5)
    .map(t => ({
      id: t.id,
      title: t.title,
      status: t.status,
      endDate: t.endDate,
      projectId: t.projectId,
      projectName: (t as any).project?.name ?? 'Unknown',
    }))

  return c.json({
    personalWorkedHours,
    collaborativeWorkedHours,
    totalWorkedHours: personalWorkedHours + collaborativeWorkedHours,
    activeProjectsCount: ongoingProjects.length,
    ongoingProjects,
    taskStatusCounts: {
      completed: completedCount,
      started: startedCount,
      pending: pendingCount,
      notStarted: notStartedCount,
    },
    recentActivity: latestActivity,
    myPendingTasks,
  })
})

export { router as dashboardRouter }