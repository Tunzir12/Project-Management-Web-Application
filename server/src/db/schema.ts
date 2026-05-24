import { pgTable, text, integer, boolean, timestamp, pgEnum } from 'drizzle-orm/pg-core'
import { relations } from 'drizzle-orm'

export const projectTypeEnum = pgEnum('project_type', ['personal', 'collaborative'])
export const projectStatusEnum = pgEnum('project_status', ['not-started', 'in-progress', 'on-hold', 'completed'])
export const taskStatusEnum = pgEnum('task_status', ['not started', 'pending', 'started', 'completed'])
export const memberRoleEnum = pgEnum('member_role', ['manager', 'moderator', 'member'])

export const users = pgTable('users', {
  id: text('id').primaryKey(),
  email: text('email').notNull().unique(),
  displayName: text('display_name').notNull(),
  name: text('name').notNull(),
  avatarUrl: text('avatar_url'),
  timeZone: text('time_zone').default('Europe/Stockholm'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
})

export const projects = pgTable('projects', {
  id: text('id').primaryKey().$defaultFn(() => crypto.randomUUID()),
  name: text('name').notNull(),
  description: text('description').notNull(),
  type: projectTypeEnum('type').notNull(),
  status: projectStatusEnum('status').notNull().default('not-started'),
  plannedHours: integer('planned_hours'),
  createdBy: text('created_by').notNull().references(() => users.id),
  createdAt: timestamp('created_at').defaultNow().notNull(),
})

export const projectMembers = pgTable('project_members', {
  projectId: text('project_id').notNull().references(() => projects.id, { onDelete: 'cascade' }),
  userId: text('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  role: memberRoleEnum('role').notNull().default('member'),
  assignedHours: integer('assigned_hours'),
})

export const tasks = pgTable('tasks', {
  id: text('id').primaryKey().$defaultFn(() => crypto.randomUUID()),
  projectId: text('project_id').notNull().references(() => projects.id, { onDelete: 'cascade' }),
  title: text('title').notNull(),
  description: text('description').default(''),
  status: taskStatusEnum('status').notNull().default('not started'),
  workedHours: integer('worked_hours').notNull().default(0),
  endDate: text('end_date'),
  assignedMemberId: text('assigned_member_id').references(() => users.id),
  createdAt: timestamp('created_at').defaultNow().notNull(),
})

export const usersRelations = relations(users, ({ many }) => ({
  projectMembers: many(projectMembers),
  notifications: many(notifications),
}))

export const projectsRelations = relations(projects, ({ many }) => ({
  members: many(projectMembers),
  tasks: many(tasks),
  weeklyReports: many(weeklyReports),
}))

export const projectMembersRelations = relations(projectMembers, ({ one }) => ({
  project: one(projects, {
    fields: [projectMembers.projectId],
    references: [projects.id],
  }),
  user: one(users, {
    fields: [projectMembers.userId],
    references: [users.id],
  }),
}))

export const tasksRelations = relations(tasks, ({ one }) => ({
  project: one(projects, {
    fields: [tasks.projectId],
    references: [projects.id],
  }),
}))

export const activityPosts = pgTable('activity_posts', {
  id: text('id').primaryKey().$defaultFn(() => crypto.randomUUID()),
  projectId: text('project_id').notNull().references(() => projects.id, { onDelete: 'cascade' }),
  type: text('type').notNull(),
  message: text('message').notNull(),
  createdBy: text('created_by').references(() => users.id),
  createdAt: timestamp('created_at').defaultNow().notNull(),
})

export const comments = pgTable('comments', {
  id: text('id').primaryKey().$defaultFn(() => crypto.randomUUID()),
  postId: text('post_id').notNull().references(() => activityPosts.id, { onDelete: 'cascade' }),
  userId: text('user_id').notNull().references(() => users.id),
  content: text('content').notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
})

export const likes = pgTable('likes', {
  postId: text('post_id').notNull().references(() => activityPosts.id, { onDelete: 'cascade' }),
  userId: text('user_id').notNull().references(() => users.id),
})

export const weeklyReports = pgTable('weekly_reports', {
  id: text('id').primaryKey().$defaultFn(() => crypto.randomUUID()),
  projectId: text('project_id').notNull().references(() => projects.id, { onDelete: 'cascade' }),
  weekNumber: integer('week_number').notNull(),
  weekStart: text('week_start').notNull(),
  weekEnd: text('week_end').notNull(),
  progressPercentage: integer('progress_percentage').notNull().default(0),
  membersAdded: text('members_added').notNull().default('[]'),
  tasksCompleted: text('tasks_completed').notNull().default('[]'),
  tasksOverdue: text('tasks_overdue').notNull().default('[]'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
})

export const notifications = pgTable('notifications', {
  id: text('id').primaryKey().$defaultFn(() => crypto.randomUUID()),
  userId: text('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  projectId: text('project_id').references(() => projects.id, { onDelete: 'cascade' }),
  type: text('type').notNull(),
  message: text('message').notNull(),
  link: text('link'),
  read: boolean('read').notNull().default(false),
  createdAt: timestamp('created_at').defaultNow().notNull(),
}) 

export const activityPostsRelations = relations(activityPosts, ({ one, many }) => ({
  project: one(projects, {
    fields: [activityPosts.projectId],
    references: [projects.id],
  }),
  createdByUser: one(users, {
    fields: [activityPosts.createdBy],
    references: [users.id],
  }),
  comments: many(comments),
  likes: many(likes),
}))

export const commentsRelations = relations(comments, ({ one }) => ({
  post: one(activityPosts, {
    fields: [comments.postId],
    references: [activityPosts.id],
  }),
  user: one(users, {
    fields: [comments.userId],
    references: [users.id],
  }),
}))

export const likesRelations = relations(likes, ({ one }) => ({
  post: one(activityPosts, {
    fields: [likes.postId],
    references: [activityPosts.id],
  }),
  user: one(users, {
    fields: [likes.userId],
    references: [users.id],
  }),
}))

export const weeklyReportsRelations = relations(weeklyReports, ({ one }) => ({
  project: one(projects, {
    fields: [weeklyReports.projectId],
    references: [projects.id],
  }),
}))

export const notificationsRelations = relations(notifications, ({ one }) => ({
  user: one(users, {
    fields: [notifications.userId],
    references: [users.id],
  }),
  project: one(projects, {
    fields: [notifications.projectId],
    references: [projects.id],
  }),
}))
