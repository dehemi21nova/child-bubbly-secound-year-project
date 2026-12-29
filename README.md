
# Child Bubbly

A school administration and student learning management
platform developed as a second-year academic group project.

Child Bubbly connects administrators, teachers and students
through a centralized web-based system.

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
| Planned Hosting | Render |

## System Architecture

Browser → Express.js Server → MongoDB Atlas

Socket.IO provides real-time communication between
authenticated users.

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
| Teacher | `TT1001` | `Teacher@123` |
| Student | `STU1001` | `Student@123` |

The server creates the initial admin only if no admin exists.
Changing `backend/.env` does not reset an existing admin's password.

The teacher and student entries are examples. Create these accounts
in the admin dashboard using the index numbers and passwords above.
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

### Latest Verified Results

Verified on December 29, 2026.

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

## API Health Check

```text
GET /api/health
```

Returns the application and database readiness status.

## Cloud Deployment

The application is configured for MongoDB Atlas
and planned Render deployment.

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

See DEPLOYMENT.md for deployment instructions.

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
- Cloud deployment pending

---

Child Bubbly | Second-Year Academic Group Project


## Live Demo

[Launch Child Bubbly](https://child-bubbly.onrender.com)

### Deployment Details

- Hosting: Render Free Web Service
- Database: MongoDB Atlas
- Runtime: Node.js
- Deployment: GitHub Continuous Deployment
- HTTPS: Enabled
- Search Engine Indexing: Noindex configured
- Deployment Date: December 29, 2026

Note: The free hosting instance may take additional
time to start after a period of inactivity.

This application is intended for academic demonstration.
