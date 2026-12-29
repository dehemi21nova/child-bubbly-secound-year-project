# Hosting a private demonstration

Use one Node.js web service with a separate MongoDB database. The web service serves pages, REST and Socket.IO on the same port. Use a host with WebSocket support, HTTPS and persistent disk. Do not publish the original ZIP.

## Render and MongoDB Atlas checklist

- [ ] Review repository history and staged files for secrets, database dumps and uploads. Preserve team credits. Rotate any previously shared credentials.
- [ ] Create a dedicated Atlas database for fictional records and a database user with read/write access limited to it. Restrict network access to the service outbound addresses or configured private connectivity. Keep TLS enabled.
- [ ] Create a Render Node web service. Set its root to the directory containing the root package.json, either `Child-Bubbly` for a nested checkout or the repository root for a standalone checkout.
- [ ] Pin a compatible Node runtime. Build with `npm ci --omit=dev` and start with `npm start`. Use `/api/health` for readiness. Leave PORT to the host.
- [ ] Set NODE_ENV to production. Configure the secrets below, including the Atlas URI with a database name and correctly encoded credentials. Never place secrets in frontend files.
- [ ] Mount private persistent storage and set UPLOAD_DIR to its absolute mount path. Keep the upload directory separate from application source and public web roots.
- [ ] Restrict access to invited reviewers. Verify HTTPS, WebSockets, class permissions and uploaded file persistence after restart. Remove bootstrap credentials and test recovery from backups before sharing.

## Configuration

Set these values in the host's secret settings. For an existing local MongoDB, copy backend/.env.example to backend/.env and fill in the same fields, then use npm run dev.

| Variable | Value |
| --- | --- |
| MONGODB_URI | Connection string including a separate database name, e.g. mongodb://127.0.0.1:27017/child_bubbly_demo for local MongoDB |
| JWT_SECRET | Generate with the command below and keep private |
| ADMIN_EMAIL | First administrator's email |
| ADMIN_PASSWORD | Unique password of at least 12 characters for initial setup |
| PORT | Use the host's assigned port, default 5000 |

```cmd
node -e "console.log(require('node:crypto').randomBytes(48).toString('hex'))"
```

1. Start with a fresh database. Never point a demo at the original team database. For migrations, back up and review existing indexes and duplicate email or index numbers before enabling unique indexes. Rotate any credentials previously included in the source archive.
2. From the repository root use `npm ci --omit=dev` as the build command and `npm start` as the start command. Set NODE_ENV to production. An external database and secret are mandatory in this mode. The service binds to all interfaces. Restrict ingress to your HTTPS gateway.
3. Use the configured persistent upload directory or mount storage at the default backend/uploads. Keep one application instance. Store backups separately. Remove bootstrap credentials from the host after the initial admin account is created. Changing those variables does not reset an existing account.
4. Check /api/health, then log in and repeat the README workflow over HTTPS. Confirm chat, uploads and data persistence after a restart. Back up the database and uploads before any update. Restore the previous build and matching backup if needed.

## Limits

Use access-controlled hosting and fictional data. Before public or school use, review authorization across classes, file access, rendered user content, session expiry and logout, rate limiting, password recovery, backups, consent and retention. Gallery files are shared across signed-in users. External fonts, icons and charts may need internet access. No email provider is connected. Chat, finance, gallery, every dashboard interaction and hosted infrastructure have not been fully tested.

## GitHub

Keep the original clone and its .git folder. Work on a new branch and review changes against this distribution. Ignoring files does not remove already tracked secrets or past commits. Check previously tracked files and history before publishing, and confirm team permission for public sharing. Keep private database files and uploaded media out of version control.
