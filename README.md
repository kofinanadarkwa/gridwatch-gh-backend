# GridWatch GH — Backend API

REST API for the GridWatch GH community power-outage log and backup planner. Built with Node.js, Express and PostgreSQL.

## Requirements
- Node.js 20 or later
- PostgreSQL 14 or later
- npm

## Local installation
1. Clone this repository and run `npm install`.
2. Create a PostgreSQL database named `gridwatch_gh`.
3. Apply the schema: `psql -d gridwatch_gh -f database/schema.sql`.
4. Copy `.env.example` to `.env`. Set `DATABASE_URL`, a long random `JWT_SECRET`, and `FRONTEND_URL` (the exact frontend origin).
5. Start development mode with `npm run dev` or production mode with `npm start`.
6. Check `http://localhost:5000/api/health`.

Never commit `.env`, publish secrets, or paste credentials into issue reports. The checked-in `.env.example` contains placeholders only.

## API endpoints

| Method | Endpoint | Access | Purpose |
|---|---|---|---|
| GET | `/api/health` | Public | API health check |
| POST | `/api/auth/register` | Public | Register a standard user and profile |
| POST | `/api/auth/register-admin` | First-admin setup | Create the first administrator only |
| POST | `/api/auth/login` | Public | Authenticate a user |
| GET | `/api/auth/me` | User | Get the authenticated account |
| GET, PUT | `/api/profile` | User | Read/update profile |
| DELETE | `/api/profile/account` | Standard user | Permanently delete account and associated personal data |
| GET | `/api/reports` | Public | Search/filter public reports |
| POST | `/api/reports` | User | Create an outage report |
| POST | `/api/reports/:id/confirm` | User | Confirm a report |
| GET | `/api/reports/areas/summary` | Public | Neighbourhood summaries |
| GET | `/api/tips` | Public | List tips |
| GET | `/api/tips/bookmarks` | User | List saved tips |
| POST, DELETE | `/api/tips/:id/bookmark` | User | Add/remove a bookmark |
| GET | `/api/advisories` | Public | List published advisories |
| GET | `/api/admin/metrics` | Admin | Platform metrics |
| GET | `/api/admin/reports` | Admin | Moderation queue, including removed reports |
| PATCH | `/api/admin/reports/:id` | Admin | Verify/unverify or remove/restore a report |
| GET | `/api/admin/advisories` | Admin | List published advisories and drafts |
| POST | `/api/admin/advisories` | Admin | Create an advisory |
| PUT | `/api/admin/advisories/:id` | Admin | Edit an advisory or change publication status |

Send authenticated requests with `Authorization: Bearer <token>`.

## First-administrator setup

GridWatch GH uses a **first-admin-only bootstrap process**. There is no public admin code, and ordinary registration always assigns the `user` role.

**The teacher/lecturer evaluating the project should create the first administrator account:**
1. Open https://kofinanadarkwa.github.io/gridwatch-gh-frontend/
2. Click **Log in**, then **Register as admin**.
3. Enter the teacher's name, email, password and profile details.
4. If the database has no administrator, the backend creates the first admin and signs the teacher in.
5. On later visits, use **Log in** with the same credentials.

**Security behaviour**
- The backend, not the frontend, decides whether first-admin registration is allowed.
- Once an admin exists, further attempts return HTTP `409 Conflict`.
- A PostgreSQL transaction advisory lock serializes concurrent first-admin attempts.
- The endpoint is rate-limited. The frontend cannot assign itself an admin role through ordinary registration.
- Before the first admin is created, anyone who can reach the endpoint could attempt to register first. Share the website directly with the intended teacher and avoid wider distribution until setup is complete.

If an administrator account must be replaced, a trusted database administrator must verify the intended account and perform a deliberate role change using a secure database session. Do not expose database credentials or provide role-changing access through the public client.

## Deployment on Render
Create a Render Web Service connected to this repository. Use:
- Build command: `npm install`
- Start command: `npm start`
- `DATABASE_URL`: Render PostgreSQL internal connection URL
- `NODE_ENV=production`
- `JWT_SECRET`: long, random, private secret
- `JWT_EXPIRES_IN=7d` (or another deliberate expiry)
- `FRONTEND_URL`: exact GitHub Pages origin, `https://kofinanadarkwa.github.io`

Apply `database/schema.sql` once to the production database. Keep secrets in Render environment settings, never in Git.

## Deployment links
- Backend API: https://gridwatch-gh-backend-z326.onrender.com
- Health check: https://gridwatch-gh-backend-z326.onrender.com/api/health
- Frontend: https://kofinanadarkwa.github.io/gridwatch-gh-frontend/

## AI accountability and attribution
Complete the personal reflection truthfully before submission. Record tools used, tasks they assisted with, what you personally changed and verified, and a 2–3 sentence reflection about a bug or design choice you resolved. Do not claim tests you did not perform. You are responsible for understanding and verifying every line of code.

## Submission checklist
- [ ] Install dependencies and run the API locally.
- [ ] Apply the PostgreSQL schema and verify the health endpoint.
- [ ] Test standard registration, login and profile operations.
- [ ] Test outage reports, confirmations, tips and bookmarks.
- [ ] Verify first-admin setup and admin-only endpoints.
- [ ] Test report moderation and advisory create/edit/publish.
- [ ] Verify Render deployment and live frontend integration.
