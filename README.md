<p align="center">
  <img src="Images/logo.jpg" alt="Child Bubbly logo" width="150">
</p>

<h1 align="center">🫧 Child Bubbly</h1>
<p align="center"><strong>School & Learning Management System</strong><br>
A second-year group project bringing school administration, teaching and learning into one platform.</p>

<p align="center">
  <a href="https://child-bubbly.onrender.com">Live Demo</a> ·
  <a href="#-screenshots">Screenshots</a> ·
  <a href="#-quick-start">Quick Start</a>
</p>

## ✨ Highlights

- **Three dashboards** — dedicated experiences for admins, teachers and students.
- **School management** — students, teachers, classes, attendance and finance.
- **Learning tools** — lessons, assignments, submissions, grading and lesson plans.
- **Stay connected** — real-time chat, events, gallery and meal management.
- **Secure access** — role-based permissions and authenticated APIs.

## 📸 Screenshots

| | |
|:---:|:---:|
| ![Child Bubbly screen 1](Images/1.png) | ![Child Bubbly screen 2](Images/2.png) |
| ![Child Bubbly screen 3](Images/3.png) | ![Child Bubbly screen 4](Images/4.png) |

<p align="center"><img src="Images/5.png" alt="Child Bubbly screen 5" width="85%"></p>

## 🛠️ Built With

**Frontend:** HTML, CSS, JavaScript  
**Backend:** Node.js, Express.js, Socket.IO  
**Database:** MongoDB Atlas, Mongoose  
**Authentication:** JWT, bcryptjs

## 🚀 Quick Start

Requires **Node.js 20.19+**, npm and a MongoDB Atlas connection.

```bash
git clone https://github.com/dehemi21nova/child-bubbly-secound-year-project.git
cd child-bubbly-secound-year-project
npm ci
```

Copy `backend/.env.example` to `backend/.env` and configure `MONGODB_URI`, `JWT_SECRET`, `ADMIN_EMAIL` and `ADMIN_PASSWORD`. Keep credentials private.

```bash
npm run dev
```

Open **http://localhost:5000**.

For checks, run `npm run check` or `npm test`.

---

<p align="center">🎓 Second-Year Academic Group Project · <a href="DEPLOYMENT.md">Deployment Guide</a></p>
