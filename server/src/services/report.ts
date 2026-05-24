import { db } from '../db/client'
import { projects, projectMembers, tasks, weeklyReports, users } from '../db/schema'
import { eq } from 'drizzle-orm'
import { emitEvent } from './event'

function addDays(date: Date, days: number): Date {
  const result = new Date(date)
  result.setDate(result.getDate() + days)
  return result
}

function formatDate(date: Date): string {
  return date.toISOString().split('T')[0]
}

export async function generateReportsForProject(
  projectId: string,
  triggeredBy?: string // userId if manual, undefined if auto
): Promise<void> {
  const project = await db.query.projects.findFirst({
    where: eq(projects.id, projectId),
  })

  if (!project) return

  const createdAt = new Date(project.createdAt)
  const now = new Date()
  const daysSinceCreation = Math.floor(
    (now.getTime() - createdAt.getTime()) / (1000 * 60 * 60 * 24)
  )

  if (daysSinceCreation < 7) return

  const totalCompletedWeeks = Math.floor(daysSinceCreation / 7)

  const existingReports = await db.query.weeklyReports.findMany({
    where: eq(weeklyReports.projectId, projectId),
  })

  const existingWeekNumbers = new Set(existingReports.map(r => r.weekNumber))

  for (let week = 1; week <= totalCompletedWeeks; week++) {
    if (existingWeekNumbers.has(week)) continue

    const weekStart = addDays(createdAt, (week - 1) * 7)
    const weekEnd = addDays(createdAt, week * 7 - 1)

    if (weekEnd > now) continue

    await generateWeekReport(projectId, week, weekStart, weekEnd)

    // Get display name of the user who triggered it
    let displayName = 'System'
    if (triggeredBy) {
      const user = await db.query.users.findFirst({
        where: eq(users.id, triggeredBy)
      })
      displayName = user?.displayName ?? 'Someone'
    }

    // Emit activity post and notifications
    const actorId = triggeredBy ?? project.createdBy
    await emitEvent('report.generated', projectId, actorId, {
      weekNumber: week,
      displayName,
      manual: !!triggeredBy,
    })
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

  const allMembers = await db.query.projectMembers.findMany({
    where: eq(projectMembers.projectId, projectId),
    with: { user: true },
  })

  const membersAdded = allMembers.map(m => ({
    displayName: m.user.displayName,
    email: m.user.email,
    role: m.role,
  }))

  const allTasks = await db.query.tasks.findMany({
    where: eq(tasks.projectId, projectId),
  })

  const tasksCompleted = await Promise.all(
    allTasks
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
  )

  const today = formatDate(weekEnd)
  const tasksOverdue = await Promise.all(
    allTasks
      .filter(t => t.endDate && t.endDate <= today && t.status !== 'completed')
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
  )

  const completedCount = allTasks.filter(t => t.status === 'completed').length
  const totalCount = allTasks.length
  const progressPercentage = totalCount > 0
    ? Math.round((completedCount / totalCount) * 100)
    : 0

  // Name the report by the date it was generated
  const generatedDate = formatDate(new Date())

  await db.insert(weeklyReports).values({
    projectId,
    weekNumber,
    weekStart: weekStartStr,
    weekEnd: weekEndStr,
    progressPercentage,
    membersAdded: JSON.stringify(membersAdded),
    tasksCompleted: JSON.stringify(tasksCompleted),
    tasksOverdue: JSON.stringify(tasksOverdue),
  })
}

export async function generateReportsForAllProjects(): Promise<void> {
  const allProjects = await db.query.projects.findMany()
  for (const project of allProjects) {
    await generateReportsForProject(project.id) // no userId = auto
  }
}