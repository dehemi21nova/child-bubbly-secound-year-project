<p align="center">
  <img src="Images/logo.jpg" alt="Child Bubbly logo" width="130">
</p>

<h1 align="center">Child Bubbly</h1>
<p align="center"><strong>Nursery & Learning Management System</strong></p>
<p align="center">A second-year academic group project connecting administrators, teachers and students in one platform.</p>

<p align="center">
  <a href="https://child-bubbly.onrender.com"><strong>Live Demo</strong></a> ·
  <a href="#screenshots">Screenshots</a> ·
  <a href="#quick-start">Quick Start</a>
</p>

## Key features

- **Administration:** Manage students, teachers, classes, attendance, fees and school operations.
- **Learning management:** Lesson plans, assignments, submissions and grading.
- **Communication:** Real-time chat, events, meal schedules and media galleries.
- **Role-based access:** Dedicated admin, teacher and student dashboards with JWT authentication.

## Screenshots

![Bubbly homepage](docs/screenshots/home.webp)

| Login | Admin dashboard |
|:---:|:---:|
| ![Login screen](docs/screenshots/login.webp) | ![Admin dashboard](docs/screenshots/admin-dashboard.png) |

| Teacher academic activity | Student dashboard |
|:---:|:---:|
| ![Teacher academic activity](docs/screenshots/teacher-lms.png) | ![Student dashboard](docs/screenshots/student-dashboard.png) |

*Dashboard previews use fictional local test accounts and example data, including the illustrative fee figures.*

## Tech stack

HTML · CSS · JavaScript · Node.js · Express · MongoDB Atlas · Mongoose · Socket.IO · JWT · Multer

## Quick start

Requires Node.js 20.19+ (22 or 24 recommended), npm and MongoDB.

```bash
git clone https://github.com/dehemi21nova/child-bubbly-secound-year-project.git
cd child-bubbly-secound-year-project
npm ci
```

Copy [`backend/.env.example`](backend/.env.example) to `backend/.env`. Set your MongoDB URI, JWT secret (32+ characters), admin email and initial admin password (12+ characters). Never commit credentials.

```bash
npm run dev
```

Open [http://localhost:5000](http://localhost:5000). The initial admin is created only if none exists; create teacher and student demo accounts from the admin dashboard.

**Tests:** `npm run check` · `npm test` (isolated MongoDB).

[Deployment guide](DEPLOYMENT.md) · [Optimization report](OPTIMIZATION_REPORT.md) · [Changelog](CHANGELOG.md)

> Academic demonstration. Use fictional student records and test accounts only. The hosted demo may take time to wake up.
