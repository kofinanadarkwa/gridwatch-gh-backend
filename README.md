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
4. Copy `.env.example` to `.env` and set your local database URL, a long random `JWT_SECRET`, `FRONTEND_URL`, and a private `ADMIN_REGISTRATION_CODE`.
5. Start development mode with `npm run dev` or production mode with `npm start`.
6. Check `http://localhost:5000/api/health`.

Never commit `.env` or share its values publicly.

## API endpoints
| Method | Endpoint | Access | Purpose |
|---|---|---|---|
| GET | /api/health | Public | API health |
| POST | /api/auth/register | Public | Register a standard user and create profile |
| POST | /api/auth/register-admin | Admin code | Register an administrator using the server-side code |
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
| GET | /api/admin/reports | Admin | Moderation queue |
| PATCH | /api/admin/reports/:id | Admin | Verify/remove report |
| POST, PUT | /api/admin/advisories | Admin | Publish/edit advisory |

Send authenticated requests with `Authorization: Bearer <token>`.

## Registering an administrator
1. Set `ADMIN_REGISTRATION_CODE` in the backend environment. For local development, put it in the untracked `.env` file. On Render, open the backend Web Service, go to **Environment**, add `ADMIN_REGISTRATION_CODE`, and save the change to trigger a deploy.
2. Share the code privately with the intended administrator (for this assignment, the lecturer). Do not put the code in this README, frontend JavaScript, or a public repository.
3. On the website, choose **Log in**, then **Register as admin**.
4. Enter the administrator's name, email, password, profile details and the code. The server validates the code and creates the account with the `admin` role.
5. Log in with that email and password. The Admin link and dashboard should then be available.

The admin registration endpoint is rate-limited to five attempts per 15 minutes. Standard public registration always creates a `user` account; the browser cannot assign its own role. The code is checked only by the backend.

If the code is lost, a trusted database administrator can still promote a known account manually:
`UPDATE users SET role='admin' WHERE email='the-intended-email@example.com';`

## Deployment (Render)
Create a Web Service from this repository. Build command: `npm install`. Start command: `npm start`. Set `DATABASE_URL` to the Render PostgreSQL internal connection URL, and configure `NODE_ENV=production`, `JWT_SECRET`, `JWT_EXPIRES_IN`, `FRONTEND_URL`, and `ADMIN_REGISTRATION_CODE`. Run `database/schema.sql` once against the production database.

## Deployment links
- Backend API: https://gridwatch-gh-backend-z326.onrender.com
- Health check: https://gridwatch-gh-backend-z326.onrender.com/api/health
- Frontend: https://kofinanadarkwa.github.io/gridwatch-gh-frontend/

## AI accountability and attribution
Complete the personal reflection truthfully before submission. Record tools used, tasks they assisted with, what you personally changed and verified, and a 2–3 sentence reflection about a bug or design choice you resolved. Do not claim tests you did not perform. You are responsible for understanding and verifying every line of code.

## Feature checklist
- [ ] Registration, login and profile editing.
- [ ] Create/search/filter outage reports and confirm reports.
- [ ] Safety tips, category filtering and user bookmarks.
- [ ] Published community advisories.
- [ ] Admin registration, report moderation, advisories and metrics.
- [ ] PostgreSQL schema applied and endpoints tested.
- [ ] Render deployment and live URL verified.
