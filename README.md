# GridWatch GH — Backend API

REST API for the GridWatch GH community power outage log and backup planner. Built with Node.js, Express and PostgreSQL.

## Requirements
- Node.js 20 or later
- PostgreSQL 14 or later
- npm

## Local installation
1. Clone this repository and run `npm install`.
2. Create a PostgreSQL database named `gridwatch_gh`.
3. Run the schema: `psql -d gridwatch_gh -f database/schema.sql`.
4. Copy `.env.example` to `.env` and set `DATABASE_URL`, `JWT_SECRET`, `PORT` and `FRONTEND_URL`.
5. Start development mode with `npm run dev` or production mode with `npm start`.
6. Check `http://localhost:5000/api/health`.

## API endpoints
| Method | Endpoint | Access | Purpose |
|---|---|---|---|
| GET | /api/health | Public | API health |
| POST | /api/auth/register | Public | Register and create profile |
| POST | /api/auth/login | Public | Login |
| GET | /api/auth/me | User | Current account |
| GET, PUT | /api/profile | User | Read/update profile |
| GET | /api/reports | Public | Search/filter reports |
| POST | /api/reports | User | Create report |
| POST | /api/reports/:id/confirm | User | Confirm report |
| GET | /api/tips | Public | List/search tips |
| GET | /api/tips/bookmarks | User | List bookmarks |
| POST, DELETE | /api/tips/:id/bookmark | User | Add/remove bookmark |
| GET | /api/advisories | Public | Published advisories |
| GET | /api/admin/metrics | Admin | Platform metrics |
| PATCH | /api/admin/reports/:id | Admin | Verify/remove report |
| POST, PUT | /api/admin/advisories | Admin | Publish/edit advisory |

Send authenticated requests with `Authorization: Bearer <token>`.

## Deployment (Render)
Create a Web Service from this repository. Build command: `npm install`. Start command: `npm start`. Add environment variables from `.env.example`. Provision PostgreSQL on Render and set `DATABASE_URL` to its internal connection URL. Run `database/schema.sql` once against the production database.

## Deployment links
- Backend API: add the Render URL after deployment.
- Frontend: https://kofinanadarkwa.github.io/gridwatch-gh-frontend/ (after GitHub Pages is enabled).

## Admin account
For safety, no public admin registration route is provided. Create a normal account, then promote it using a trusted database session:
`UPDATE users SET role='admin' WHERE email='your-admin-email@example.com';`

## AI accountability and attribution
Complete this section truthfully before submission. Record tools used, tasks they assisted with, what you personally changed and verified, and a 2–3 sentence reflection about a bug or design choice you resolved. You are responsible for understanding and verifying every line of code.

## Feature checklist
- [ ] Registration, login and profile editing.
- [ ] Create/search/filter outage reports and confirm reports.
- [ ] Safety tips and user bookmarks.
- [ ] Published community advisories.
- [ ] Admin report moderation, advisories and metrics.
- [ ] PostgreSQL schema applied and endpoints tested.
- [ ] Render deployment and live URL verified.