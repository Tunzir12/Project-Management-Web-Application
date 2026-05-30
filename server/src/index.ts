import { serve } from '@hono/node-server'
import { Hono } from 'hono'
import { cors } from 'hono/cors'
import 'dotenv/config'

import { errorHandler } from './middleware/error'
import { usersRouter } from './routes/user'
import { projectsRouter } from './routes/projects'
import { tasksRouter } from './routes/tasks'
import { activityRouter } from './routes/activity'

import cron from 'node-cron'
import { generateReportsForAllProjects } from './services/report'
import { notificationsRouter } from './routes/notification'
import { dashboardRouter } from './routes/dashboard'


const app = new Hono()

// Allow requests from Client side
app.use('*', cors({ 
  origin: 'http://localhost:4200',
  allowMethods: ['GET', 'POST', 'PATCH', 'DELETE', 'OPTIONS'],
  allowHeaders: ['Content-Type', 'Authorization'],
}))

// Routes
app.get('/test', (c) => c.json({ ok: true }))
app.route('/api/users', usersRouter)
app.route('/api/projects', projectsRouter)
app.route('/api/projects', tasksRouter)
app.route('/api/projects', activityRouter)
app.route('/api/notifications', notificationsRouter)
app.route('/api/dashboard', dashboardRouter)
console.log('projects route mounted')

// Global error handler
app.onError(errorHandler)

serve({ fetch: app.fetch, port: Number(process.env.PORT) || 3000 }, (info) => {
  console.log(`Server running on http://localhost:${info.port}`)
})

// generates weekly reports for all projects
cron.schedule('0 0 * * *', async () => {
  console.log('Running weekly report generation...')
  try {
    await generateReportsForAllProjects()
    console.log('Weekly reports generated successfully')
  } catch (err) {
    console.error('Failed to generate weekly reports:', err)
  }
})