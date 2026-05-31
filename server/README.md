Server setup

This server uses Auth0 for authentication and a Machine-to-Machine (M2M) application to call the Management API for user updates (email changes).

Environment

Copy `server/.env.example` to `.env` and fill in the values:

- `AUTH0_DOMAIN` — your Auth0 tenant domain (e.g. `your-tenant.us.auth0.com`)
- `AUTH0_M2M_CLIENT_ID` — the M2M client's ID
- `AUTH0_M2M_CLIENT_SECRET` — the M2M client's secret
- `PORT` — server port (optional, default 3000)

Auth0 setup

1. In the Auth0 dashboard, create a new Machine-to-Machine Application.
2. Authorize it to access the `https://YOUR_DOMAIN/api/v2/` audience.
3. Grant at minimum the `update:users` scope (to update a user's email).
4. Use the M2M client's ID and secret in your `.env` file.

Security

- Keep `AUTH0_M2M_CLIENT_SECRET` private and never expose it in client-side code.
- Changing a user's email marks `email_verified` as `false`. Implement a verification flow in production.

Run

Install dependencies and start the server (from `server/`):

```bash
npm install
npm run dev
```
