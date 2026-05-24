import { db } from '../db/client'
import { projects, projectMembers, tasks, weeklyReports, users } from '../db/schema'
import { eq, and, gte, lte } from 'drizzle-orm'

function addDays(date: Date, days: number): Date {
  const result = new Date(date)
  result.setDate(result.getDate() + days)
  return result
}

function formatDate(date: Date): string {
  return date.toISOString().split('T')[0]
}

export async function generateReportsForProject(projectId: string): Promise<void> {
  const project = await db.query.projects.findFirst({
    where: eq(projects.id, projectId),
  })

  if (!project) return

  const createdAt = new Date(project.createdAt)
  const now = new Date()
  const daysSinceCreation = Math.floor(
    (now.getTime() - createdAt.getTime()) / (1000 * 60 * 60 * 24)
  )

  // Need at least 7 days before first report
  if (daysSinceCreation < 7) return

  // Only generate reports for fully completed weeks
  // A week is complete when its end date (weekNumber * 7 days) has passed
  const totalCompletedWeeks = Math.floor(daysSinceCreation / 7)

  const existingReports = await db.query.weeklyReports.findMany({
    where: eq(weeklyReports.projectId, projectId),
  })

  const existingWeekNumbers = new Set(existingReports.map(r => r.weekNumber))

  for (let week = 1; week <= totalCompletedWeeks; week++) {
    if (existingWeekNumbers.has(week)) continue

    const weekStart = addDays(createdAt, (week - 1) * 7)
    const weekEnd = addDays(createdAt, week * 7 - 1)

    // Only generate if week end date is in the past
    if (weekEnd > now) continue

    await generateWeekReport(projectId, week, weekStart, weekEnd)
  }
}

async function generateWeekReport(
  projectId: string,
  weekNumber: number,
  weekStart: Date,
  weekEnd: Date
): Promise<void> {
  const weekStartStr = formatDate(weekStart)
  const weekEndStr = formatDate(weekEnd)
  const weekEndDateTime = new Date(weekEnd)
  weekEndDateTime.setHours(23, 59, 59, 999)

  // Get all members added up to end of week
  const allMembers = await db.query.projectMembers.findMany({
    where: eq(projectMembers.projectId, projectId),
    with: { user: true },
  })

  const membersAdded = allMembers.map(m => ({
    displayName: m.user.displayName,
    email: m.user.email,
    role: m.role,
  }))

  // Get all tasks
  const allTasks = await db.query.tasks.findMany({
    where: eq(tasks.projectId, projectId),
  })

  // Tasks completed during this week
  const tasksCompleted = allTasks
    .filter(t => t.status === 'completed')
    .map(async t => {
      const assignee = t.assignedMemberId
        ? await db.query.users.findFirst({ where: eq(users.id, t.assignedMemberId) })
        : null
      return {
        title: t.title,
        assignedTo: assignee?.displayName ?? 'Unassigned',
        assignedEmail: assignee?.email ?? '',
      }
    })

  const completedList = await Promise.all(tasksCompleted)

  // Tasks overdue — end date passed and not completed
  const today = formatDate(weekEnd)
  const tasksOverdue = allTasks
    .filter(t =>
      t.endDate &&
      t.endDate <= today &&
      t.status !== 'completed'
    )
    .map(async t => {
      const assignee = t.assignedMemberId
        ? await db.query.users.findFirst({ where: eq(users.id, t.assignedMemberId) })
        : null
      return {
        title: t.title,
        endDate: t.endDate,
        assignedTo: assignee?.displayName ?? 'Unassigned',
        assignedEmail: assignee?.email ?? '',
      }
    })

  const overdueList = await Promise.all(tasksOverdue)

  // Progress percentage
  const completedCount = allTasks.filter(t => t.status === 'completed').length
  const totalCount = allTasks.length
  const progressPercentage = totalCount > 0
    ? Math.round((completedCount / totalCount) * 100)
    : 0

  await db.insert(weeklyReports).values({
    projectId,
    weekNumber,
    weekStart: weekStartStr,
    weekEnd: weekEndStr,
    progressPercentage,
    membersAdded: JSON.stringify(membersAdded),
    tasksCompleted: JSON.stringify(completedList),
    tasksOverdue: JSON.stringify(overdueList),
  })
}

export async function generateReportsForAllProjects(): Promise<void> {
  const allProjects = await db.query.projects.findMany()
  for (const project of allProjects) {
    await generateReportsForProject(project.id)
  }
}