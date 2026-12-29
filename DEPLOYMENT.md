
# Child Bubbly — Deployment Guide

## Deployment Architecture

- Source Code: GitHub
- Application Hosting: Render
- Database: MongoDB Atlas
- Backend: Node.js and Express.js
- Frontend: HTML, CSS and JavaScript
- Real-time Communication: Socket.IO

## 1. MongoDB Atlas Configuration

Create a dedicated database for the demonstration:

`child_bubbly_demo`

Create a dedicated database user with readWrite
permissions restricted to this database.

Connection string format:

```env
mongodb+srv://<username>:<password>@<cluster-host>/child_bubbly_demo?retryWrites=true&w=majority
```

Configure Atlas Network Access to allow connections
from the hosting service's outbound IP ranges.

Never expose database credentials publicly.

## 2. Render Configuration

Create a new Web Service and connect the GitHub repository.

| Setting | Value |
|---|---|
| Service Name | child-bubbly |
| Runtime | Node |
| Branch | main |
| Root Directory | Leave empty |
| Build Command | npm ci --omit=dev |
| Start Command | npm start |
| Health Check Path | /api/health |
| Auto Deploy | Enabled |

Use Node.js 22 or 24.

## 3. Environment Variables

Configure these variables through the Render dashboard.

| Variable | Description |
|---|---|
| NODE_ENV | production |
| MONGODB_URI | MongoDB Atlas connection string |
| JWT_SECRET | Secure random signing secret |
| ADMIN_EMAIL | Initial administrator email |
| ADMIN_PASSWORD | Secure initial password, 12+ characters |

Render provides the PORT environment variable.

Never commit actual environment variables to GitHub.

Initial administrator credentials are used when
the database does not already contain an admin.

## 4. Production Storage

MongoDB Atlas stores application database records.

Uploaded files stored on the application filesystem
require persistent storage.

Configure a persistent disk or compatible cloud
object storage before relying on uploaded files.

Without persistent storage, uploaded files may
be lost after redeployment or service restart.

## 5. Public Access

The deployed website can be accessed using its
Render service URL.

No hosting-level password is required.

Application authentication and role-based
authorization must remain enabled.

Do not publish administrator credentials.

## 6. Search Engine Indexing

The application uses the following response header:

X-Robots-Tag: noindex, nofollow, noarchive

This discourages search engine indexing without
preventing direct website access.

Search engine exclusion is not guaranteed.

## 7. Deployment Verification

After deployment, verify:

- Application startup
- MongoDB Atlas connection
- API health endpoint
- Administrator login
- Teacher login
- Student login
- Dashboard navigation
- Attendance management
- Lesson and assignment management
- Finance management
- Gallery uploads and downloads
- Real-time messaging
- Role-based access restrictions

Health check endpoint:

/api/health

## 8. Future Updates

After testing and committing changes locally,
push approved changes to GitHub.

Render can automatically redeploy changes
from the main branch when Auto Deploy is enabled.

## 9. Security and Privacy

- Never commit .env files.
- Never expose database credentials or JWT secrets.
- Use fictional demonstration accounts.
- Preserve original group member attribution.
- Do not store real children's personal information.
- Review security before any real-world deployment.

## Deployment Status

- MongoDB Atlas connection: Verified
- Local database runtime: Removed
- Automated integration test: Passed
- Production startup: Verified locally
- Render deployment: Pending
- Persistent cloud file storage: Pending
- Public website URL: Pending
