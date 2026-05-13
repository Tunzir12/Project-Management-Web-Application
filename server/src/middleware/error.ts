import type { Context } from 'hono'
import { ZodError } from 'zod'

export async function errorHandler(err: Error, c: Context) {
  if (err instanceof ZodError) {
    return c.json({ error: 'Validation failed', issues: err.issues }, 400)
  }
  console.error(err)
  return c.json({ error: 'Internal server error' }, 500)
}