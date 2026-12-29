# Child Bubbly

An academic group project for school administration, classroom activities and student learning. This distribution retains the team's HTML, CSS and JavaScript interface and Express, Mongoose and Socket.IO application. The original archive did not include Git history or verified contributor names. Keep the team's credit and commit history when integrating this version.

## Quick start

The npm project root is `Child-Bubbly/` inside the reviewed workspace. Run commands there, beside the workspace lockfile.

1. Use Node.js 22 or 24 with npm. Open the project folder in a terminal. You should see package.json, backend, frontend and Images together.
2. Run the following from that folder.

```cmd
npm ci
npm run dev
```

3. Allow the first launch to download MongoDB 7.0.28. Wait for the URL printed by the terminal. Open [Child Bubbly](http://127.0.0.1:5000/) or use the printed port if 5000 was busy. Leave the terminal running.
4. In a second Command Prompt in the same folder run `notepad .local\admin.txt`. The first line is your admin email and the second is your randomly generated initial password. Use them on the Login page. Keep this file private and remove it after moving the login to a password manager.
5. Stop with Ctrl+C. Next time just run `npm run dev`. Local records stay in .local/db. Sign in again after restarting. The demo signing key changes on restart.

Only the root needs an install. The frontend is served by Express. No Live Server, separate frontend install or Atlas account is needed for the local demo. If a download is blocked, use an existing MongoDB installation as described in DEPLOYMENT.md. Avoid running two instances on the same database folder.

## Try the workflow with fictional data

- Admin → Teachers. Create a teacher and record the generated index number and temporary password.
- Admin → Classes. Use an ID such as CLL101, a name such as Orchid and the teacher's index number. Then create a student in the same class under Kids.
- Use separate browser profiles for the teacher and student. Log in with each index number. Create a weekly lesson plan and a small PDF activity as the teacher. Submit an answer as the student, then grade it as the teacher.
- Explore attendance, events, meals, gallery, chat and finance with sample records. The local database starts empty except for the administrator.

## Checks

Run `npm run check` for JavaScript and inline HTML script syntax. Run `npm audit` and `npm audit --omit=dev` for dependency checks.

Run `npm test` to start a separate disposable database and test the application in production mode. It exercises account creation, sign-in, role restrictions, classes, planning, lesson listing, submission, grading, attendance and dashboard totals. The PDF fixture checks data transfer only. The test never needs your school database. Check `/api/health` for readiness.

Optional Chrome checks use `playwright-core` and an installed Chrome browser. After `npm ci` run the following in PowerShell. The temporary driver is excluded from the manifest and lockfile.

```powershell
npm install --no-save --package-lock=false playwright-core@1.66.1
$env:BROWSER_TEST = "1"
npm test
Remove-Item Env:BROWSER_TEST
```

The browser suite uses disposable accounts and blocks external page resources. It checks dashboard navigation, gallery downloads and Socket.IO delivery. For slow MongoDB downloads, allow the initial binary cache to finish or set `MONGOMS_SYSTEM_BINARY` to the absolute path of a compatible local mongod executable. The demo and test databases stay separate.

See the [optimization report](OPTIMIZATION_REPORT.md), [changes](CHANGELOG.md) and [deployment](DEPLOYMENT.md). Use synthetic data only. This academic demo has not been cleared for handling real children's records.
