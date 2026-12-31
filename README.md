<p align="center"><img src="Images/logo.jpg" width="220" alt="Bubbly project logo"></p>

# Child Bubbly — School & Learning Management System

> One platform for administrators, teachers and students.


A school administration and student learning management
platform developed as a second-year academic group project.

Child Bubbly connects administrators, teachers and students
through a centralized web-based system.

[Existing demonstration](https://child-bubbly.onrender.com) · [Deployment guide](DEPLOYMENT.md) · [Changelog](CHANGELOG.md)

---

## Contents

- [Key features](#key-features)
- [How the system works](#how-the-system-works)
- [Technology stack](#technology-stack)
- [System architecture](#system-architecture)
- [Project structure](#project-structure)
- [Installation and setup](#installation-and-setup)
- [API overview](#api-overview)
- [Testing and quality assurance](#testing-and-quality-assurance)
- [Security and privacy](#security-and-privacy)
- [Project contributors](#project-contributors)
- [Project status](#project-status)

## Key Features

- Role-based authentication and authorization
- Admin, teacher and student dashboards
- Student and teacher management
- Classroom management
- Attendance tracking
- Learning Management System (LMS)
- Assignment submissions and grading
- Weekly lesson planning
- Real-time messaging
- Financial management
- Media gallery
- Event and activity management
- Meal management

## How the system works

### Role-based workflow

| Role | Main workflows |
| --- | --- |
| Administrator | Manage accounts, classes, attendance, events, meals, gallery and finance records |
| Teacher | Plan lessons, manage classroom attendance, publish learning activities, grade submissions and communicate |
| Student | Access lessons, submit assignments, view grades, review class information and communicate |

### Authentication and authorization

The Express authentication API validates account credentials, uses password hashing and issues JWT-based sessions. Middleware protects application API routes and enforces the role restrictions associated with each workflow.

### Learning management

Teachers organize learning content and assignments; students submit work; authorized teachers review and grade submissions. Lesson, submission and classroom records are persisted through Mongoose models in MongoDB Atlas.

### Data and real-time communication

The backend routes requests through controllers and models to MongoDB Atlas. Socket.IO supports real-time communications between authenticated users. Multer and upload middleware support file handling; production hosting must provide appropriate persistent storage.

## Technology Stack

| Layer | Technology |
|---|---|
| Frontend | HTML5, CSS3, JavaScript |
| Backend | Node.js, Express.js |
| Database | MongoDB Atlas |
| ODM | Mongoose |
| Authentication | JWT, bcryptjs |
| Real-time Communication | Socket.IO |
| File Uploads | Multer |
| Version Control | Git and GitHub |
| Documented Hosting | Render |

## System Architecture

```mermaid
flowchart TD
    A[Administrator] --> D[Browser dashboards]
    B[Teacher] --> D
    C[Student] --> D
    D --> E[Express server]
    E --> F[Authentication and role middleware]
    F --> G[Routes and controllers]
    G --> H[Mongoose models]
    H --> I[(MongoDB Atlas)]
    D <-->|Messaging| J[Socket.IO]
    J --> E
    G --> K[Protected file uploads]
```

The Express server serves the frontend and exposes the REST API. Socket.IO provides real-time communication between authenticated users.

## Project Structure

```text
Child-Bubbly/
├── backend/
│   ├── config/
│   ├── controllers/
│   ├── middleware/
│   ├── models/
│   ├── routes/
│   └── src/
├── frontend/
│   ├── assets/
│   └── pages/
├── Images/
├── tests/
├── package.json
├── package-lock.json
├── README.md
├── DEPLOYMENT.md
├── CHANGELOG.md
└── OPTIMIZATION_REPORT.md
```

## Installation and Setup

### Requirements

- Node.js 22 or 24
- npm
- MongoDB Atlas account
- Git

### Clone the Repository

```bash
git clone https://github.com/dehemi21nova/child-bubbly-secound-year-project.git
cd child-bubbly-secound-year-project
```

### Install Dependencies

```bash
npm ci
```

### Environment Configuration

Create `backend/.env` using the template below.

```env
PORT=5000
MONGODB_URI=
JWT_SECRET=
ADMIN_EMAIL=
ADMIN_PASSWORD=
```

Configure a valid MongoDB Atlas connection string.

Use a secure JWT secret of at least 32 characters.
The initial administrator password must contain
at least 12 characters.

Never commit actual credentials to GitHub.

### Start the Application

```bash
npm run dev
```

Open:

http://127.0.0.1:5000

The frontend is served directly by Express.
No separate frontend installation or Live Server
extension is required.

### Production Mode

```bash
npm start
```

## Database Configuration

The application uses MongoDB Atlas as its cloud database.

The previous embedded local database runtime,
automatic database fallback and local administrator
credential generation have been removed.

MongoDB connection configuration is mandatory.

Automated integration tests continue to use a separate,
disposable MongoDB instance.

## Demonstration Workflow

### Manual test accounts

Use fictional data in a demo database. Open [Child Bubbly](http://127.0.0.1:5000)
and sign in as the administrator first.

| Role | Email or index number | Password |
| --- | --- | --- |
| Admin | `ADMIN_EMAIL` from `backend/.env` | Initial value of `ADMIN_PASSWORD` from `backend/.env` |
| Teacher | `TT1001` | Choose a unique local test password |
| Student | `STU1001` | Choose a unique local test password |

The server creates the initial admin only if no admin exists.
Changing `backend/.env` does not reset an existing admin's password.

**Account recovery:** deployed instances use administrator-assisted recovery; no reset email is sent. A local-only demo can be enabled with `NODE_ENV=development` and `LOCAL_DEMO=true` using synthetic accounts. It is disabled in production even if the flag is set. Authenticated features require an internet connection; legacy offline caches are retired. Login throttling is process-local; deployments behind shared proxies may need infrastructure-level rate limiting.

The teacher and student entries are examples. Create these accounts
in the admin dashboard using the example index numbers and unique test passwords.
If an account already exists, use its current password.

Automated tests use `admin@example.test`, `TT1001` and `STU1001` in a
disposable database with a new random password for each run.

### Try the school workflow

1. Sign in as the configured administrator.
2. Create the teacher account if needed.
3. Create a classroom and assign the teacher.
4. Create the student account if needed.
5. Sign in using separate teacher and student accounts.
6. Create lessons, submit assignments and record grades.
7. Explore attendance, events, meals, messaging,
   gallery and finance features.

## Testing and Quality Assurance

Run JavaScript and inline HTML script checks:

```bash
npm run check
```

Run automated integration tests:

```bash
npm test
```

Run dependency security checks:

```bash
npm audit
npm audit --omit=dev
```

The [proposed CI workflow](https://github.com/dehemi21nova/child-bubbly-secound-year-project/pull/1) remains separate from the default branch at the time of this documentation review.

### Latest Verified Results

The previous README records these results for December 29, 2026. They are historical project-reported results; the documentation update did not rerun these checks.

| Check | Result |
|---|---|
| JavaScript and inline scripts | 114 parsed |
| Automated integration tests | 1 passed |
| Failed integration tests | 0 |
| Dependency vulnerabilities | 0 reported |
| MongoDB Atlas connection | Successful |
| API health check | Successful |
| Production startup | Successful |

These results reflect the tested configuration.
They do not constitute a complete security audit.

### Optional Browser Testing

Run in PowerShell:

```powershell
npm install --no-save --package-lock=false playwright-core@1.66.1
$env:BROWSER_TEST = "1"
npm test
Remove-Item Env:BROWSER_TEST
```

The browser suite uses disposable accounts and checks
dashboard navigation, gallery downloads and Socket.IO
message delivery.

## API overview

The following paths are router prefixes mounted by the Express server; consult the files in [backend/routes/](backend/routes/) for exact methods, route parameters and authorization rules.

| API group | Purpose |
| --- | --- |
| `/api/auth`, `/api/user` | Authentication and user operations |
| `/api/admin`, `/api/classes` | Administration and classroom management |
| `/api/student`, `/api/teacher` | Role-specific operations |
| `/api/lms`, `/api/lesson-plans` | Learning content, assignments and lesson planning |
| `/api/attendance`, `/api/teacher-attendance` | Attendance workflows |
| `/api/chat` | Messaging |
| `/api/media`, `/api/events`, `/api/meals`, `/api/finance` | School operations |

## API Health Check

```text
GET /api/health
```

Returns the application and database readiness status.

## Cloud Deployment

The application is configured for MongoDB Atlas. The existing README documents a Render-hosted demonstration; current hosting availability has not been independently checked.

Production build command:

```bash
npm ci --omit=dev
```

Production start command:

```bash
npm start
```

Health check path:

```text
/api/health
```

Persistent storage must be configured for uploaded
files before relying on them in a hosted environment.

See [DEPLOYMENT.md](DEPLOYMENT.md) for deployment instructions.

## Security and Privacy

- Password hashing
- JWT-based authentication
- Role-based access control
- Protected API endpoints
- Input and file upload validation
- Environment-based secret management
- Search engine noindex response headers

Search engine directives discourage indexing but
do not guarantee that the website remains unlisted.

This application is an academic demonstration.
Do not use real children's personal information.

## Project Contributors

Child Bubbly was developed as a second-year
academic group project.

All original team members retain credit for their
respective contributions.

Verified contributor names should be added here
with the agreement of the original project team.

## Documentation

- [Deployment Guide](DEPLOYMENT.md)
- [Optimization Report](OPTIMIZATION_REPORT.md)
- [Changelog](CHANGELOG.md)

## Project Status

- MongoDB Atlas integration completed
- Local database runtime removed
- Automated integration testing completed
- Production startup verified
- Full browser verification pending
- Existing Render demonstration documented; no new deployment performed

---

Child Bubbly | Second-Year Academic Group Project


## Live Demo (existing documented deployment)

[Launch Child Bubbly](https://child-bubbly.onrender.com)

### Deployment Details

- Hosting: Render Free Web Service
- Database: MongoDB Atlas
- Runtime: Node.js
- Deployment: GitHub Continuous Deployment
- HTTPS: Enabled
- Search Engine Indexing: Noindex configured
- Deployment date recorded in prior documentation: December 29, 2026

Note: The free hosting instance may take additional
time to start after a period of inactivity.

This application is intended for academic demonstration. Its current live availability and production configuration are not independently verified by this documentation update.

## Troubleshooting

| Symptom | What to check |
| --- | --- |
| Server cannot connect to the database | Check `MONGODB_URI` and Atlas network access using a dedicated test database. Never publish the connection string. |
| Login does not work | Use the correct role and existing account password; environment values do not reset an existing administrator. |
| Uploads disappear after a restart | Configure persistent storage in the hosting environment. |
| Integration tests fail | Check local Node.js compatibility and the isolated MongoDB binary setup. |

## Screenshots and privacy

The logo above is existing project artwork, not an application screenshot. Add actual dashboard screenshots using only fictional demonstration records; never show children's real personal information, passwords or private messages.
