<p align="center">
  <img src="Images/logo.jpg" alt="Child Bubbly logo" width="110">
</p>

<h1 align="center">Child Bubbly</h1>
<p align="center"><strong>Nursery and Learning Management System</strong></p>
<p align="center">
  <a href="https://child-bubbly.onrender.com/"><strong>Open Live Demo ↗</strong></a> ·
  <a href="#dashboards">Dashboards</a> ·
  <a href="#run-locally">Run Locally</a>
</p>

Child Bubbly brings nursery administration and classroom learning together. Our team built it as a second-year group project to help staff manage daily records and give students one place to find lessons, submit work and check grades.

![Child Bubbly homepage](docs/screenshots/home.webp)

## Dashboards

| Role | What you can do |
| --- | --- |
| Administrator | Manage student and teacher accounts, organize classes, track attendance and record fees. |
| Teacher | Plan lessons, share assignments, review submissions and assign grades. |
| Student | Access lesson materials, submit answers and view grades. |

The platform also supports real-time chat, school events, meal schedules and photo galleries.

| Sign in | Administration |
| :---: | :---: |
| ![Sign-in screen](docs/screenshots/login.webp) | ![Administrator dashboard](docs/screenshots/admin-dashboard.png) |
| **Teacher workspace** | **Student dashboard** |
| ![Teacher view of learning activities](docs/screenshots/teacher-lms.png) | ![Student dashboard](docs/screenshots/student-dashboard.png) |

*The screenshots use sample data. Please use fictional records and test accounts only in the live demo.*

## Tech stack

- **Frontend** — HTML, CSS and JavaScript
- **Backend** — Node.js, Express, Socket.IO and JWT authentication
- **Database** — MongoDB Atlas with Mongoose

## Run locally

You'll need Node.js 20.19 or later, npm and a local MongoDB instance or Atlas cluster.

```bash
git clone https://github.com/dehemi21nova/child-bubbly-secound-year-project.git
cd child-bubbly-secound-year-project
npm ci
cp backend/.env.example backend/.env
```

Edit `backend/.env` using the [example configuration](backend/.env.example). Set `MONGODB_URI` to your connection string and `JWT_SECRET` to a random secret of at least 32 characters. Set `ADMIN_EMAIL` and `ADMIN_PASSWORD` (at least 12 characters) for the first administrator account.

```bash
npm run dev
```

Open [localhost:5000](http://localhost:5000) and sign in with your admin credentials. The server creates the initial account only when the database has no administrator.

Run `npm run check` for syntax checks and `npm test` for security and system tests. For hosting instructions, see the [Render deployment guide](DEPLOYMENT.md).
