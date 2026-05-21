import { serve } from '@hono/node-server'
import { Hono } from 'hono'
import { cors } from 'hono/cors'
import 'dotenv/config'

import { errorHandler } from './middleware/error'
import { usersRouter } from './routes/user'
import { projectsRouter } from './routes/projects'
import { tasksRouter } from './routes/tasks'
import { activityRouter } from './routes/activity'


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
console.log('projects route mounted')

// Global error handler
app.onError(errorHandler)

serve({ fetch: app.fetch, port: Number(process.env.PORT) || 3000 }, (info) => {
  console.log(`Server running on http://localhost:${info.port}`)
})