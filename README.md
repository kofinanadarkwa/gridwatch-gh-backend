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
4. Copy `.env.example` to `.env` and set your local database URL, a long random `JWT_SECRET`, and `FRONTEND_URL`.
5. Start development mode with `npm run dev` or production mode with `npm start`.
6. Check `http://localhost:5000/api/health`.

Never commit `.env` or share its values publicly.

Standard users can permanently delete their accounts through the profile page. The database cascades deletion to their profile, outage reports, report confirmations and tip bookmarks. Admin accounts are protected from self-deletion in the interface and API so the moderation account is not accidentally lost.

## API endpoints
| Method | Endpoint | Access | Purpose |
|---|---|---|---|
| GET | /api/health | Public | API health |
| POST | /api/auth/register | Public | Register a standard user and create profile |
| POST | /api/auth/register-admin | First-admin setup | Create the first administrator account only |
| POST | /api/auth/login | Public | Login |
| GET | /api/auth/me | User | Current account |
| GET, PUT | /api/profile | User | Read/update profile |
| DELETE | /api/profile/account | Standard user | Permanently delete account and associated personal data |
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

## First-administrator setup (read before sharing the website)

GridWatch GH uses a **first-admin-only bootstrap process**. There is no public admin code, and visitors cannot select an admin role during ordinary registration.

**Who should register:** the lecturer/teacher who will evaluate the project should create the first administrator account. The project owner should send the live website link directly to that teacher and should not post or distribute it publicly until the first-admin account has been created.

**Teacher's steps**
1. Open the live frontend: https://kofinanadarkwa.github.io/gridwatch-gh-frontend/
2. Click **Log in**.
3. In the login dialog, click **Register as admin**.
4. Enter the teacher's name, email, password and profile details, then submit.
5. The teacher should be signed in automatically. The **Admin** navigation item and dashboard should now be available.
6. For later visits, use **Log in** with the same email and password. Do not register again.

**How the restriction works**
- The backend checks the PostgreSQL database before creating an administrator.
- If no administrator exists, the first registration creates the admin account.
- After an admin exists, the endpoint rejects every further first-admin registration attempt with HTTP `409 Conflict`.
- The check and account creation run inside a transaction protected by a PostgreSQL advisory lock, preventing two simultaneous requests from both becoming the first admin.
- Normal **Create an account** registration always assigns the `user` role. The frontend cannot grant itself administrator privileges.

**Important deployment note:** this first-admin setup is deliberately open only while the database has no administrator. Anyone who can access the website during that short setup window could attempt to register first. Therefore, share the URL directly and only with the intended teacher until their registration succeeds. If an administrator already exists, use that account to log in; the first-admin registration route is not a password-reset or additional-admin feature.

If the first administrator account ever needs to be replaced, a trusted database administrator must deliberately promote the intended account after verifying its identity:
`UPDATE users SET role='admin' WHERE email='the-intended-email@example.com';`

## Deployment (Render)
Create a Web Service from this repository. Build command: `npm install`. Start command: `npm start`. Set `DATABASE_URL` to the Render PostgreSQL internal connection URL, and configure `NODE_ENV=production`, `JWT_SECRET`, `JWT_EXPIRES_IN`, and `FRONTEND_URL`. Run `database/schema.sql` once against the production database.

## Deployment links
- Backend API: https://gridwatch-gh-backend-z326.onrender.com
- Health check: https://gridwatch-gh-backend-z326.onrender.com/api/health
- Frontend: https://kofinanadarkwa.github.io/gridwatch-gh-frontend/

## AI accountability and attribution
Complete the personal reflection truthfully before submission. Record tools used, tasks they assisted with, what you personally changed and verified, and a 2–3 sentence reflection about a bug or design choice you resolved. Do not claim tests you did not perform. You are responsible for understanding and verifying every line of code.

## Feature checklist
- [ ] Registration, login, profile editing and standard-user account deletion.
- [ ] Create/search/filter outage reports and confirm reports.
- [ ] Safety tips, category filtering and user bookmarks.
- [ ] Published community advisories.
- [ ] Admin registration, report moderation, advisories and metrics.
- [ ] PostgreSQL schema applied and endpoints tested.
- [ ] Render deployment and live URL verified.
